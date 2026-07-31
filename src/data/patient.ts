import type {
  Allergy,
  AuditEvent,
  ConfidentialNote,
  ImagingStudy,
  Immunization,
  LabResult,
  Medication,
  Patient,
  Problem,
  Referral,
  VisitNote,
  Visit,
  VitalReading,
} from './types'

/**
 * Today's visit. Everything in the chart is dated relative to this.
 * Fixed rather than `new Date()` so the demo is reproducible.
 */
export const TODAY = '2026-07-31'

export const patient: Patient = {
  id: 'pt-jordan-reyes',
  name: 'Jordan Reyes',
  age: 46,
  dob: '1980-02-14',
  pronouns: 'he/him',
  mrn: 'MRN 4417-2280',
  phone: '(412) 555-0148',
  address: '1184 Maple Ridge Rd, Pittsburgh, PA 15217',
  insurance: 'Highmark PPO · Grp 88214',
  primaryPhysician: 'Dr. Amara Osei',
  primaryPa: 'Sam Whitfield, PA-C',
  lastVisit: '2026-06-18',
  photoInitials: 'JR',
}

// ---------------------------------------------------------------------------
// Problems — 8, but only three are doing anything today
// ---------------------------------------------------------------------------

export const problems: Problem[] = [
  {
    id: 'prob-dm2',
    name: 'Type 2 diabetes mellitus',
    icd10: 'E11.9',
    onsetDate: '2019-04-02',
    significance: 'today',
    note: 'A1c 8.1, up from 6.9 over 24 months. Rising despite semaglutide added 10 weeks ago.',
    relatedLabIds: ['lab-a1c', 'lab-glucose', 'lab-uacr'],
  },
  {
    id: 'prob-htn',
    name: 'Essential hypertension',
    icd10: 'I10',
    onsetDate: '2018-11-19',
    significance: 'today',
    note: 'BP 146/92 today, third consecutive rise. On two agents.',
    relatedLabIds: ['lab-creatinine', 'lab-potassium'],
  },
  {
    id: 'prob-ckd',
    name: 'Chronic kidney disease, stage 2',
    icd10: 'N18.2',
    onsetDate: '2026-07-24',
    significance: 'today',
    note: 'New. eGFR 68, down from 98. Driven by the diabetes and hypertension above — and it changes what Jordan can safely take.',
    relatedLabIds: ['lab-creatinine', 'lab-egfr', 'lab-uacr'],
  },
  {
    id: 'prob-hld',
    name: 'Hyperlipidemia',
    icd10: 'E78.5',
    onsetDate: '2019-04-02',
    significance: 'watch',
    note: 'LDL 86, improving on atorvastatin. Working.',
    relatedLabIds: ['lab-ldl'],
  },
  {
    id: 'prob-obesity',
    name: 'Obesity, class I',
    icd10: 'E66.9',
    onsetDate: '2020-02-11',
    significance: 'watch',
    note: 'BMI 33.3, up 3.5 points over two years.',
  },
  {
    id: 'prob-hypothyroid',
    name: 'Hypothyroidism',
    icd10: 'E03.9',
    onsetDate: '2017-06-08',
    significance: 'stable',
    note: 'TSH 2.1, in range on levothyroxine.',
    relatedLabIds: ['lab-tsh'],
  },
  {
    id: 'prob-gerd',
    name: 'Gastroesophageal reflux disease',
    icd10: 'K21.9',
    onsetDate: '2021-09-30',
    significance: 'stable',
    note: 'Controlled on omeprazole.',
  },
  {
    id: 'prob-anxiety',
    name: 'Generalized anxiety disorder',
    icd10: 'F41.1',
    onsetDate: '2022-01-24',
    significance: 'stable',
    note: 'Stable on sertraline.',
  },
  {
    id: 'prob-vitd',
    name: 'Vitamin D deficiency',
    icd10: 'E55.9',
    onsetDate: '2023-05-16',
    significance: 'stable',
    note: '33 ng/mL, corrected on supplementation.',
    relatedLabIds: ['lab-vitd'],
  },
]

