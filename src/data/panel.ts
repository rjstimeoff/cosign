import { patient } from './patient'

/**
 * The rest of today's panel.
 *
 * Scaffolding, not content. These rows exist so Jordan Reyes reads as one
 * patient among several rather than as the whole application — a chart should
 * be something you *enter*, and it cannot be if there is nowhere to enter it
 * from.
 *
 * Everything past name, time, and reason is deliberately absent: no problems,
 * no labs, no second chart. Inventing clinical detail for seven patients nobody
 * can open would be inventing evidence, and the one claim this prototype makes
 * is that its chart is honest about what it knows.
 *
 * Exactly one row opens. The others say so when you try.
 */

export type PanelState = 'in-room' | 'checked-in' | 'scheduled' | 'complete'

export interface PanelRow {
  id: string
  name: string
  age: number
  pronouns: string
  mrn: string
  /** Appointment time, 24h, for sorting; displayed via `formatClock`. */
  time: string
  reason: string
  provider: string
  state: PanelState
  /** Only Jordan. See the note above. */
  openable?: boolean
}

export const PANEL_STATE_LABEL: Record<PanelState, string> = {
  'in-room': 'In room',
  'checked-in': 'Checked in',
  scheduled: 'Scheduled',
  complete: 'Complete',
}

export const panel: PanelRow[] = [
  {
    id: 'pt-marisol-vega',
    name: 'Marisol Vega',
    age: 61,
    pronouns: 'she/her',
    mrn: 'MRN 4417-1093',
    time: '08:15',
    reason: 'Post-op wound check',
    provider: 'Sam Whitfield, PA-C',
    state: 'complete',
  },
  {
    id: 'pt-desmond-clark',
    name: 'Desmond Clark',
    age: 38,
    pronouns: 'he/him',
    mrn: 'MRN 4417-3341',
    time: '08:40',
    reason: 'Lower back pain, 3 weeks',
    provider: 'Sam Whitfield, PA-C',
    state: 'complete',
  },
  {
    id: patient.id,
    name: patient.name,
    age: patient.age,
    pronouns: patient.pronouns,
    mrn: patient.mrn,
    time: '09:00',
    reason: 'Diabetes & hypertension follow-up',
    provider: patient.primaryPa,
    state: 'in-room',
    openable: true,
  },
  {
    id: 'pt-anneke-brandt',
    name: 'Anneke Brandt',
    age: 29,
    pronouns: 'she/her',
    mrn: 'MRN 4417-5507',
    time: '09:30',
    reason: 'Contraception counselling',
    provider: 'Sam Whitfield, PA-C',
    state: 'checked-in',
  },
  {
    id: 'pt-tobias-nkemelu',
    name: 'Tobias Nkemelu',
    age: 54,
    pronouns: 'he/him',
    mrn: 'MRN 4417-2971',
    time: '10:00',
    reason: 'Annual physical',
    provider: 'Dr. Amara Osei',
    state: 'checked-in',
  },
  {
    id: 'pt-priya-raman',
    name: 'Priya Raman',
    age: 43,
    pronouns: 'she/her',
    mrn: 'MRN 4417-6620',
    time: '10:45',
    reason: 'Thyroid recheck',
    provider: 'Sam Whitfield, PA-C',
    state: 'scheduled',
  },
  {
    id: 'pt-gerald-osborne',
    name: 'Gerald Osborne',
    age: 72,
    pronouns: 'he/him',
    mrn: 'MRN 4417-0884',
    time: '11:15',
    reason: 'Anticoagulation review',
    provider: 'Dr. Amara Osei',
    state: 'scheduled',
  },
  {
    id: 'pt-hana-sato',
    name: 'Hana Sato',
    age: 34,
    pronouns: 'she/her',
    mrn: 'MRN 4417-7318',
    time: '11:40',
    reason: 'Rash, follow-up',
    provider: 'Sam Whitfield, PA-C',
    state: 'scheduled',
  },
]

/** `09:00` → `9:00 AM`. The panel is the one place a clock beats a date. */
export function formatClock(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const suffix = h < 12 ? 'AM' : 'PM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}
