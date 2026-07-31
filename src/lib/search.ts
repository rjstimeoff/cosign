import { immunizations, imaging, labs, medications, problems, referrals } from '../data/patient'
import { panel } from '../data/panel'
import type { PanelRow } from '../data/panel'
import { bloodPressureTrend, weightTrend } from './derive'

/**
 * Two searches, two verbs.
 *
 * `searchPanel` answers **go somewhere** — it moves you between records, and it
 * lives in the rail. `matchesChart` answers **find something here** — it locates
 * within the one record you already have open, and it lives in the chart's
 * standing bar.
 *
 * They are deliberately not the same field. A navigation control that re-scopes
 * itself to whatever is open stops being able to navigate: with Jordan's chart
 * open you could no longer jump to another patient without closing him first.
 * A field whose meaning changes under you also cannot be used from muscle
 * memory, because you have to look at the screen to predict what typing does.
 *
 * Matching is substring, case- and accent-insensitive, across every name a
 * clinician might reasonably use — including the short form, so `K` finds
 * potassium and `a1c` finds haemoglobin A1c.
 */

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

function hit(query: string, ...fields: Array<string | undefined>): boolean {
  const q = norm(query.trim())
  if (!q) return false
  return fields.some((f) => f && norm(f).includes(q))
}

/* ── The rail: go somewhere ─────────────────────────────────────────────── */

export interface PanelHit {
  row: PanelRow
  /** Only one chart is built. The rest say so rather than failing silently. */
  openable: boolean
}

export function searchPanel(query: string): PanelHit[] {
  if (!query.trim()) return []
  return panel
    .filter((p) => hit(query, p.name, p.mrn, p.reason, p.provider))
    .map((row) => ({ row, openable: Boolean(row.openable) }))
}

/* ── The chart: find something here ─────────────────────────────────────── */

/**
 * Everything in the open chart that the query touches, as a set of ids plus
 * per-section counts. The chart dims what does not match rather than removing
 * it — hiding non-matches would make the chart lie about its own contents,
 * which is the one thing this design will not do, and it would also destroy the
 * ranking the moment you typed a character.
 */
export interface ChartMatches {
  query: string
  active: boolean
  trendIds: Set<string>
  problemIds: Set<string>
  medicationIds: Set<string>
  imagingIds: Set<string>
  referralIds: Set<string>
  immunizationIds: Set<string>
  total: number
}

export function matchesChart(query: string): ChartMatches {
  const active = query.trim().length > 0

  const empty: ChartMatches = {
    query,
    active,
    trendIds: new Set(),
    problemIds: new Set(),
    medicationIds: new Set(),
    imagingIds: new Set(),
    referralIds: new Set(),
    immunizationIds: new Set(),
    total: 0,
  }
  if (!active) return empty

  // Vitals-derived trends are not in `labs`, so they are matched explicitly.
  const allTrends = [...labs, bloodPressureTrend(), weightTrend()]

  const trendIds = new Set(
    allTrends
      .filter((l) => hit(query, l.name, l.shortName, l.panel, l.unit))
      .map((l) => l.id),
  )
  const problemIds = new Set(
    problems.filter((p) => hit(query, p.name, p.icd10, p.note)).map((p) => p.id),
  )
  const medicationIds = new Set(
    medications
      .filter((m) => hit(query, m.name, m.dose, m.frequency, m.prescriber))
      .map((m) => m.id),
  )
  const imagingIds = new Set(
    imaging.filter((i) => hit(query, i.name, i.impression)).map((i) => i.id),
  )
  const referralIds = new Set(
    referrals.filter((r) => hit(query, r.specialty, r.status)).map((r) => r.id),
  )
  const immunizationIds = new Set(
    immunizations.filter((i) => hit(query, i.name)).map((i) => i.id),
  )

  return {
    query,
    active,
    trendIds,
    problemIds,
    medicationIds,
    imagingIds,
    referralIds,
    immunizationIds,
    total:
      trendIds.size +
      problemIds.size +
      medicationIds.size +
      imagingIds.size +
      referralIds.size +
      immunizationIds.size,
  }
}
