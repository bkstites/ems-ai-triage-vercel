'use client';

import { useState } from 'react';
import type { FacilityLevel, FacilityResult } from '@/app/api/hospitals/route';

const FACILITY_LABELS: Record<FacilityLevel, string> = {
  'trauma-1': 'Level I Trauma Center',
  'trauma-2': 'Level II Trauma Center',
  'trauma-3': 'Level III Trauma Center',
  'regional': 'Regional Medical Center',
  'community': 'Community Hospital',
};

const FACILITY_BADGE: Record<FacilityLevel, string> = {
  'trauma-1': 'bg-red-100 text-red-800 border-red-200',
  'trauma-2': 'bg-red-100 text-red-800 border-red-200',
  'trauma-3': 'bg-orange-100 text-orange-800 border-orange-200',
  'regional': 'bg-blue-100 text-blue-800 border-blue-200',
  'community': 'bg-gray-100 text-gray-700 border-gray-200',
};

const SPECIALTY_LABELS: Record<string, string> = {
  cardiac: '❤️ Cardiac',
  stroke: '🧠 Stroke Center',
  pediatric: '👶 Pediatric',
  burn: '🔥 Burn Center',
};

interface Props {
  riskLevel: string;
  respiratoryRisk: string;
  cardiovascularRisk: string;
  neurologicalRisk: string;
  patientNarrative: string;
}

type State =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'loading' }
  | { status: 'done'; facilities: FacilityResult[]; hasStrokeKeywords: boolean; hasCardiacKeywords: boolean }
  | { status: 'error'; message: string };

export default function FacilityFinder({
  riskLevel,
  respiratoryRisk,
  cardiovascularRisk,
  neurologicalRisk,
  patientNarrative,
}: Props) {
  const [state, setState] = useState<State>({ status: 'idle' });

  async function findFacilities() {
    setState({ status: 'locating' });

    let coords: GeolocationCoordinates;
    try {
      coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          { timeout: 10000, maximumAge: 60000 }
        );
      });
    } catch {
      setState({
        status: 'error',
        message: 'Location access denied. Please allow location access in your browser to find nearby facilities.',
      });
      return;
    }

    setState({ status: 'loading' });

    try {
      const params = new URLSearchParams({
        lat: String(coords.latitude),
        lng: String(coords.longitude),
        riskLevel,
        respiratoryRisk,
        cardiovascularRisk,
        neurologicalRisk,
        narrative: patientNarrative,
      });

      const res = await fetch(`/api/hospitals?${params.toString()}`);
      const data = await res.json();

      if (!res.ok || data.error) {
        setState({ status: 'error', message: data.error || 'Failed to load facilities.' });
        return;
      }

      setState({
        status: 'done',
        facilities: data.facilities,
        hasStrokeKeywords: data.hasStrokeKeywords,
        hasCardiacKeywords: data.hasCardiacKeywords,
      });
    } catch {
      setState({ status: 'error', message: 'Network error. Please check your connection and try again.' });
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-900">Nearest Appropriate Facility</h2>
          <p className="text-xs text-gray-500 mt-0.5">Ranked by capability match and proximity</p>
        </div>
        {state.status === 'done' && (
          <button
            onClick={findFacilities}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="p-6">
        {/* Idle */}
        {state.status === 'idle' && (
          <div className="text-center py-4">
            <p className="text-sm text-gray-600 mb-4">
              Use your current location to find the most appropriate facility based on this patient&apos;s risk profile and symptoms.
            </p>
            <button
              onClick={findFacilities}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Find Nearby Facilities
            </button>
          </div>
        )}

        {/* Locating */}
        {state.status === 'locating' && (
          <div className="text-center py-6">
            <div className="inline-flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-4 h-4 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Requesting location access…
            </div>
          </div>
        )}

        {/* Loading */}
        {state.status === 'loading' && (
          <div className="text-center py-6">
            <div className="inline-flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-4 h-4 animate-spin text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Searching for nearby facilities…
            </div>
          </div>
        )}

        {/* Error */}
        {state.status === 'error' && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <p className="text-sm text-red-700 mb-3">{state.message}</p>
            <button
              onClick={findFacilities}
              className="text-sm text-red-600 hover:text-red-800 font-medium underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Results */}
        {state.status === 'done' && (
          <>
            {/* Condition-specific alerts */}
            {(state.hasStrokeKeywords || state.hasCardiacKeywords) && (
              <div className="flex flex-wrap gap-2 mb-4">
                {state.hasCardiacKeywords && cardiovascularRisk !== 'Low' && (
                  <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 text-red-800 text-xs font-medium px-3 py-1.5 rounded-full">
                    ❤️ Cardiac indicators detected — prioritize PCI-capable facility
                  </div>
                )}
                {state.hasStrokeKeywords && neurologicalRisk !== 'Low' && (
                  <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-800 text-xs font-medium px-3 py-1.5 rounded-full">
                    🧠 Stroke indicators detected — prioritize Stroke Center
                  </div>
                )}
              </div>
            )}

            {state.facilities.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">No facilities found within 75 km. Contact dispatch for routing guidance.</p>
            ) : (
              <div className="space-y-3">
                {state.facilities.map((facility, index) => (
                  <div
                    key={facility.id}
                    className={`border rounded-lg p-4 ${index === 0 ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {index === 0 && (
                            <span className="text-xs font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">
                              RECOMMENDED
                            </span>
                          )}
                          <span className={`text-xs font-medium border px-2 py-0.5 rounded-full ${FACILITY_BADGE[facility.facilityLevel]}`}>
                            {FACILITY_LABELS[facility.facilityLevel]}
                          </span>
                          {facility.specialties.map((s) => (
                            <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full border border-gray-200">
                              {SPECIALTY_LABELS[s] ?? s}
                            </span>
                          ))}
                        </div>

                        <h3 className="text-sm font-semibold text-gray-900 truncate">{facility.name}</h3>

                        {facility.address && (
                          <p className="text-xs text-gray-500 mt-0.5">{facility.address}</p>
                        )}

                        <p className="text-xs text-gray-600 mt-1.5 italic">{facility.recommendationReason}</p>

                        {facility.phone && (
                          <p className="text-xs text-gray-500 mt-1">
                            📞{' '}
                            <a href={`tel:${facility.phone}`} className="hover:underline">
                              {facility.phone}
                            </a>
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-lg font-bold text-gray-900">{facility.distanceMiles} mi</div>
                        <div className="text-xs text-gray-500">~{Math.round(facility.distanceMiles / 40 * 60)} min</div>
                        <a
                          href={facility.directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-2 text-xs font-medium text-blue-600 hover:text-blue-800 bg-white border border-blue-200 px-2 py-1 rounded hover:bg-blue-50 transition-colors"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                          </svg>
                          Directions
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-gray-400 mt-4 text-center">
              Verify facility capabilities with medical direction before transport. Trauma level data sourced from OpenStreetMap — may not reflect current designation.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
