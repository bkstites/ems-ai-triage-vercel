import { NextRequest, NextResponse } from 'next/server';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type FacilityLevel = 'trauma-1' | 'trauma-2' | 'trauma-3' | 'regional' | 'community';

export interface FacilityResult {
  id: string;
  name: string;
  lat: number;
  lng: number;
  distanceMiles: number;
  facilityLevel: FacilityLevel;
  traumaLevel: number | null;
  specialties: string[];
  recommendationReason: string;
  suitabilityScore: number;
  directionsUrl: string;
  phone?: string;
  address?: string;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyFacility(tags: Record<string, string>): {
  facilityLevel: FacilityLevel;
  traumaLevel: number | null;
  specialties: string[];
} {
  const name = (tags.name || '').toLowerCase();
  const specialityTag = (tags['healthcare:speciality'] || '').toLowerCase();

  // Parse trauma level from explicit tag or name
  let traumaLevel: number | null = null;
  if (tags['trauma_level']) {
    const n = parseInt(tags['trauma_level']);
    if (!isNaN(n) && n >= 1 && n <= 5) traumaLevel = n;
  }
  if (!traumaLevel) {
    const m = name.match(/level[\s-]*(i{1,3}v?|[1-5])(?:\s+trauma)?/);
    if (m) {
      const map: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5 };
      traumaLevel = map[m[1]] ?? null;
    }
  }

  // Detect specialties
  const specialties: string[] = [];
  if (
    specialityTag.includes('cardio') ||
    name.includes('heart center') ||
    name.includes('cardiac center') ||
    name.includes('cardiovascular')
  ) specialties.push('cardiac');

  if (
    name.includes('stroke center') ||
    name.includes('neuroscience') ||
    name.includes('comprehensive stroke') ||
    specialityTag.includes('neuro')
  ) specialties.push('stroke');

  if (name.includes('children') || name.includes('pediatric') || name.includes('childrens'))
    specialties.push('pediatric');

  if (name.includes('burn center') || name.includes('burn unit'))
    specialties.push('burn');

  // Determine facility level
  let facilityLevel: FacilityLevel;
  if (traumaLevel === 1) facilityLevel = 'trauma-1';
  else if (traumaLevel === 2) facilityLevel = 'trauma-2';
  else if (traumaLevel === 3) facilityLevel = 'trauma-3';
  else if (
    name.includes('medical center') ||
    name.includes('regional medical') ||
    name.includes('university hospital') ||
    name.includes('university medical') ||
    name.includes('health system') ||
    name.includes('general hospital') ||
    name.includes('regional hospital') ||
    (name.includes('university') && name.includes('hospital'))
  ) facilityLevel = 'regional';
  else facilityLevel = 'community';

  return { facilityLevel, traumaLevel, specialties };
}

