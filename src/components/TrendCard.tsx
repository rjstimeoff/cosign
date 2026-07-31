import type { LabResult } from '../data/types'
import { formatDelta, formatMonth, formatValue } from '../lib/format'
import PinButton from './PinButton'
import Sparkline from './Sparkline'

/**
 * One measurement that is doing something.
 *
 * The hierarchy inside the card is deliberate and reads top-to-bottom in
 * decreasing urgency:
 *
 *   1. the current value, large              — "what is it now"
 *   2. the change and the shape              — "which way is it going"   ← the finding
 *   3. the reference range                   — "should I care"
 *   4. one sentence of plain language        — "why"
 *
 * Most chart software stops at (1). The brief's whole complaint about flat
 * presentation is really a complaint that (2) is left as an exercise for the
 * reader, and (4) is left in someone's head.
 */

interface Props {
  lab: LabResult
  onOpen?: (labId: string) => void
  /**
   * Second-tier presentation: same information architecture, less of it.
   *
   * The first draft rendered every trend at full size, and the three that
   * drive the visit ended up carrying identical weight to the six that merely
   * moved. Nine equal cards is the flat chart again, just with nicer cards —
   * so the tiers have to differ in *size*, not only in heading. Compact drops
   * the interpretation sentence and halves the value's type size, which is
   * enough for the eye to sort them without reading a word.
   */
  compact?: boolean
}

export default function TrendCard({ lab, onOpen, compact = false }: Props) {
  const pts = lab.points
  const current = pts[pts.length - 1]
  const previous = pts.length > 1 ? pts[pts.length - 2] : undefined
  const first = pts[0]

  const worsening = lab.valence === 'worsening'
  const improving = lab.valence === 'improving'

  const accent = worsening
    ? 'text-attn-700'
    : improving
      ? 'text-good-700'
      : 'text-ink-600'

  const arrow = lab.trend === 'rising' ? '↑' : lab.trend === 'falling' ? '↓' : '→'

  const Wrapper = onOpen ? 'button' : 'div'

  return (
    <Wrapper
      {...(onOpen
        ? {
            type: 'button' as const,
            onClick: () => onOpen(lab.id),
            'aria-label': `${lab.name}, currently ${current.display ?? current.value} ${lab.unit}. ${lab.interpretation ?? ''} Open full trend.`,
          }
        : {})}
      className={[
        'group relative flex w-full flex-col text-left transition-shadow duration-150',
        compact ? 'gap-1 rounded-md border p-2.5' : 'gap-2 rounded-lg border p-3',
        compact ? 'bg-ink-50/60' : 'bg-white',
        worsening && !compact ? 'border-attn-100' : 'border-ink-200',
        onOpen ? 'hover:shadow-md hover:border-ink-300 cursor-pointer' : '',
      ].join(' ')}
    >
      {/* Row 1 — identity */}
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-ink-700">{lab.shortName}</span>
        <span className="flex items-center gap-1.5">
          <span className="text-2xs uppercase tracking-wide text-ink-400">
            {lab.panel}
          </span>
          <PinButton itemId={lab.id} label={lab.name} />
        </span>
      </div>

      {/* Row 2 — the value and the change, side by side so the eye gets both
          in a single fixation rather than two */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1">
          <span
            className={`tnum font-semibold leading-none text-ink-950 ${
              compact ? 'text-lg' : 'text-num'
            }`}
          >
            {current.display ?? formatValue(current.value, pts.map((p) => p.value))}
          </span>
          {lab.unit && (
            <span className="text-2xs text-ink-500">{lab.unit}</span>
          )}
        </div>
        <Sparkline
          points={pts}
          refLow={lab.refLow}
          refHigh={lab.refHigh}
          valence={lab.valence}
          width={compact ? 84 : 132}
          height={compact ? 26 : 36}
          label={`${lab.shortName} trend: ${pts
            .map((p) => `${p.value} in ${formatMonth(p.date)}`)
            .join(', ')}`}
        />
      </div>

      {/* Row 3 — the delta, stated twice at two timescales. Recent change tells
          you what just happened; total change tells you whether it is a blip. */}
      {previous && (
        <div className={`flex items-center gap-2 text-xs font-medium ${accent}`}>
          <span aria-hidden="true">{arrow}</span>
          <span className="tnum">
            {formatDelta(previous.value, current.value)} since{' '}
            {formatMonth(previous.date)}
          </span>
          {pts.length > 2 && !compact && (
            <span className="tnum text-ink-400 font-normal">
              ({formatDelta(first.value, current.value)} since{' '}
              {formatMonth(first.date)})
            </span>
          )}
        </div>
      )}

      {/* Row 4 — the reference range, quiet. Mono: a reference range is a
          threshold the lab publishes, not a finding about this patient. Setting
          it in the metal separates "what the system says is normal" from "what
          Jordan's value is", which are the two things being compared. */}
      <div className="font-mono text-2xs text-ink-500 tnum">
        Reference {lab.referenceRange}
      </div>

      {/* Row 5 — plain language, because the number is not the finding.
          Dropped in compact: a second-tier trend earns a shape and a delta,
          not a sentence. */}
      {lab.interpretation && !compact && (
        <p className="text-xs leading-snug text-ink-600">{lab.interpretation}</p>
      )}

      {/* Screen-reader access to the underlying series. The sparkline carries a
          summary label, but a keyboard user auditing a trend deserves the data. */}
      <table className="sr-only">
        <caption>{lab.name} results</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Value ({lab.unit})</th>
          </tr>
        </thead>
        <tbody>
          {pts.map((p) => (
            <tr key={p.date}>
              <th scope="row">{formatMonth(p.date)}</th>
              <td>
                {p.display ?? p.value}
                {p.abnormal ? ` (${p.abnormal})` : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Wrapper>
  )
}
