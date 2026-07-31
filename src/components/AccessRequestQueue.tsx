import { useState } from 'react'
import { patient } from '../data/patient'
import {
  GRANT_DURATION_OPTIONS,
  REASON_CODES,
  labelForItem,
  useSession,
} from '../state/session'
import { formatDateTime } from '../lib/format'
import AccessCountdown from './AccessCountdown'
import Modal from './Modal'

/**
 * The physician's side of the escalation.
 *
 * The brief requires the grant to be legible from both sides — the person who
 * granted access should be able to see it running, not just the person using
 * it. So this panel holds two lists, and the second one matters more than it
 * looks: an active grant with a live countdown and an explicit "End now"
 * control. Access you cannot watch or stop is not really access you granted.
 *
 * Duration is a choice rather than a fixed window because the right length is
 * a clinical judgement — "long enough to check one lab" and "the rest of the
 * clinic day" are different decisions and the physician is the one who knows
 * which this is. The default is the shortest option; the burden should sit on
 * granting *more* time, not less.
 */
export default function AccessRequestQueue() {
  const { role, now, requests, grantAccess, denyAccess, revokeAccess } = useSession()

  const [denyingId, setDenyingId] = useState<string | null>(null)
  const [denyNote, setDenyNote] = useState('')
  const [durations, setDurations] = useState<Record<string, number>>({})

  if (role !== 'physician') return null

  const pending = requests.filter((r) => r.status === 'pending')
  const active = requests.filter(
    (r) => r.status === 'granted' && (r.expiresAt ?? 0) > now,
  )

  if (pending.length === 0 && active.length === 0) return null

  return (
    <>
      <section
        aria-labelledby="access-queue-heading"
        className="rounded-lg border border-gate-500/30 bg-gate-50 p-3"
      >
        <h2
          id="access-queue-heading"
          className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gate-700"
        >
          Access requests
          {pending.length > 0 && (
            <span className="rounded-full bg-gate-600 px-1.5 text-[10px] text-white tnum">
              {pending.length}
            </span>
          )}
        </h2>

        <ul className="space-y-2">
          {pending.map((r) => {
            const reason =
              REASON_CODES.find((c) => c.id === r.reasonCode)?.label ?? r.reasonCode
            const minutes = durations[r.id] ?? GRANT_DURATION_OPTIONS[0].minutes
            return (
              <li
                key={r.id}
                className="rounded-md border border-gate-100 bg-white p-2.5"
              >
                {/* Patient first, then the item. Whose record this is
                    outranks which result it is — the decision being made is
                    "should Sam see this about Jordan", and a queue spanning a
                    practice must not make the reader infer the subject. */}
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm font-semibold text-ink-950">
                    {patient.name}
                  </span>
                  <span className="text-2xs text-ink-500 tnum">{patient.mrn}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xs font-semibold text-ink-800">
                    {labelForItem(r.itemId)}
                  </span>
                  <span className="text-2xs text-ink-500">
                    requested by {r.requestedBy} · {formatDateTime(r.requestedAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-ink-700">{reason}</p>
                {r.reasonNote && (
                  <p className="mt-1 border-l-2 border-ink-200 pl-2 text-xs italic leading-snug text-ink-600">
                    “{r.reasonNote}”
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-2xs text-ink-600">
                    Grant for
                    <select
                      value={minutes}
                      onChange={(e) =>
                        setDurations((d) => ({ ...d, [r.id]: Number(e.target.value) }))
                      }
                      className="rounded border border-ink-200 bg-white px-1.5 py-1 text-2xs font-medium text-ink-800"
                    >
                      {GRANT_DURATION_OPTIONS.map((o) => (
                        <option key={o.minutes} value={o.minutes}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => grantAccess(r.id, minutes)}
                    className="rounded-md bg-gate-600 px-2.5 py-1 text-2xs font-medium text-white hover:bg-gate-700"
                  >
                    Grant access
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDenyingId(r.id)
                      setDenyNote('')
                    }}
                    className="rounded-md border border-ink-200 px-2.5 py-1 text-2xs font-medium text-ink-600 hover:bg-ink-50"
                  >
                    Decline…
                  </button>
                  <span className="ml-auto text-2xs text-ink-400">
                    Sam sees the decision immediately
                  </span>
                </div>
              </li>
            )
          })}

          {active.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-gate-100 bg-white p-2.5"
            >
              <span className="text-xs font-semibold text-ink-900">
                {patient.name} — {labelForItem(r.itemId)}
              </span>
              <span className="text-2xs text-ink-600">
                visible to {r.requestedBy} · granted for {r.grantedDurationMinutes} min
              </span>
              <span className="ml-auto flex items-center gap-2">
                <AccessCountdown expiresAt={r.expiresAt!} now={now} size="sm" />
                <button
                  type="button"
                  onClick={() => revokeAccess(r.id)}
                  className="rounded border border-ink-200 px-2 py-0.5 text-2xs font-medium text-ink-600 hover:bg-ink-50"
                >
                  End now
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Modal
        open={denyingId !== null}
        onClose={() => setDenyingId(null)}
        title="Decline this request"
        description="Sam will see your reason. Declining is recorded in the audit log alongside the request."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDenyingId(null)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={denyNote.trim() === ''}
              onClick={() => {
                denyAccess(denyingId!, denyNote.trim())
                setDenyingId(null)
              }}
              className="rounded-md bg-ink-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-ink-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Decline request
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-ink-800">
            What should Sam know? <span className="font-normal text-ink-500">(required)</span>
          </span>
          <textarea
            value={denyNote}
            onChange={(e) => setDenyNote(e.target.value)}
            rows={3}
            placeholder="e.g. Confirmatory testing is still pending — I'll release it to the chart once it returns. Nothing here changes today's plan."
            className="mt-1 w-full rounded-md border border-ink-200 px-2 py-1.5 text-xs placeholder:text-ink-400"
          />
        </label>
        <p className="mt-2 text-2xs text-ink-500">
          A decline without a reason reads as a refusal to collaborate. The field
          is required for that reason, not a technical one.
        </p>
      </Modal>
    </>
  )
}
