import { confidentialNotes, labs } from '../data/patient'
import { useSession } from '../state/session'

/**
 * The moment access ends.
 *
 * The brief is explicit: access must not simply disappear in silence. So the
 * lapse is announced, and the announcement has to do three things at once —
 * say what ended, say why it ended, and say what the PA can do next. A toast
 * that only says "access expired" leaves someone mid-task with no route
 * forward, which is its own kind of silence.
 *
 * Deliberately *not* a modal. Expiry is not the PA's fault and does not need
 * consent — it needs acknowledgement. A modal would seize focus from whatever
 * they were typing, which is a worse interruption than the one it is reporting.
 * It persists until dismissed rather than auto-hiding, so it cannot be missed
 * by someone who looked away.
 *
 * It names the *category*, never the item — the same disclosure rule that
 * governs the placeholder. Access ending must not leak what the access was for.
 */
export default function ExpiryNotice() {
  const { justExpired, acknowledgeExpiry, role } = useSession()

  if (!justExpired || role !== 'pa') return null

  const label = placeholderFor(justExpired.itemId) ?? 'a restricted item'
  const revoked = justExpired.reason === 'revoked'

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed bottom-4 left-1/2 z-50 w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 motion-safe:animate-[slideUp_220ms_cubic-bezier(0.2,0.9,0.3,1)]"
    >
      <div className="overflow-hidden rounded-xl border border-ink-300 bg-white shadow-2xl">
        <div className="flex items-start gap-3 p-3.5">
          <span
            aria-hidden="true"
            className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink-100"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-ink-600">
              <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M4.75 6V4.25a2.25 2.25 0 014.5 0V6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink-950">
              {revoked
                ? 'Dr. Osei ended your access'
                : 'Your temporary access has ended'}
            </p>
            <p className="mt-0.5 text-xs leading-snug text-ink-600">
              {revoked ? (
                <>
                  Dr. Osei closed your access to{' '}
                  <strong>{label.toLowerCase()}</strong> before the time was up,
                  and it is restricted again.
                </>
              ) : (
                <>
                  The time Dr. Osei granted for{' '}
                  <strong>{label.toLowerCase()}</strong> has run out, and it is
                  restricted again.
                </>
              )}{' '}
              Anything you noted stays in your draft — only the view was
              time-limited.
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={acknowledgeExpiry}
                className="rounded-md bg-ink-800 px-2.5 py-1 text-2xs font-medium text-white hover:bg-ink-900"
              >
                Got it
              </button>
              <span className="text-2xs text-ink-500">
                {revoked
                  ? 'Speak with Dr. Osei if you still need it.'
                  : 'You can request access again from the chart.'}
              </span>
            </div>
          </div>
        </div>
        {/* A hairline in the access hue, so the notice reads as belonging to the
            same system as the lock and the countdown. */}
        <div className="h-0.5 bg-gate-500/40" />
      </div>
    </div>
  )
}

function placeholderFor(itemId: string): string | undefined {
  const lab = labs.find((l) => l.id === itemId)
  if (lab?.restricted) return lab.restricted.placeholderLabel
  const note = confidentialNotes.find((n) => n.id === itemId)
  return note?.restricted.placeholderLabel
}