// ---------------------------------------------------------------------------
// Allergies
// ---------------------------------------------------------------------------

export const allergies: Allergy[] = [
  {
    id: 'alg-pcn',
    allergen: 'Penicillin',
    reaction: 'Anaphylaxis',
    severity: 'severe',
    notedDate: '2014-03-08',
    crossReactsWith: ['penicillin', 'amoxicillin', 'ampicillin', 'augmentin'],
  },
  {
    id: 'alg-sulfa',
    allergen: 'Sulfa drugs',
    reaction: 'Diffuse maculopapular rash',
    severity: 'moderate',
    notedDate: '2018-07-21',
    crossReactsWith: ['sulfamethoxazole', 'bactrim', 'sulfasalazine'],
  },
]

// ---------------------------------------------------------------------------
// Medications — 13. Two of them are actively dangerous.
// ---------------------------------------------------------------------------

export const medications: Medication[] = [
  {
    id: 'med-amoxicillin',
    name: 'Amoxicillin',
    dose: '500 mg',
    frequency: 'three times daily · 7-day course',
    startedDate: '2026-06-18',
    endedDate: '2026-06-25',
    prescriber: 'Sam Whitfield, PA-C',
    treats: 'Acute bacterial sinusitis',
    significance: 'critical',
    isRecent: true,
    flags: [
      {
        severity: 'critical',
        label: 'Allergy conflict',
        detail:
          'Amoxicillin is a penicillin-class antibiotic. Jordan has a documented penicillin allergy with anaphylaxis (severe), noted 2014. Prescribed 2026-06-18 during an acute sinusitis visit.',
      },
    ],
  },
  {
    id: 'med-ibuprofen',
    name: 'Ibuprofen',
    dose: '600 mg',
    frequency: 'as needed',
    startedDate: '2024-02-14',
    prescriber: 'Dr. Amara Osei',
    treats: 'Musculoskeletal pain',
    significance: 'critical',
    flags: [
      {
        severity: 'critical',
        label: 'Renal risk',
        detail:
          'NSAID taken alongside lisinopril (ACE inhibitor) with eGFR falling 98 → 68. This combination accelerates kidney injury. Usually the first drug to stop.',
      },
    ],
  },
  {
    id: 'med-metformin',
    name: 'Metformin',
    dose: '1000 mg',
    frequency: 'twice daily',
    startedDate: '2019-04-10',
    prescriber: 'Dr. Amara Osei',
    treats: 'Type 2 diabetes',
    significance: 'today',
    flags: [
      {
        severity: 'warning',
        label: 'Renal dosing',
        detail:
          'eGFR 68 and declining. Dose review is indicated below 45; not there yet, but the trend matters.',
      },
    ],
  },
  {
    id: 'med-lisinopril',
    name: 'Lisinopril',
    dose: '20 mg',
    frequency: 'once daily',
    startedDate: '2018-12-03',
    prescriber: 'Dr. Amara Osei',
    treats: 'Hypertension',
    significance: 'today',
    flags: [
      {
        severity: 'warning',
        label: 'Potassium rising',
        detail:
          'K⁺ 5.0 and climbing, with creatinine up. Expected on an ACE inhibitor but worth watching at this rate.',
      },
    ],
  },
  {
    id: 'med-semaglutide',
    name: 'Semaglutide',
    dose: '0.5 mg',
    frequency: 'weekly injection',
    startedDate: '2026-05-15',
    prescriber: 'Dr. Amara Osei',
    treats: 'Type 2 diabetes / weight',
    significance: 'today',
    isRecent: true,
  },
  {
    id: 'med-empagliflozin',
    name: 'Empagliflozin',
    dose: '10 mg',
    frequency: 'once daily',
    startedDate: '2025-03-20',
    prescriber: 'Dr. Amara Osei',
    treats: 'Type 2 diabetes',
    significance: 'watch',
  },
  {
    id: 'med-amlodipine',
    name: 'Amlodipine',
    dose: '5 mg',
    frequency: 'once daily',
    startedDate: '2025-11-14',
    prescriber: 'Dr. Amara Osei',
    treats: 'Hypertension',
    significance: 'watch',
  },
  {
    id: 'med-atorvastatin',
    name: 'Atorvastatin',
    dose: '40 mg',
    frequency: 'once daily',
    startedDate: '2019-06-11',
    prescriber: 'Dr. Amara Osei',
    treats: 'Hyperlipidemia',
    significance: 'stable',
  },
  {
    id: 'med-levothyroxine',
    name: 'Levothyroxine',
    dose: '75 mcg',
    frequency: 'once daily, fasting',
    startedDate: '2017-06-20',
    prescriber: 'Dr. Amara Osei',
    treats: 'Hypothyroidism',
    significance: 'stable',
  },
  {
    id: 'med-omeprazole',
    name: 'Omeprazole',
    dose: '20 mg',
    frequency: 'once daily',
    startedDate: '2021-10-04',
    prescriber: 'Dr. Amara Osei',
    treats: 'GERD',
    significance: 'stable',
  },
  {
    id: 'med-sertraline',
    name: 'Sertraline',
    dose: '50 mg',
    frequency: 'once daily',
    startedDate: '2022-02-01',
    prescriber: 'Dr. Amara Osei',
    treats: 'Generalized anxiety',
    significance: 'stable',
  },
  {
    id: 'med-aspirin',
    name: 'Aspirin',
    dose: '81 mg',
    frequency: 'once daily',
    startedDate: '2019-04-10',
    prescriber: 'Dr. Amara Osei',
    treats: 'Cardiovascular prevention',
    significance: 'stable',
  },
  {
    id: 'med-vitd',
    name: 'Vitamin D3',
    dose: '2000 IU',
    frequency: 'once daily',
    startedDate: '2023-05-16',
    prescriber: 'Dr. Amara Osei',
    treats: 'Vitamin D deficiency',
    significance: 'stable',
  },
]

