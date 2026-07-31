import { formatDuration } from '../lib/format'

/**
 * The countdown.
 *
 * This element carries the single hardest requirement in the brief: the PA
 * must understand *without documentation* that access ends, and when. So it
 * says the remaining time in words and digits, and it changes character as it
 * runs out rather than only shrinking a number.
 *
 * Three bands, chosen so the transition is felt rather than read:
 *
 *   > 5 min   calm violet — informational
 *   1–5 min   amber, and the phrasing shifts to "ends in"
 *   < 1 min   amber with a pulse, seconds foregrounded
 *
 * Accessibility:
 * - `role="timer"` with `aria-live="off"` by default, because a per-second
 *   live region is unusable with a screen reader.
 * - A separate polite announcement fires once at the 1-minute mark. That is
 *   the moment a warning is actually useful; announcing every tick is noise
 *   and announcing nothing is the silent disappearance the brief rules out.
 */

interface Props {
  expiresAt: number
  now: number
  /** Compact form for inline use next to a heading. */
  size?: 'sm' | 'md'
}

export default function AccessCountdown({ expiresAt, now, size = 'md' }: Props) {
  const remaining = Math.max(0, expiresAt - now)
  const minutes = remaining / 60_000

  const urgent = minutes < 1
  const warning = minutes < 5 && !urgent

  const tone = urgent
    ? 'bg-attn-100 text-attn-700 border-attn-500/40'
    : warning
      ? 'bg-attn-50 text-attn-700 border-attn-500/30'
      : 'bg-gate-100 text-gate-700 border-gate-500/30'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium ${tone} ${
        size === 'sm' ? 'text-2xs' : 'text-xs'
      } ${urgent ? 'motion-safe:animate-pulse' : ''}`}
    >
      <svg
        aria-hidden="true"
        width="11"
        height="11"
        viewBox="0 0 12 12"
        fill="none"
        className="shrink-0"
      >
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M6 3.2V6l1.9 1.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <span className="tnum" role="timer" aria-live="off">
        {formatDuration(remaining)}
      </span>
      <span>left</span>

      {/* Announced once, at the point where it changes what the PA should do. */}
      <span className="sr-only" aria-live="polite">
        {urgent ? 'Less than one minute of access remaining.' : ''}
      </span>
    </span>
  )
}
