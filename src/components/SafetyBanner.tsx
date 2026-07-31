import { safetyFlags } from '../lib/derive'
import { formatDate } from '../lib/format'

/**
 * Safety conflicts, above everything.
 *
 * Two rules govern this component:
 *
 * 1. It renders nothing when there is nothing to say. A banner that is always
 *    present is a banner nobody reads — the empty state has to be *absence*,
 *    not "no alerts found".
 * 2. Each item states the conflict, the evidence, and the date. "Allergy
 *    conflict" alone is an accusation; the clinician needs enough to judge it
 *    in place, without opening two other sections to reconstruct why.
 *
 * This is the one place in the chart that uses red. Nothing else earns it.
 */
export default function SafetyBanner() {
  /* One source, shared with the standing bar. See `safetyFlags`. */
  const flags = safetyFlags()
  const total = flags.length
  if (total === 0) return null

  return (
    <section
      aria-labelledby="safety-heading"
      className="rounded-lg border border-critical-500/30 bg-critical-50 p-3"
    >
      <h2
        id="safety-heading"
        className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-critical-700"
      >
        <span
          aria-hidden="true"
          className="grid size-4 place-items-center rounded-full bg-critical-600 text-[10px] font-bold text-white"
        >
          !
        </span>
        Needs attention now
        <span className="rounded-full bg-critical-600 px-1.5 text-[10px] text-white tnum">
          {total}
        </span>
      </h2>

      <ul className="space-y-2">
        {flags.map((f) => (
          <li
            key={f.med.id}
            className="rounded-md border border-critical-100 bg-white p-2.5"
          >
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-base font-semibold text-ink-950">
                {f.med.name} {f.med.dose}
              </span>
              <span className="rounded bg-critical-100 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wide text-critical-700">
                {f.kind === 'allergy' ? 'Allergy conflict' : f.label}
              </span>
            </div>

            {f.kind === 'allergy' ? (
              <>
                <p className="mt-1 text-xs leading-snug text-ink-700">
                  Patient has a documented <strong>{f.allergen}</strong> allergy —{' '}
                  {f.reaction}. {f.med.name} is in the same drug class.
                </p>
                <p className="mt-1 text-2xs text-ink-500 tnum">
                  Prescribed {formatDate(f.med.startedDate)} by {f.med.prescriber}
                  {f.med.endedDate
                    ? ` · course completed ${formatDate(f.med.endedDate)}`
                    : ''}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-xs leading-snug text-ink-700">{f.detail}</p>
                <p className="mt-1 text-2xs text-ink-500 tnum">
                  Active since {formatDate(f.med.startedDate)} · {f.med.frequency}
                </p>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