// ---------------------------------------------------------------------------
// Labs — four draw dates. The trend is the finding, not the value.
// ---------------------------------------------------------------------------

const D1 = '2024-08-15'
const D2 = '2025-03-20'
const D3 = '2025-11-14'
const D4 = '2026-07-24'

export const labs: LabResult[] = [
  {
    id: 'lab-a1c',
    name: 'Hemoglobin A1c',
    shortName: 'A1c',
    unit: '%',
    referenceRange: '< 7.0 (treated)',
    refHigh: 7.0,
    panel: 'Diabetes',
    significance: 'today',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation:
      'Up 1.2 points over two years and still climbing 10 weeks after semaglutide was added.',
    points: [
      { date: D1, value: 6.6 },
      { date: D2, value: 6.9 },
      { date: D3, value: 7.4, abnormal: 'high' },
      { date: D4, value: 8.1, abnormal: 'high' },
    ],
  },
  {
    id: 'lab-egfr',
    name: 'Estimated GFR',
    shortName: 'eGFR',
    unit: 'mL/min/1.73m²',
    referenceRange: '> 90',
    refLow: 90,
    panel: 'Renal',
    significance: 'today',
    trend: 'falling',
    valence: 'worsening',
    resultedDate: D4,
    interpretation:
      'Down 30 points in two years. Crossed into stage 2 CKD. Affects metformin, lisinopril, and ibuprofen.',
    points: [
      { date: D1, value: 98 },
      { date: D2, value: 88, abnormal: 'low' },
      { date: D3, value: 78, abnormal: 'low' },
      { date: D4, value: 68, abnormal: 'low' },
    ],
  },
  {
    id: 'lab-creatinine',
    name: 'Creatinine, serum',
    shortName: 'Creatinine',
    unit: 'mg/dL',
    referenceRange: '0.60 – 1.10',
    refLow: 0.6,
    refHigh: 1.1,
    panel: 'Renal',
    significance: 'today',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation: 'The same kidney signal as eGFR, stated the other way round.',
    points: [
      { date: D1, value: 0.92 },
      { date: D2, value: 1.02 },
      { date: D3, value: 1.14, abnormal: 'high' },
      { date: D4, value: 1.28, abnormal: 'high' },
    ],
  },
  {
    id: 'lab-glucose',
    name: 'Glucose, fasting',
    shortName: 'Fasting glucose',
    unit: 'mg/dL',
    referenceRange: '70 – 99',
    refLow: 70,
    refHigh: 99,
    panel: 'Diabetes',
    significance: 'watch',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation: 'Tracks the A1c. Same story, shorter timescale.',
    points: [
      { date: D1, value: 106, abnormal: 'high' },
      { date: D2, value: 118, abnormal: 'high' },
      { date: D3, value: 131, abnormal: 'high' },
      { date: D4, value: 147, abnormal: 'high' },
    ],
  },
  {
    id: 'lab-uacr',
    name: 'Urine albumin-to-creatinine ratio',
    shortName: 'UACR',
    unit: 'mg/g',
    referenceRange: '< 30',
    refHigh: 30,
    panel: 'Renal',
    significance: 'watch',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation:
      'Albumin leaking into urine — the earliest sign of diabetic kidney damage.',
    points: [
      { date: D1, value: 12 },
      { date: D2, value: 24 },
      { date: D3, value: 48, abnormal: 'high' },
      { date: D4, value: 92, abnormal: 'high' },
    ],
  },
  {
    id: 'lab-potassium',
    name: 'Potassium',
    shortName: 'K⁺',
    unit: 'mmol/L',
    referenceRange: '3.5 – 5.2',
    refLow: 3.5,
    refHigh: 5.2,
    panel: 'Metabolic',
    significance: 'watch',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation: 'Still in range, but climbing on lisinopril with worsening renal function.',
    points: [
      { date: D1, value: 4.1 },
      { date: D2, value: 4.3 },
      { date: D3, value: 4.5 },
      { date: D4, value: 5.0 },
    ],
  },
  {
    id: 'lab-alt',
    name: 'ALT (alanine aminotransferase)',
    shortName: 'ALT',
    unit: 'U/L',
    referenceRange: '7 – 40',
    refLow: 7,
    refHigh: 40,
    panel: 'Hepatic',
    significance: 'watch',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: D4,
    interpretation: 'Liver enzyme rising over the last year. Newly out of range.',
    points: [
      { date: D1, value: 32 },
      { date: D2, value: 38 },
      { date: D3, value: 49, abnormal: 'high' },
      { date: D4, value: 68, abnormal: 'high' },
    ],
  },
  {
    id: 'lab-ldl',
    name: 'LDL cholesterol',
    shortName: 'LDL',
    unit: 'mg/dL',
    referenceRange: '< 100',
    refHigh: 100,
    panel: 'Lipids',
    significance: 'watch',
    trend: 'falling',
    valence: 'improving',
    resultedDate: D4,
    interpretation: 'Down 62 points. The statin is doing its job.',
    points: [
      { date: D1, value: 148, abnormal: 'high' },
      { date: D2, value: 122, abnormal: 'high' },
      { date: D3, value: 98 },
      { date: D4, value: 86 },
    ],
  },
  {
    id: 'lab-vitd',
    name: 'Vitamin D, 25-hydroxy',
    shortName: 'Vitamin D',
    unit: 'ng/mL',
    referenceRange: '30 – 100',
    refLow: 30,
    refHigh: 100,
    panel: 'Metabolic',
    significance: 'stable',
    trend: 'rising',
    valence: 'improving',
    resultedDate: D4,
    interpretation: 'Corrected on supplementation.',
    points: [
      { date: D1, value: 18, abnormal: 'low' },
      { date: D2, value: 24, abnormal: 'low' },
      { date: D3, value: 29, abnormal: 'low' },
      { date: D4, value: 33 },
    ],
  },
  {
    id: 'lab-tsh',
    name: 'Thyroid stimulating hormone',
    shortName: 'TSH',
    unit: 'µIU/mL',
    referenceRange: '0.40 – 4.00',
    refLow: 0.4,
    refHigh: 4.0,
    panel: 'Endocrine',
    significance: 'stable',
    trend: 'flat',
    valence: 'neutral',
    resultedDate: D4,
    interpretation: 'In range throughout.',
    points: [
      { date: D1, value: 2.2 },
      { date: D2, value: 1.9 },
      { date: D3, value: 2.4 },
      { date: D4, value: 2.1 },
    ],
  },
  {
    id: 'lab-hgb',
    name: 'Hemoglobin',
    shortName: 'Hgb',
    unit: 'g/dL',
    referenceRange: '13.5 – 17.5',
    refLow: 13.5,
    refHigh: 17.5,
    panel: 'CBC',
    significance: 'stable',
    trend: 'flat',
    valence: 'neutral',
    resultedDate: D4,
    interpretation: 'Stable.',
    points: [
      { date: D1, value: 14.4 },
      { date: D2, value: 14.2 },
      { date: D3, value: 14.0 },
      { date: D4, value: 13.9 },
    ],
  },
  {
    id: 'lab-wbc',
    name: 'White blood cell count',
    shortName: 'WBC',
    unit: 'K/µL',
    referenceRange: '4.0 – 11.0',
    refLow: 4.0,
    refHigh: 11.0,
    panel: 'CBC',
    significance: 'stable',
    trend: 'flat',
    valence: 'neutral',
    resultedDate: D4,
    interpretation: 'Stable.',
    points: [
      { date: D1, value: 6.4 },
      { date: D2, value: 6.9 },
      { date: D3, value: 6.2 },
      { date: D4, value: 7.1 },
    ],
  },
  {
    id: 'lab-platelets',
    name: 'Platelet count',
    shortName: 'Platelets',
    unit: 'K/µL',
    referenceRange: '150 – 400',
    refLow: 150,
    refHigh: 400,
    panel: 'CBC',
    significance: 'stable',
    trend: 'flat',
    valence: 'neutral',
    resultedDate: D4,
    interpretation: 'Stable.',
    points: [
      { date: D1, value: 252 },
      { date: D2, value: 244 },
      { date: D3, value: 238 },
      { date: D4, value: 231 },
    ],
  },

  // The gated one. `restricted.placeholderLabel` is all the PA may know.
  {
    id: 'lab-hcv',
    name: 'Hepatitis C antibody',
    shortName: 'HCV Ab',
    unit: '',
    referenceRange: 'Non-reactive',
    panel: 'Serology',
    significance: 'critical',
    trend: 'flat',
    valence: 'neutral',
    resultedDate: D4,
    interpretation:
      'Reactive on screening. Requires confirmatory HCV RNA before it means anything definitive — antibody screens carry a real false-positive rate.',
    points: [{ date: D4, value: 1, display: 'REACTIVE', abnormal: 'high' }],
    restricted: {
      kind: 'pending-release',
      placeholderLabel: '1 result pending physician review',
      requestable: true,
    },
  },
]

