// Domain types for the chart portal prototype.
//
// Design note: almost every clinical entity here carries a `significance` field.
// That is the backbone of the whole interface — the chart is not sorted by
// category, it is sorted by whether something changed. See DECISIONS.md.

export type Role = 'physician' | 'pa'

/** How loudly an item should argue for attention at today's visit. */
export type Significance =
  | 'critical' // acute safety issue — surfaces above the fold, always
  | 'today' // the reason this visit exists
  | 'watch' // trending wrong, not yet urgent
  | 'stable' // present, unremarkable, stays reachable but quiet

export type TrendDirection = 'rising' | 'falling' | 'flat'

/** Whether a rising value is good, bad, or neutral for this measure. */
export type TrendValence = 'improving' | 'worsening' | 'neutral'

// ---------------------------------------------------------------------------
// Access control
// ---------------------------------------------------------------------------

/**
 * Why an item is restricted. These are deliberately different kinds of secret:
 *
 * - `pending-release` is a *temporary workflow state*. The physician reviews
 *   first; the PA sees it in days regardless. The gate is about sequence.
 * - `confidential` is a *permanent judgment gate*. It may never open, and
 *   that is the correct outcome.
 *
 * Treating these identically would be the easy mistake.
 */
export type RestrictionKind = 'pending-release' | 'confidential'

export type AccessState =
  | 'visible' // no gate
  | 'locked' // gated; the PA knows it exists but not what it is
  | 'granted' // temporarily unlocked, counting down
  | 'expired' // was granted, now lapsed — deliberately not the same as `locked`

export interface Restricted {
  kind: RestrictionKind
  /**
   * What the PA is allowed to know *without* access. Category only, never
   * clinical payload: "1 result pending physician review", never the test name.
   */
  placeholderLabel: string
  /** Whether the PA may even ask for this. Confidential notes are not requestable. */
  requestable: boolean
}

export type RequestStatus = 'pending' | 'granted' | 'denied' | 'expired'

export interface AccessRequest {
  id: string
  itemId: string
  requestedBy: string
  requestedAt: string
  /** Reason code, modelled on Epic's Break-the-Glass codes. */
  reasonCode: string
  reasonNote?: string
  status: RequestStatus
  decidedAt?: string
  decidedBy?: string
  /** Physician's note when denying, or context when granting. */
  decisionNote?: string
  /** Epoch ms when a granted window closes. */
  expiresAt?: number
  /** Minutes the physician chose to grant for. */
  grantedDurationMinutes?: number
}

// ---------------------------------------------------------------------------
// Clinical entities
// ---------------------------------------------------------------------------

export interface Patient {
  id: string
  name: string
  preferredName?: string
  age: number
  dob: string
  pronouns: string
  mrn: string
  phone: string
  address: string
  insurance: string
  primaryPhysician: string
  primaryPa: string
  lastVisit: string
  photoInitials: string
}

export interface Problem {
  id: string
  name: string
  icd10: string
  onsetDate: string
  significance: Significance
  /** One line on why this matters right now, shown only when significant. */
  note?: string
  /** Ids of labs that track this problem — powers "show me the evidence". */
  relatedLabIds?: string[]
}

export type MedFlagSeverity = 'critical' | 'warning'

export interface MedFlag {
  severity: MedFlagSeverity
  label: string
  detail: string
}

export interface Medication {
  id: string
  name: string
  dose: string
  frequency: string
  startedDate: string
  endedDate?: string
  prescriber: string
  treats: string
  significance: Significance
  /**
   * Safety conflicts detected against allergies and labs. The chart's job is to
   * find these, not to make the clinician find them.
   */
  flags?: MedFlag[]
  isRecent?: boolean
}

export interface Allergy {
  id: string
  allergen: string
  reaction: string
  severity: 'severe' | 'moderate' | 'mild'
  notedDate: string
  /** Drug classes that trip this allergy — used for the conflict check. */
  crossReactsWith: string[]
}

export interface LabPoint {
  date: string
  value: number
  /** Rendered value when the number alone is not the whole story. */
  display?: string
  abnormal?: 'high' | 'low'
}

