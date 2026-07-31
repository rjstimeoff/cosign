import type { NoteStatus } from '../data/types'

/**
 * Where a note is in its life, as a shape rather than a word.
 *
 * The brief is specific that a non-technical user has to track this at a
 * glance, "not a flat text box with a button". So the state is a track with
 * three fixed stops — Draft, Submitted, Co-signed — and the note's position on
 * it is the primary signal. Reading the label is confirmation, not the
 * mechanism.
 *
 * `returned` is deliberately NOT a fourth stop. It is a *reversal*: the note
 * travels back to the first stop and the track carries a mark saying it came
 * back and why. Modelling it as a fourth forward step would imply progress,
 * when what actually happened is that the note lost ground. That distinction
 * is the whole reason the PA needs to look at this thing.
 *
 * `revised` sits at Draft with the return still visible, so the PA can see
 * they are working on something that has already been sent back once.
 */

interface Props {
  status: NoteStatus
  compact?: boolean
}

const STOPS = [
  { key: 'draft', label: 'Draft', hint: 'Being written' },
  { key: 'submitted', label: 'Submitted', hint: 'Waiting on physician' },
  { key: 'cosigned', label: 'Co-signed', hint: 'In the record' },
] as const

/** Which stop the note currently occupies. */
function positionOf(status: NoteStatus): number {
  switch (status) {
    case 'draft':
    case 'returned':
    case 'revised':
      return 0
    case 'submitted':
      return 1
    case 'cosigned':
      return 2
  }
}

export default function NoteStatusTrack({ status, compact = false }: Props) {
  const pos = positionOf(status)
  const cameBack = status === 'returned' || status === 'revised'

  return (
    <div>
      <ol
        className={`flex items-center ${compact ? 'gap-1' : 'gap-1.5'}`}
        aria-label={`Note status: ${STOPS[pos].label}${cameBack ? ', returned for revision' : ''}`}
      >
        {STOPS.map((stop, i) => {
          const done = i < pos
          const current = i === pos
          const isCosigned = status === 'cosigned'

          return (
            <li key={stop.key} className="flex items-center gap-1.5">
              <span
                className={[
                  'flex items-center gap-1.5 rounded-full border px-2 py-0.5 transition-colors',
                  compact ? 'text-[10px]' : 'text-2xs',
                  current && cameBack
                    ? 'border-attn-500/50 bg-attn-50 text-attn-700 font-semibold'
                    : current && isCosigned
                      ? 'border-good-600/40 bg-good-50 text-good-700 font-semibold'
                      : current
                        ? 'border-link-600/40 bg-link-100 text-link-700 font-semibold'
                        : done
                          ? 'border-ink-200 bg-ink-50 text-ink-500'
                          : 'border-dashed border-ink-200 bg-transparent text-ink-400',
                ].join(' ')}
              >
                {done && (
                  <svg aria-hidden="true" width="8" height="8" viewBox="0 0 10 10" fill="none">
                    <path d="M1.5 5.2l2.3 2.3L8.5 2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {current && (
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      cameBack
                        ? 'bg-attn-500'
                        : isCosigned
                          ? 'bg-good-600'
                          : 'bg-link-600 motion-safe:animate-pulse'
                    }`}
                  />
                )}
                {stop.label}
              </span>

              {i < STOPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`h-px ${compact ? 'w-3' : 'w-5'} ${
                    i < pos ? 'bg-ink-300' : 'bg-ink-200'
                  }`}
                />
              )}
            </li>
          )
        })}
      </ol>

      {!compact && (
        <p className="mt-1 text-2xs text-ink-500">
          {cameBack
            ? 'Returned by Dr. Osei — needs your revision before it can be co-signed.'
            : STOPS[pos].hint}
        </p>
      )}
    </div>
  )
}