// ---------------------------------------------------------------------------
// Vitals
// ---------------------------------------------------------------------------

export const vitals: VitalReading[] = [
  { date: '2024-08-15', systolic: 124, diastolic: 78, heartRate: 74, weightLb: 196, bmi: 29.8, tempF: 98.2, respRate: 14, o2sat: 98 },
  { date: '2024-11-20', systolic: 128, diastolic: 82, heartRate: 76, weightLb: 201, bmi: 30.6, tempF: 98.4, respRate: 16, o2sat: 98 },
  { date: '2025-03-20', systolic: 131, diastolic: 84, heartRate: 75, weightLb: 205, bmi: 31.2, tempF: 98.1, respRate: 14, o2sat: 99 },
  { date: '2025-11-14', systolic: 138, diastolic: 88, heartRate: 78, weightLb: 210, bmi: 31.9, tempF: 98.6, respRate: 15, o2sat: 98 },
  { date: '2026-03-05', systolic: 141, diastolic: 90, heartRate: 76, weightLb: 215, bmi: 32.7, tempF: 98.3, respRate: 14, o2sat: 97 },
  { date: '2026-07-31', systolic: 146, diastolic: 92, heartRate: 77, weightLb: 219, bmi: 33.3, tempF: 98.4, respRate: 16, o2sat: 98 },
]

