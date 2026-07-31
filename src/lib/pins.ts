import {
  confidentialNotes,
  immunizations,
  imaging,
  labs,
  medications,
  problems,
  referrals,
} from '../data/patient'
import type {
  Immunization,
  ImagingStudy,
  LabResult,
  Medication,
  Problem,
  Referral,
} from '../data/types'
import { trendById } from './derive'

/**
 * Resolving a pin back into something renderable.
 *
 * Pins are stored as bare ids so the state layer never has to know what any of
 * these types are. Something has to turn an id back into a fact, and this is
 * it.
 *
 * **Anything clinical can be pinned.** Restricting by *type* is arbitrary from
 * the user's side — nobody can explain why potassium takes a pin and warfarin
 * does not, and an affordance that appears on some rows and not others just
 * reads as unfinished. The constraint that actually matters is on *how many*,
 * not on what: a pin only means something while pins are scarce, and a chart
 * with twelve of them has rebuilt the flat view above the ranked one. That
 * limit is stated rather than enforced (see `PIN_SOFT_LIMIT`).
 */

export type PinnedThing =
  | { kind: 'trend'; id: string; lab: LabResult }
  | { kind: 'problem'; id: string; problem: Problem }
  | { kind: 'medication'; id: string; med: Medication }
  | { kind: 'imaging'; id: string; study: ImagingStudy }
  | { kind: 'referral'; id: string; referral: Referral }
  | { kind: 'immunization'; id: string; immunization: Immunization }

/**
 * Past this many, the band says so. It does not refuse.
 *
 * A hard cap would be the app telling a clinician their judgment is wrong,
 * which nothing else here does — access durations, pin reasons and note
 * contents are all left to the person. Naming the tradeoff and trusting them
 * with it is the same posture.
 */
export const PIN_SOFT_LIMIT = 5

/**
 * Items that exist on the chart but must never take a pin.
 *
 * The restricted result and the confidential note. Pinning one is not a leak —
 * the placeholder carries no clinical payload either way — but it is a way for
 * the PA to apply standing pressure about a gate somebody else chose, which is
 * exactly the dynamic D5 avoids by rendering no request button on the
 * confidential note. If a thing cannot be requested, it should not be
 * promotable either.
 */
export function isPinnable(itemId: string): boolean {
  if (confidentialNotes.some((n) => n.id === itemId)) return false
  if (labs.some((l) => l.id === itemId && l.restricted)) return false
  return true
}

export function resolvePin(itemId: string): PinnedThing | undefined {
  if (!isPinnable(itemId)) return undefined

  const lab = trendById(itemId)
  if (lab) return { kind: 'trend', id: itemId, lab }

  const problem = problems.find((p) => p.id === itemId)
  if (problem) return { kind: 'problem', id: itemId, problem }

  const med = medications.find((m) => m.id === itemId)
  if (med) return { kind: 'medication', id: itemId, med }

  const study = imaging.find((i) => i.id === itemId)
  if (study) return { kind: 'imaging', id: itemId, study }

  const referral = referrals.find((r) => r.id === itemId)
  if (referral) return { kind: 'referral', id: itemId, referral }

  const immunization = immunizations.find((i) => i.id === itemId)
  if (immunization) return { kind: 'immunization', id: itemId, immunization }

  return undefined
}

/**
 * Does pinning this thing *move* it, or *copy* it?
 *
 * Trends move: the tiers they sit in are a ranked selection, and moving a card
 * between tiers changes nothing about what the chart contains.
 *
 * Everything else copies and stays put, marked in place. The problem list, the
 * medication list and the immunization record are **rosters** — their
 * completeness is the whole point, and a clinician scanning medications for an
 * interaction must see all thirteen. Lifting warfarin out of that list to
 * feature it at the top would be a safety defect dressed as tidiness.
 *
 * So the rule is about the section, not the item: a pin moves what was ranked
 * and copies what was enumerated.
 */
export function pinMoves(kind: PinnedThing['kind']): boolean {
  return kind === 'trend'
}
