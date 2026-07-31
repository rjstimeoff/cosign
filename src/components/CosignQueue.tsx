import { patient, visits } from '../data/patient'
import { useSession } from '../state/session'
import { formatDateTime } from '../lib/format'
import NoteStatusTrack from './NoteStatusTrack'

/**
 * The physician-only co-signature queue.
 *
 * In a real product this spans every patient; here there is one chart, so it
 * shows what is waiting on Dr. Osei for Jordan. It exists as its own panel
 * rather than only as a button on the note because the brief lists the queue
 * as a distinct physician capability — the physician's mental model is "what
 * is waiting on me", not "let me go find Sam's note".
 *
 * It sits beside the access-request queue under one idea: everything blocked on
 * *you* is in the same place — which is now the Inbox, an address of its own,
 * rather than a panel riding on top of whichever chart is open.
 *
 * `onOpen` is how the queue hands off to the note. It used to be an anchor to
 * `#note-heading`, which worked only while the note happened to be further down
 * the same scrolling page. In a two-pane shell that anchor is a promise the
 * layout no longer keeps.
 */
export default function CosignQueue({ onOpen }: { onOpen?: () => void }) {
  const { role, notes } = useSession()

  if (role !== 'physician') return null

  const waiting = notes.filter((n) => n.status === 'submitted')
  if (waiting.length === 0) return null

  return (
    <section
      aria-labelledby="cosign-heading"
      className="rounded-lg border border-link-600/30 bg-link-100/30 p-3"
    >
      <h2
        id="cosign-heading"
        className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-link-700"
      >
        Waiting for your co-signature
        <span className="rounded-full bg-link-600 px-1.5 text-[10px] text-white tnum">
          {waiting.length}
        </span>
      </h2>

      <ul className="space-y-2">
        {waiting.map((n) => {
          const visit = visits.find((v) => v.id === n.visitId)
          return (
            <li
              key={n.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-link-100 bg-white p-2.5"
            >
              {/* The patient's name leads. In a queue that spans a practice,
                  "Diabetes & hypertension follow-up" identifies nobody — and
                  co-signing the wrong patient's note is the exact error a
                  queue like this is supposed to make impossible. */}
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink-950">
                  {patient.name}
                  <span className="ml-1.5 text-2xs font-normal text-ink-500 tnum">
                    {patient.age} · {patient.mrn}
                  </span>
                </p>
                <p className="text-2xs text-ink-600">
                  {visit?.type ?? 'Visit note'}
                </p>
                <p className="text-2xs text-ink-500">
                  {n.author} · submitted{' '}
                  {n.submittedAt ? formatDateTime(n.submittedAt) : '—'}
                </p>
              </div>
              <span className="ml-auto">
                <NoteStatusTrack status={n.status} compact />
              </span>
              <button
                type="button"
                onClick={onOpen}
                className="rounded-md border border-link-600/40 bg-white px-2.5 py-1 text-2xs font-medium text-link-700 hover:bg-link-100/50"
              >
                Open the note →
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