// ---------------------------------------------------------------------------
// Visits — 8 over two years. The last is today's draft encounter.
// ---------------------------------------------------------------------------

export const visits: Visit[] = [
  {
    id: 'visit-8',
    date: '2026-07-31',
    type: 'Diabetes & hypertension follow-up',
    provider: 'Sam Whitfield, PA-C',
    providerRole: 'pa',
    summary: 'Today. Jordan is here now.',
    significance: 'today',
    isCurrent: true,
  },
  {
    id: 'visit-7',
    date: '2026-06-18',
    type: 'Acute visit',
    provider: 'Sam Whitfield, PA-C',
    providerRole: 'pa',
    summary: 'Acute bacterial sinusitis. Amoxicillin 500 mg TID × 7 days prescribed.',
    significance: 'critical',
  },
  {
    id: 'visit-6',
    date: '2026-05-15',
    type: 'Diabetes follow-up',
    provider: 'Dr. Amara Osei',
    providerRole: 'physician',
    summary: 'A1c trending up despite dual therapy. Semaglutide 0.5 mg weekly started.',
    significance: 'watch',
  },
  {
    id: 'visit-5',
    date: '2026-03-05',
    type: 'Annual physical',
    provider: 'Dr. Amara Osei',
    providerRole: 'physician',
    summary: 'Routine annual. Weight up 5 lb. Nutrition referral placed. Retinal screening ordered.',
    significance: 'stable',
  },
  {
    id: 'visit-4',
    date: '2025-11-14',
    type: 'Diabetes & hypertension follow-up',
    provider: 'Dr. Amara Osei',
    providerRole: 'physician',
    summary: 'A1c 7.4, BP 138/88. Amlodipine 5 mg added to lisinopril.',
    significance: 'stable',
  },
  {
    id: 'visit-3',
    date: '2025-09-11',
    type: 'Hypertension follow-up',
    provider: 'Sam Whitfield, PA-C',
    providerRole: 'pa',
    summary: 'BP borderline. Home monitoring discussed. Chest X-ray ordered for cough — normal.',
    significance: 'stable',
  },
  {
    id: 'visit-2',
    date: '2025-03-20',
    type: 'Diabetes follow-up',
    provider: 'Dr. Amara Osei',
    providerRole: 'physician',
    summary: 'A1c 6.9, drifting up. Empagliflozin 10 mg added to metformin.',
    significance: 'stable',
  },
  {
    id: 'visit-1',
    date: '2024-08-15',
    type: 'Annual physical',
    provider: 'Dr. Amara Osei',
    providerRole: 'physician',
    summary: 'Baseline annual. A1c 6.6, BP 124/78. All chronic conditions well controlled.',
    significance: 'stable',
  },
]

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

