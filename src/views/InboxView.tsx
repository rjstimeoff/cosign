import { patient } from '../data/patient'
import { formatDateTime } from '../lib/format'
import AccessCountdown from '../components/AccessCountdown'
import AccessRequestQueue from '../components/AccessRequestQueue'
import CosignQueue from '../components/CosignQueue'
import NoteStatusTrack from '../components/NoteStatusTrack'
import { CURRENT_NOTE_ID, labelForItem, useSession } from '../state/session'

/**
 * Inbox — everything blocked on you, across the practice.
 *
 * This used to be two panels stacked on top of one patient's chart, which made
 * a claim the design could not keep: that "what is waiting on me" is a property
 * of whichever chart you happen to have open. It is not. It is a property of
 * *you*, and it needs an address.
 *
 * Both roles get an inbox, and they are not mirror images. The physician's is a
 * work queue: notes to co-sign, access to decide. The PA's is a status board —
 * things they have sent that are somewhere else now. Giving the PA a fake
 * approval queue to fill the space would misrepresent how the trust actually
 * flows.
 */

export default function InboxView({ onOpenChart }: { onOpenChart: () => void }) {
  const { role, notes, requests, now } = useSession()
  const note = notes.find((n) => n.id === CURRENT_NOTE_ID)

  const waiting =
    role === 'physician'
      ? notes.filter((n) => n.status === 'submitted').length +
        requests.filter((r) => r.status === 'pending').length
      : 0

  return (
    <div className="flex-1 overflow-y-auto bg-white">
      <div className="mx-auto max-w-[860px] px-8 py-7">
        <header className="mb-5">
          <h1 className="font-serif text-4xl font-normal leading-none text-ink-950">
            Inbox
          </h1>
          <p className="mt-2 text-xs text-ink-500">
            {role === 'physician'
              ? waiting > 0
                ? `${waiting} ${waiting === 1 ? 'item needs' : 'items need'} a decision from you.`
                : 'Nothing needs a decision from you right now.'
              : 'What you have sent, and where it currently sits.'}
          </p>
        </header>

        {role === 'physician' ? (
          <div className="space-y-3">
            <CosignQueue onOpen={onOpenChart} />
            <AccessRequestQueue />
            {waiting === 0 && (
              <p className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-xs text-ink-500">
                Your queue is empty. Notes submitted for co-signature and access
                requests from the care team arrive here.
              </p>
            )}
          </div>
        ) : (
          <PaOutbox onOpenChart={onOpenChart} note={note} requests={requests} now={now} />
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------- */

function PaOutbox({
  onOpenChart,
  note,
  requests,
  now,
}: {
  onOpenChart: () => void
  note: ReturnType<typeof useSession>['notes'][number] | undefined
  requests: ReturnType<typeof useSession>['requests']
  now: number
}) {
  const mine = requests.filter((r) => r.requestedBy.startsWith('Sam'))
  const nothing = !note && mine.length === 0

  if (nothing) {
    return (
      <p className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-xs text-ink-500">
        Nothing sent yet. Notes you submit for co-signature and access you
        request will show their status here.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {note && (
        <section>
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Documentation
          </h2>
          <button
            type="button"
            onClick={onOpenChart}
            className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-ink-200 bg-white p-3 text-left transition-colors hover:bg-ink-50"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-950">
                {patient.name} — today's visit note
              </p>
              <p className="text-2xs text-ink-500">
                last saved {formatDateTime(note.updatedAt)}
              </p>
            </div>
            <span className="ml-auto shrink-0">
              <NoteStatusTrack status={note.status} compact />
            </span>
          </button>
        </section>
      )}

      {mine.length > 0 && (
        <section>
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Access requests
          </h2>
          <ul className="space-y-2">
            {mine.map((r) => {
              const isLive = r.status === 'granted' && (r.expiresAt ?? 0) > now
              return (
                <li
                  key={r.id}
                  className="rounded-lg border border-ink-200 bg-white p-3"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {/* Naming the item is safe here only because the request
                        itself is Sam's, and Sam already knows what they asked
                        for. This is not a disclosure — it is a receipt. */}
                    <span className="text-xs font-semibold text-ink-900">
                      {isLive || r.status === 'granted'
                        ? labelForItem(r.itemId)
                        : 'Result pending physician review'}
                    </span>
                    <span className="text-2xs text-ink-500">
                      sent {formatDateTime(r.requestedAt)}
                    </span>
                    <span className="ml-auto shrink-0">
                      {isLive ? (
                        <AccessCountdown expiresAt={r.expiresAt!} now={now} size="sm" />
                      ) : (
                        <span
                          className={`rounded px-1.5 py-0.5 text-2xs font-medium ${
                            r.status === 'pending'
                              ? 'bg-gate-100 text-gate-700'
                              : r.status === 'denied'
                                ? 'bg-ink-100 text-ink-600'
                                : 'bg-ink-100 text-ink-500'
                          }`}
                        >
                          {r.status === 'pending'
                            ? 'With Dr. Osei'
                            : r.status === 'denied'
                              ? 'Declined'
                              : 'Ended'}
                        </span>
                      )}
                    </span>
                  </div>
                  {r.decisionNote && (
                    <p className="mt-1.5 border-l-2 border-ink-200 pl-2 text-xs italic leading-snug text-ink-600">
                      “{r.decisionNote}”
                      <span className="ml-1 not-italic text-ink-400">
                        — {r.decidedBy}
                      </span>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
