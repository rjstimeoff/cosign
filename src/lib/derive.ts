import { allergies, labs, medications, vitals } from '../data/patient'
import type { LabResult, Medication } from '../data/types'

/**
 * Vitals rendered as trends.
 *
 * Blood pressure is two numbers that move together, so the sparkline plots
 * systolic (the one that drives decisions) while the displayed value stays the
 * familiar `146/92`. Plotting both lines would be more complete and less
 * readable — a card this size gets one shape.
 */
export function bloodPressureTrend(): LabResult {
  return {
    id: 'vital-bp',
    name: 'Blood pressure',
    shortName: 'Blood pressure',
    unit: 'mmHg',
    referenceRange: '< 130/80',
    refHigh: 130,
    panel: 'Vitals',
    significance: 'today',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: vitals[vitals.length - 1].date,
    interpretation:
      'Third consecutive rise, on lisinopril and amlodipine together.',
    points: vitals.map((v) => ({
      date: v.date,
      value: v.systolic,
      display: `${v.systolic}/${v.diastolic}`,
      abnormal: v.systolic >= 130 ? ('high' as const) : undefined,
    })),
  }
}

export function weightTrend(): LabResult {
  return {
    id: 'vital-weight',
    name: 'Weight',
    shortName: 'Weight',
    unit: 'lb',
    referenceRange: 'BMI < 25',
    panel: 'Vitals',
    significance: 'watch',
    trend: 'rising',
    valence: 'worsening',
    resultedDate: vitals[vitals.length - 1].date,
    interpretation: 'Up 23 lb over two years. BMI 29.8 → 33.3.',
    points: vitals.map((v) => ({ date: v.date, value: v.weightLb })),
  }
}

/**
 * Cross-checks the medication list against allergies.
 *
 * This exists as real logic rather than an authored flag so the interface can
 * claim it *found* the conflict. A hand-written warning proves nothing; a
 * derived one means any medication added to this chart would be checked the
 * same way.
 */
export function allergyConflicts(): Array<{
  med: Medication
  allergen: string
  reaction: string
}> {
  const out: Array<{ med: Medication; allergen: string; reaction: string }> = []
  for (const med of medications) {
    const name = med.name.toLowerCase()
    for (const allergy of allergies) {
      if (allergy.crossReactsWith.some((c) => name.includes(c))) {
        out.push({
          med,
          allergen: allergy.allergen,
          reaction: `${allergy.reaction} (${allergy.severity})`,
        })
      }
    }
  }
  return out
}

/**
 * Everything the chart considers a safety problem right now: derived allergy
 * conflicts, plus critical medication flags that are not already one of them.
 *
 * This exists so the standing bar and the banner cannot disagree. They did:
 * the bar counted only the derived conflicts and said "1" directly above a
 * banner that said "2". A summary that contradicts the thing it summarises is
 * worse than no summary, because it makes the reader distrust both numbers.
 */
export function safetyFlags(): Array<
  | { kind: 'allergy'; med: Medication; allergen: string; reaction: string }
  | { kind: 'flag'; med: Medication; label: string; detail: string }
> {
  const conflicts = allergyConflicts()
  const out: ReturnType<typeof safetyFlags> = conflicts.map((c) => ({
    kind: 'allergy' as const,
    ...c,
  }))
  for (const med of medications) {
    if (conflicts.some((c) => c.med.id === med.id)) continue
    const flag = med.flags?.find((f) => f.severity === 'critical')
    if (flag) out.push({ kind: 'flag', med, label: flag.label, detail: flag.detail })
  }
  return out
}

/** Labs whose latest value sits outside the reference range. */
export function abnormalLabs(): LabResult[] {
  return labs.filter((l) => {
    const last = l.points[l.points.length - 1]
    return last.abnormal !== undefined
  })
}

/** The measurements driving today's visit, in the order a clinician reads them. */
export function todaysTrends(): LabResult[] {
  const byId = (id: string) => labs.find((l) => l.id === id)!
  return [byId('lab-a1c'), bloodPressureTrend(), byId('lab-egfr')]
}

/** Second tier — moving, relevant, not the headline. */
export function watchTrends(): LabResult[] {
  const byId = (id: string) => labs.find((l) => l.id === id)!
  return [
    byId('lab-glucose'),
    byId('lab-uacr'),
    byId('lab-alt'),
    byId('lab-potassium'),
    weightTrend(),
    byId('lab-ldl'),
  ]
}

/** Everything else — present, reachable, quiet. */
export function stableLabs(): LabResult[] {
  return labs.filter(
    (l) => l.significance === 'stable' && !l.restricted,
  )
}

/**
 * Every trend the chart can rank, by id — the lookup a pin needs.
 *
 * Pins are stored as bare ids so the state layer never has to know what a
 * `LabResult` is. That means something has to turn an id back into a trend,
 * including the two that are derived from vitals rather than drawn from the
 * lab table, which is why this cannot simply index `labs`.
 */
export function trendById(id: string): LabResult | undefined {
  if (id === 'vital-bp') return bloodPressureTrend()
  if (id === 'vital-weight') return weightTrend()
  return labs.find((l) => l.id === id)
}

/**
 * The chart's ranking, after the clinician has had their say.
 *
 * A pinned trend *moves* — it leaves the tier the data put it in and appears
 * at the top. It is not copied. Showing the same measurement twice would make
 * the chart look like it could not decide, and the promise the whole design
 * rests on is that position means something.
 */
export function applyPins(pinnedIds: string[]): {
  pinned: LabResult[]
  today: LabResult[]
  watching: LabResult[]
  quiet: LabResult[]
} {
  const isPinned = (l: LabResult) => pinnedIds.includes(l.id)
  const without = (list: LabResult[]) => list.filter((l) => !isPinned(l))

  return {
    // Ordered by when they were pinned, not by significance: the clinician
    // put them in an order, and reordering their choices by the same ranking
    // they just overrode would be the chart arguing back.
    pinned: pinnedIds
      .map((id) => trendById(id))
      .filter((l): l is LabResult => Boolean(l)),
    today: without(todaysTrends()),
    watching: without(watchTrends()),
    quiet: without(stableLabs()),
  }
}