/**
 * What a new note starts as.
 *
 * Not blank. Real systems pull forward the structured data they already hold —
 * vitals taken at check-in, the active problem list, medications — so the
 * clinician edits rather than transcribes. Subjective and assessment are the
 * parts only a person can write, but they are pre-filled here so the demo can
 * be driven without typing four paragraphs.
 */
export const draftTemplate: Omit<
  VisitNote,
  'id' | 'status' | 'createdAt' | 'updatedAt'
> = {
  visitId: 'visit-8',
  author: 'Sam Whitfield, PA-C',
  authorRole: 'pa',
  subjective:
    'Jordan presents for scheduled diabetes and hypertension follow-up. Reports taking all medications as prescribed. Started semaglutide 10 weeks ago; tolerating it, mild nausea in week one that has since resolved. Reports increased fatigue over the past 2–3 months and occasional ankle swelling by end of day. Completed a course of amoxicillin in June for sinusitis. Denies chest pain, shortness of breath, or vision changes.',
  objective:
    'BP 146/92 (repeat 144/90). HR 77. Weight 219 lb, up 4 lb from March. BMI 33.3. Trace bilateral ankle edema. Lungs clear. Heart regular rate and rhythm. Feet: intact sensation to monofilament bilaterally, no ulceration.',
  assessment:
    'Type 2 diabetes, uncontrolled — A1c 8.1, up from 7.4. Essential hypertension, uncontrolled — third consecutive rise. New stage 2 CKD with eGFR 68 and UACR 92, consistent with diabetic nephropathy.',
  plan:
    'Increase semaglutide to 1.0 mg weekly. Recommend discontinuing ibuprofen given declining renal function. Repeat BMP in 4 weeks. Endocrinology referral pending — follow up on scheduling. Discussed dietary sodium. Return in 6 weeks.',
}