export interface LabResult {
  id: string
  name: string
  shortName: string
  unit: string
  referenceRange: string
  refLow?: number
  refHigh?: number
  points: LabPoint[]
  significance: Significance
  trend: TrendDirection
  valence: TrendValence
  panel: string
  /** Plain-language reading of the trend, for a clinician scanning fast. */
  interpretation?: string
  restricted?: Restricted
  resultedDate: string
}

/**
 * A clinician's manual promotion of one measurement to the top of the chart.
 *
 * The chart ranks itself from `significance`, which is authored in the data and
 * would be computed from reference ranges and trend slope in a real product.
 * Either way it is a *default*, not a verdict — it encodes what usually matters
 * for a patient like this, and cannot know what matters for this one. A pin is
 * the clinician disagreeing, on the record.
 *
 * Pins are **shared, not personal**. If Sam pins Jordan's eGFR, Dr. Osei sees
 * it pinned, by Sam, dated. That makes a pin a small clinical act rather than a
 * view preference, which is why it carries attribution and why it is written to
 * the audit trail alongside grants and co-signatures. It is also the quietest
 * way one clinician tells another "watch this" — communication through
 * structure rather than through a message nobody reads.
 */
export interface Pin {
  itemId: string
  pinnedBy: string
  pinnedByRole: Role
  pinnedAt: string
  /** Optional, and optional on purpose — see `pinItem` in state/session. */
  reason?: string
}

export interface VitalReading {
  date: string
  systolic: number
  diastolic: number
  heartRate: number
  weightLb: number
  bmi: number
  tempF: number
  respRate: number
  o2sat: number
}

export type NoteStatus =
  | 'draft'
  | 'submitted'
  | 'cosigned'
  | 'returned'
  | 'revised'

export interface VisitNote {
  id: string
  visitId: string
  author: string
  authorRole: Role
  status: NoteStatus
  createdAt: string
  updatedAt: string
  submittedAt?: string
  cosignedAt?: string
  cosignedBy?: string
  returnedAt?: string
  returnComment?: string
  subjective: string
  objective: string
  assessment: string
  plan: string
}

export interface Visit {
  id: string
  date: string
  type: string
  provider: string
  providerRole: Role
  summary: string
  significance: Significance
  isCurrent?: boolean
  noteId?: string
}

export interface ImagingStudy {
  id: string
  name: string
  date: string
  modality: string
  impression: string
  significance: Significance
  orderedBy: string
}

export type ReferralStatus =
  | 'pending'
  | 'completed'
  | 'no-show'
  | 'awaiting-scheduling'

export interface Referral {
  id: string
  specialty: string
  status: ReferralStatus
  requestedDate: string
  completedDate?: string
  reason: string
  significance: Significance
  note?: string
}

export interface Immunization {
  id: string
  name: string
  date: string
  status: 'up-to-date' | 'due' | 'overdue'
}

export interface ConfidentialNote {
  id: string
  author: string
  createdAt: string
  title: string
  body: string
  restricted: Restricted
}

// ---------------------------------------------------------------------------
// Audit
// ---------------------------------------------------------------------------

export type AuditAction =
  | 'viewed-chart'
  | 'viewed-item'
  | 'edited-note'
  | 'submitted-note'
  | 'cosigned-note'
  | 'returned-note'
  | 'requested-access'
  | 'granted-access'
  | 'denied-access'
  | 'access-expired'
  | 'released-result'
  | 'switched-role'
  | 'pinned-item'
  | 'unpinned-item'

export interface AuditEvent {
  id: string
  timestamp: number
  actor: string
  actorRole: Role
  action: AuditAction
  target: string
  detail?: string
  /** Access-control events are the ones a compliance reader actually wants. */
  sensitive?: boolean
  /**
   * Demo scaffolding rather than a clinical event.
   *
   * Role switching only exists because this is a prototype — a real deployment
   * logs authentication, not a toggle. Listing it beside "Returned note" as an
   * equal makes the log noisier and less believable, so it is recorded (the
   * demo should not hide its own seams) but filtered out by default.
   */
  demo?: boolean
}
