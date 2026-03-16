import Link from 'next/link';

const scores = [
  {
    name: 'ROX Score',
    abbr: 'ROX',
    formula: 'SpO₂ / FiO₂ ÷ Respiratory Rate',
    description:
      'The ROX index was originally validated as a predictor of high-flow nasal cannula failure in hypoxemic respiratory failure. In pre-hospital settings it serves as an objective measure of respiratory efficiency — lower values indicate greater respiratory compromise.',
    thresholds: [
      { label: 'Critical', value: '< 4.88', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      { label: 'Concern', value: '4.88 – 7.5', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
      { label: 'Normal', value: '> 7.5', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    ],
    note: 'FiO₂ is fixed at 0.21 (room air) for pre-hospital use.',
  },
  {
    name: 'Glasgow Coma Scale',
    abbr: 'GCS',
    formula: 'Eye (1–4) + Verbal (1–5) + Motor (1–6)',
    description:
      'The GCS is the global standard for assessing level of consciousness. It evaluates three behavioral responses independently and sums them into a total score (3–15). A declining GCS is one of the strongest predictors of the need for airway intervention and ALS escalation.',
    thresholds: [
      { label: 'Critical', value: '≤ 8', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      { label: 'High', value: '9 – 10', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
      { label: 'Moderate', value: '11 – 13', color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' },
      { label: 'Normal', value: '14 – 15', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    ],
    note: 'A GCS ≤ 8 is the classic threshold for endotracheal intubation consideration.',
  },
  {
    name: 'Rate Pressure Product',
    abbr: 'RPP',
    formula: 'Heart Rate × Systolic BP',
    description:
      'RPP is a non-invasive estimate of myocardial oxygen demand. It correlates with cardiac work and has been used for decades in exercise physiology and cardiac rehabilitation to identify anginal thresholds. Elevated RPP suggests high cardiovascular stress; very low values may indicate cardiogenic shock.',
    thresholds: [
      { label: 'Critical (high)', value: '> 20,000', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      { label: 'High', value: '15,000 – 20,000', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
      { label: 'Concern (low)', value: '< 4,000', color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' },
    ],
    note: 'Anginal threshold is typically reported around 20,000–25,000 in the clinical literature.',
  },
  {
    name: 'National Early Warning Score 2',
    abbr: 'NEWS2',
    formula: 'Aggregate of RR, SpO₂, SBP, HR, and LOC subscores',
    description:
      'NEWS2 is the UK Royal College of Physicians standard for detecting clinical deterioration in acutely ill adults. Each parameter is scored 0–3 based on deviation from the normal range, and scores are summed. It has strong evidence for predicting ICU admission, cardiac arrest, and 24-hour mortality.',
    thresholds: [
      { label: 'Critical', value: '≥ 8', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      { label: 'High', value: '6 – 7', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
      { label: 'Moderate', value: '4 – 5', color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' },
      { label: 'Low', value: '0 – 3', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    ],
    note: 'NEWS2 drives the primary escalation logic in this tool.',
  },
  {
    name: 'Modified Early Obstetric Warning System',
    abbr: 'MEOWS',
    formula: 'Aggregate of RR, SpO₂, SBP, HR, and LOC subscores',
    description:
      'MEOWS was developed to identify deteriorating obstetric patients but has since been validated as a broader general early warning tool. It uses slightly different parameter ranges than NEWS2 and provides a secondary check on NEWS2 output, reducing the risk of over- or under-triage.',
    thresholds: [
      { label: 'Critical', value: '≥ 7', color: 'text-red-700', bg: 'bg-red-50 border-red-200' },
      { label: 'High', value: '5 – 6', color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
      { label: 'Moderate', value: '3 – 4', color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' },
      { label: 'Low', value: '0 – 2', color: 'text-green-700', bg: 'bg-green-50 border-green-200' },
    ],
    note: 'Used as a secondary validation layer alongside NEWS2.',
  },
];

const riskLevels = [
  {
    level: 'Critical',
    color: 'border-red-400 bg-red-50',
    badge: 'bg-red-100 text-red-800 border-red-200',
    criteria: 'NEWS2 ≥ 8, MEOWS ≥ 7, multiple critical organ systems, or single critical system with high aggregate scores',
    action: 'Immediate ALS interventions. Notify receiving Trauma/Cardiac Center. Prepare for rapid deterioration.',
  },
  {
    level: 'High',
    color: 'border-orange-400 bg-orange-50',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    criteria: 'NEWS2 6–7, MEOWS 5–6, or single critical organ system without high aggregate scores',
    action: 'ALS monitoring, IV access, frequent reassessment. Consider ALS upgrade.',
  },
  {
    level: 'Moderate',
    color: 'border-yellow-400 bg-yellow-50',
    badge: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    criteria: 'NEWS2 4–5, MEOWS 3–4, or borderline vital signs with mild narrative findings',
    action: 'BLS care with ALS consideration. Reassess every 15 minutes. Monitor for escalation.',
  },
  {
    level: 'Low',
    color: 'border-green-400 bg-green-50',
    badge: 'bg-green-100 text-green-800 border-green-200',
    criteria: 'All organ systems low risk, NEWS2 < 4, MEOWS < 3, minimal or no narrative risk keywords',
    action: 'Routine BLS transport. Standard monitoring. Reassess if condition changes.',
  },
];

export default function BehindModelPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <h1 className="text-3xl font-semibold text-gray-900 mb-2">Behind the Model</h1>
          <p className="text-gray-600">
            How the EMS AI Triage System calculates risk — the clinical scoring systems, decision logic, and evidence base.
          </p>
        </div>

        {/* Overview */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">System Overview</h2>
          <p className="text-gray-700 mb-4">
            This tool is not a black-box machine learning classifier. It is a <strong>rule-based clinical decision support system</strong> built on five validated emergency medicine scoring algorithms. Each score is computed independently from the patient&apos;s vital signs and GCS, then combined with a narrative risk analysis to produce a final risk level.
          </p>
          <p className="text-gray-700">
            The advantage of this approach is full transparency — every output can be traced back to a specific parameter and a peer-reviewed clinical threshold. There are no hidden weights or training data artifacts.
          </p>
        </div>

        {/* Scoring Pipeline */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Scoring Pipeline</h2>
          <div className="flex flex-wrap gap-2 items-center text-sm font-medium text-gray-700">
            {['Vital Signs + GCS', '→', 'ROX · GCS · RPP', '→', 'NEWS2 · MEOWS', '→', 'Narrative Analysis', '→', 'Risk Level'].map((step, i) => (
              step === '→'
                ? <span key={i} className="text-gray-400 text-lg">→</span>
                : <span key={i} className="bg-blue-50 border border-blue-200 text-blue-800 px-3 py-1 rounded-full">{step}</span>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-3">
            The final risk level is the highest severity produced by any individual scoring pathway, subject to anti-over-escalation rules that prevent a single borderline finding from triggering a Critical rating.
          </p>
        </div>

        {/* Clinical Scores */}
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Clinical Scoring Systems</h2>
        <div className="space-y-4 mb-8">
          {scores.map((score) => (
            <div key={score.abbr} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{score.name}</h3>
                  <p className="text-sm font-mono text-blue-700 mt-0.5">{score.formula}</p>
                </div>
                <span className="text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200 px-2 py-1 rounded ml-4 shrink-0">{score.abbr}</span>
              </div>
              <p className="text-gray-700 text-sm mb-4">{score.description}</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {score.thresholds.map((t) => (
                  <div key={t.label} className={`border rounded px-3 py-1.5 text-xs ${t.bg}`}>
                    <span className={`font-semibold ${t.color}`}>{t.label}:</span>
                    <span className="text-gray-700 ml-1">{t.value}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 italic">{score.note}</p>
            </div>
          ))}
        </div>

        {/* Narrative Analysis */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">Narrative Risk Analysis</h2>
          <p className="text-gray-700 text-sm mb-4">
            Free-text patient narratives are scanned for medical keywords drawn from emergency medicine literature. Each matched keyword contributes to a cumulative narrative risk score.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="border border-red-200 bg-red-50 rounded p-3">
              <p className="text-xs font-semibold text-red-800 mb-1">Critical Keywords (+10 pts each)</p>
              <p className="text-xs text-gray-600">chest pain, cardiac arrest, respiratory arrest, unconscious, seizure, uncontrolled bleeding, stroke symptoms…</p>
            </div>
            <div className="border border-orange-200 bg-orange-50 rounded p-3">
              <p className="text-xs font-semibold text-orange-800 mb-1">High-Risk Keywords (+5 pts each)</p>
              <p className="text-xs text-gray-600">shortness of breath, dizziness, severe headache, weakness, palpitations, sweating, numbness…</p>
            </div>
            <div className="border border-yellow-200 bg-yellow-50 rounded p-3">
              <p className="text-xs font-semibold text-yellow-800 mb-1">Moderate Keywords (+2 pts each)</p>
              <p className="text-xs text-gray-600">cough, fatigue, mild headache, heartburn, anxiety, blood thinners, insulin…</p>
            </div>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded p-3 text-xs text-gray-600">
            <strong>Escalation logic:</strong> A narrative score ≥ 15 can escalate the vital-sign risk level by one tier. A score ≥ 8 can escalate Low → Moderate. Narrative alone cannot produce a Critical rating without supporting vital sign findings.
          </div>
        </div>

        {/* Risk Level Definitions */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Risk Level Definitions</h2>
          <div className="space-y-3">
            {riskLevels.map((r) => (
              <div key={r.level} className={`border-l-4 rounded-r-lg p-4 ${r.color}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-bold border px-2 py-0.5 rounded-full ${r.badge}`}>{r.level}</span>
                </div>
                <p className="text-xs text-gray-700 mb-1"><strong>Criteria:</strong> {r.criteria}</p>
                <p className="text-xs text-gray-700"><strong>Recommended action:</strong> {r.action}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Limitations */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">Limitations & Disclaimer</h2>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex gap-2"><span className="text-gray-400 shrink-0">•</span>This tool is a <strong>clinical decision support aid</strong>, not a replacement for paramedic judgment or physician oversight.</li>
            <li className="flex gap-2"><span className="text-gray-400 shrink-0">•</span>Vital sign inputs are discrete dropdown values, not continuous measurements — minor rounding can shift boundary-case scores.</li>
            <li className="flex gap-2"><span className="text-gray-400 shrink-0">•</span>Narrative analysis uses keyword matching and does not understand clinical context, negation (&quot;no chest pain&quot;), or symptom duration.</li>
            <li className="flex gap-2"><span className="text-gray-400 shrink-0">•</span>Scores are validated for adult patients. Pediatric vital sign norms differ significantly and are not accounted for.</li>
            <li className="flex gap-2"><span className="text-gray-400 shrink-0">•</span>The tool does not replace protocol-specific guidance (e.g., STEMI activation, stroke alert, trauma activation criteria).</li>
          </ul>
        </div>

        {/* References */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-3">References</h2>
          <ol className="space-y-2 text-sm text-gray-700 list-decimal list-inside">
            <li>Roca O, et al. &quot;An index combining respiratory rate and oxygenation to predict outcome of nasal high-flow therapy.&quot; <em>Am J Respir Crit Care Med.</em> 2019.</li>
            <li>Teasdale G, Jennett B. &quot;Assessment of coma and impaired consciousness: a practical scale.&quot; <em>The Lancet.</em> 1974.</li>
            <li>Nelson RR, et al. &quot;Clinical applications of the rate-pressure product.&quot; <em>Am J Cardiol.</em> 1978.</li>
            <li>Royal College of Physicians. &quot;National Early Warning Score (NEWS2).&quot; London: RCP, 2017.</li>
            <li>Confidential Enquiry into Maternal and Child Health. &quot;Saving Mothers&apos; Lives.&quot; CEMACH, 2007. (MEOWS derivation)</li>
          </ol>
        </div>

        {/* Nav */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/ems-ai/triage" className="bg-blue-600 text-white px-6 py-3 rounded-md font-medium hover:bg-blue-700 transition-colors text-center">
            Start an Assessment
          </Link>
          <Link href="/ems-ai" className="bg-gray-100 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-200 transition-colors text-center">
            Back to Home
          </Link>
        </div>

      </div>
    </div>
  );
}