/**
 * Today's note deliberately does not exist yet.
 *
 * The demo opens before documentation has been started, so the note's life is
 * visible from its actual beginning — nothing → draft → submitted → co-signed —
 * rather than picking it up halfway. It also means the physician's view has a
 * real "Sam hasn't started yet" state instead of always showing work in flight.
 */
export const initialNotes: VisitNote[] = [
  {
    id: 'note-prior',
    visitId: 'visit-3',
    author: 'Sam Whitfield, PA-C',
    authorRole: 'pa',
    status: 'cosigned',
    createdAt: '2025-09-11T14:20:00',
    updatedAt: '2025-09-11T14:52:00',
    submittedAt: '2025-09-11T14:52:00',
    cosignedAt: '2025-09-11T17:08:00',
    cosignedBy: 'Dr. Amara Osei',
    subjective: 'Follow-up for blood pressure. Reports intermittent dry cough.',
    objective: 'BP 134/86. Chest X-ray ordered.',
    assessment: 'Hypertension, borderline control. Cough, likely ACE-inhibitor related.',
    plan: 'Home BP monitoring. Chest X-ray. Continue current regimen.',
  },
]

export const confidentialNotes: ConfidentialNote[] = [
  {
    id: 'cnote-1',
    author: 'Dr. Amara Osei',
    createdAt: '2026-07-27T18:34:00',
    title: 'Private clinical context — HCV screen',
    body:
      'Reactive HCV antibody returned 07/24. I have not released this to the chart pending confirmatory HCV RNA, which I ordered 07/26 and expect back within the week. Antibody screens carry a meaningful false-positive rate, and I am not prepared to have Jordan learn of a possible hepatitis C diagnosis from a portal notification before we have a confirmed result and a treatment plan to offer alongside it.\n\nRising ALT (49 → 68) is consistent but non-specific; the July ultrasound showed hepatic steatosis, which is at least as likely given the BMI and diabetes.\n\nJordan disclosed a history of injection drug use at the May visit and asked explicitly that it stay out of the general record. That request is why this note is restricted.\n\nPlan: confirm RNA, then disclose in person. If confirmed, treatment is curative in the large majority of cases and I want to be able to say that in the same conversation.',
    restricted: {
      kind: 'confidential',
      placeholderLabel: '1 confidential note',
      // Not requestable: the psychosocial detail is here at the patient's
      // explicit request. A "request access" button would invite the PA to
      // apply pressure the patient never consented to.
      requestable: false,
    },
  },
]

// ---------------------------------------------------------------------------
// Imaging, referrals, immunizations
// ---------------------------------------------------------------------------