function scoreAndReason(
  classification: ReturnType<typeof classifyFacility>,
  distanceMiles: number,
  riskLevel: RiskLevel,
  cardiovascularRisk: string,
  neurologicalRisk: string,
  respiratoryRisk: string,
  hasStrokeKeywords: boolean,
  hasCardiacKeywords: boolean,
): { score: number; reason: string } {
  const { facilityLevel, traumaLevel, specialties } = classification;

  const baseScores: Record<FacilityLevel, number> = {
    'trauma-1': 100,
    'trauma-2': 85,
    'trauma-3': 70,
    'regional': 60,
    'community': 40,
  };
  let score = baseScores[facilityLevel];

  // Specialty bonuses when clinically relevant
  if (specialties.includes('cardiac') && hasCardiacKeywords && (cardiovascularRisk === 'Critical' || cardiovascularRisk === 'High')) {
    score += 35;
  }
  if (specialties.includes('stroke') && hasStrokeKeywords && (neurologicalRisk === 'Critical' || neurologicalRisk === 'High')) {
    score += 35;
  }

  // Trauma center bonus when trauma indicators are present and patient is critical
  if ((facilityLevel === 'trauma-1' || facilityLevel === 'trauma-2') && riskLevel === 'Critical') {
    score += 15;
  }

  // Distance penalty — less aggressive for critical patients (specialty matters more than proximity)
  const penaltyPerMile =
    riskLevel === 'Critical' ? 0.3 :
    riskLevel === 'High'     ? 0.7 :
    riskLevel === 'Moderate' ? 1.2 : 2.5;
  score -= distanceMiles * penaltyPerMile;

  // Build reason string
  const roman = ['I', 'II', 'III', 'IV', 'V'];
  let reason = '';

  if (traumaLevel !== null && traumaLevel <= 2) {
    reason = `Level ${roman[traumaLevel - 1]} Trauma Center — full surgical team, 24/7 specialist coverage`;
  } else if (traumaLevel === 3) {
    reason = 'Level III Trauma Center — stabilization and transfer capability for complex cases';
  } else if (specialties.includes('cardiac') && hasCardiacKeywords) {
    reason = 'Cardiac specialty center — PCI/cath lab capability for suspected cardiac emergency';
  } else if (specialties.includes('stroke') && hasStrokeKeywords) {
    reason = 'Stroke center — tPA and thrombectomy capability';
  } else if (facilityLevel === 'regional') {
    reason = riskLevel === 'Critical' || riskLevel === 'High'
      ? 'Regional medical center — broadest specialty and surgical coverage'
      : 'Regional medical center — full emergency services and specialist access';
  } else {
    reason = riskLevel === 'Low' || riskLevel === 'Moderate'
      ? 'Community ED — nearest appropriate facility for this acuity level'
      : 'Nearest emergency department';
  }

  return { score, reason };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get('lat') || '');
  const lng = parseFloat(searchParams.get('lng') || '');
  const riskLevel = (searchParams.get('riskLevel') || 'Low') as RiskLevel;
  const cardiovascularRisk = searchParams.get('cardiovascularRisk') || 'Low';
  const neurologicalRisk = searchParams.get('neurologicalRisk') || 'Low';
  const respiratoryRisk = searchParams.get('respiratoryRisk') || 'Low';
  const narrative = (searchParams.get('narrative') || '').toLowerCase();

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  }

  // Detect clinically significant keywords from narrative
  const hasStrokeKeywords = /stroke|cva|facial droop|slurred speech|one.?sided weakness|worst headache/.test(narrative);
  const hasCardiacKeywords = /chest pain|heart attack|stemi|cardiac arrest|palpitation|pressure in chest|crushing/.test(narrative);

  // Overpass query — hospitals within 75 km
  const query = `[out:json][timeout:25];(node["amenity"="hospital"](around:75000,${lat},${lng});way["amenity"="hospital"](around:75000,${lat},${lng}););out center tags;`;

  let elements: OverpassElement[] = [];
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error('Overpass API error');
    const data = (await res.json()) as { elements: OverpassElement[] };
    elements = data.elements;
  } catch {
    return NextResponse.json(
      { error: 'Could not retrieve nearby facilities. Check your connection and try again.' },
      { status: 503 }
    );
  }

  const facilities = elements
    .filter((el) => el.tags?.name)
    .map((el): FacilityResult | null => {
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (elLat == null || elLng == null) return null;

      const distanceMiles = Math.round(haversine(lat, lng, elLat, elLng) * 10) / 10;
      const classification = classifyFacility(el.tags);
      const { score, reason } = scoreAndReason(
        classification,
        distanceMiles,
        riskLevel,
        cardiovascularRisk,
        neurologicalRisk,
        respiratoryRisk,
        hasStrokeKeywords,
        hasCardiacKeywords,
      );

      const addressParts = [
        el.tags['addr:housenumber'],
        el.tags['addr:street'],
        el.tags['addr:city'],
        el.tags['addr:state'],
      ].filter(Boolean);

      return {
        id: String(el.id),
        name: el.tags.name!,
        lat: elLat,
        lng: elLng,
        distanceMiles,
        ...classification,
        recommendationReason: reason,
        suitabilityScore: score,
        directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${elLat},${elLng}`,
        phone: el.tags.phone,
        address: addressParts.length > 0 ? addressParts.join(' ') : undefined,
      } satisfies FacilityResult;
    })
    .filter((f): f is FacilityResult => f !== null)
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore)
    .slice(0, 5) satisfies FacilityResult[];

  return NextResponse.json({ facilities, hasStrokeKeywords, hasCardiacKeywords });
}