export const imaging: ImagingStudy[] = [
  {
    id: 'img-us',
    name: 'Abdominal ultrasound',
    date: '2026-07-24',
    modality: 'Ultrasound',
    impression:
      'Increased hepatic echogenicity consistent with hepatic steatosis. No focal lesion. Gallbladder, kidneys, and spleen unremarkable.',
    significance: 'watch',
    orderedBy: 'Dr. Amara Osei',
  },
  {
    id: 'img-retinal',
    name: 'Diabetic retinal screening',
    date: '2026-03-12',
    modality: 'Fundus photography',
    impression: 'No diabetic retinopathy in either eye. Repeat in 12 months.',
    significance: 'stable',
    orderedBy: 'Dr. Amara Osei',
  },
  {
    id: 'img-cxr',
    name: 'Chest X-ray, 2 view',
    date: '2025-09-11',
    modality: 'Radiography',
    impression: 'Clear lungs. Normal cardiomediastinal silhouette. No acute process.',
    significance: 'stable',
    orderedBy: 'Sam Whitfield, PA-C',
  },
]

export const referrals: Referral[] = [
  {
    id: 'ref-endo',
    specialty: 'Endocrinology',
    status: 'pending',
    requestedDate: '2026-05-15',
    reason: 'Uncontrolled type 2 diabetes despite dual therapy',
    significance: 'today',
    note: 'Placed 11 weeks ago, still unscheduled.',
  },
  {
    id: 'ref-cards',
    specialty: 'Cardiology',
    status: 'awaiting-scheduling',
    requestedDate: '2026-07-24',
    reason: 'Uncontrolled hypertension on two agents',
    significance: 'watch',
  },
  {
    id: 'ref-nutrition',
    specialty: 'Nutrition counseling',
    status: 'no-show',
    requestedDate: '2026-03-05',
    reason: 'Weight management, diabetic diet education',
    significance: 'watch',
    note: 'Jordan did not attend the scheduled 04/09 appointment.',
  },
  {
    id: 'ref-ophtho',
    specialty: 'Ophthalmology',
    status: 'completed',
    requestedDate: '2026-01-20',
    completedDate: '2026-03-12',
    reason: 'Annual diabetic retinal screening',
    significance: 'stable',
  },
]

export const immunizations: Immunization[] = [
  { id: 'imm-flu', name: 'Influenza, seasonal', date: '2025-10-08', status: 'up-to-date' },
  { id: 'imm-covid', name: 'COVID-19 booster', date: '2025-10-08', status: 'up-to-date' },
  { id: 'imm-tdap', name: 'Tdap', date: '2021-04-16', status: 'up-to-date' },
  { id: 'imm-shingles', name: 'Recombinant zoster (2 of 2)', date: '2024-06-11', status: 'up-to-date' },
  { id: 'imm-pneumo', name: 'Pneumococcal (PCV20)', date: '2024-06-11', status: 'up-to-date' },
  { id: 'imm-hepb', name: 'Hepatitis B (3 of 3)', date: '2019-08-22', status: 'up-to-date' },
]

// ---------------------------------------------------------------------------
// Seed audit trail — events before the demo session starts
// ---------------------------------------------------------------------------

const t = (iso: string) => new Date(iso).getTime()

export const seedAuditEvents: AuditEvent[] = [
  { id: 'aud-1', timestamp: t('2026-07-24T08:02:00'), actor: 'Lab Interface', actorRole: 'physician', action: 'viewed-item', target: 'Lab panel resulted', detail: '14 results filed to chart' },
  { id: 'aud-2', timestamp: t('2026-07-24T08:02:00'), actor: 'System', actorRole: 'physician', action: 'viewed-item', target: 'HCV antibody flagged pending release', detail: 'Auto-held for physician review', sensitive: true },
  { id: 'aud-3', timestamp: t('2026-07-26T16:41:00'), actor: 'Dr. Amara Osei', actorRole: 'physician', action: 'viewed-item', target: 'HCV antibody result', sensitive: true },
  { id: 'aud-4', timestamp: t('2026-07-27T18:34:00'), actor: 'Dr. Amara Osei', actorRole: 'physician', action: 'edited-note', target: 'Confidential note created', sensitive: true },
  { id: 'aud-5', timestamp: t('2026-07-31T09:12:00'), actor: 'Sam Whitfield, PA-C', actorRole: 'pa', action: 'viewed-chart', target: 'Chart opened' },
]
