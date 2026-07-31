import { useState } from 'react'
import type { VisitNote } from '../data/types'
import { useSession } from '../state/session'
import { formatDateTime } from '../lib/format'
import Modal from './Modal'
import NoteStatusTrack from './NoteStatusTrack'

/**
 * Today's visit note — the collaboration seam.
 *
 * The same component serves both people, because the note is one object and
 * pretending otherwise is how the two roles drift out of sync. What changes by
 * role is only *what you can do to it*:
 *
 *   PA          writes it, submits it, revises it when it comes back
 *   Physician   reads it, co-signs it, or returns it with a comment
 *
 * Editability is derived from the note's own status rather than from the role
 * alone. A submitted note is frozen even for its author — that is what makes
 * "submitted" mean anything. When it is returned, it thaws.
 *
 * The returned comment is rendered above the fields rather than beside them.
 * A correction the PA has to hunt for is a correction that gets missed, and
 * the whole point of returning a note instead of silently fixing it is that
 * the PA learns something.
 */

const SECTIONS = [
  { key: 'subjective', label: 'Subjective', hint: 'What the patient reports' },
  { key: 'objective', label: 'Objective', hint: 'What you observed and measured' },
  { key: 'assessment', label: 'Assessment', hint: 'Your clinical impression' },
  { key: 'plan', label: 'Plan', hint: 'What happens next' },
] as const

export default function VisitNotePanel({ note }: { note?: VisitNote }) {
  const { role, startNote, updateNote, submitNote, cosignNote, returnNote } =
    useSession()

  const [returning, setReturning] = useState(false)
  const [returnText, setReturnText] = useState('')

  /*
    Before documentation exists.

    The lifecycle has a beginning, and skipping it means the note is always
    already in flight — which hides both the PA's starting action and the
    physician's "nothing has been written yet" state. An encounter is a real
    thing that exists before any note does.
  */
  if (!note) {
    return (
      <section
        aria-labelledby="note-heading"
        className="rounded-lg border border-dashed border-ink-300 bg-white"
      >
        <header className="border-b border-ink-100 px-3 py-2.5">
          <h2 id="note-heading" className="text-xs font-semibold text-ink-900">
            Today's visit note
          </h2>
          <p className="text-2xs text-ink-500">
            Not started · encounter opened 9:12 AM
          </p>
        </header>
        <div className="px-3 py-5 text-center">
          {role === 'pa' ? (
            <>
              <p className="text-xs text-ink-600">
                No documentation for today's visit yet.
              </p>
              <button
                type="button"
                onClick={startNote}
                className="mt-2.5 rounded-md bg-link-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-link-700"
              >
                Start visit note
              </button>
              <p className="mx-auto mt-2 max-w-sm text-2xs text-ink-500">
                Vitals from check-in and the active problem list are pulled
                forward automatically.
              </p>
            </>
          ) : (
            <p className="text-xs text-ink-500">
              Sam Whitfield, PA-C is seeing Jordan now. Nothing has been written
              yet — it will appear in your co-sign queue once submitted.
            </p>
          )}
        </div>
      </section>
    )
  }

  const isPa = role === 'pa'
  const withSam = ['draft', 'returned', 'revised'].includes(note.status)
  const editable = isPa && withSam
  const awaitingPhysician = note.status === 'submitted'
  const cameBack = note.status === 'returned' || note.status === 'revised'

  /*
    The physician does not read a draft until it is submitted.

    Not a privacy rule — Dr. Osei has full access to Jordan's chart regardless.
    It protects the handoff itself. If she can read the note the whole time,
    submitting stops being the moment work changes hands and becomes a flag
    flip on something she has already seen. It also avoids anchoring her on an
    assessment Sam revised before he was finished.

    She still sees that a note exists and whose desk it is on. Presence is
    workflow information; contents are not.
  */
  const contentHidden = !isPa && withSam

  return (
    <section
      aria-labelledby="note-heading"
      className={`rounded-lg border bg-white ${
        cameBack ? 'border-attn-500/40' : 'border-ink-200'
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-ink-100 px-3 py-2.5">
        <div>
          <h2 id="note-heading" className="text-xs font-semibold text-ink-900">
            Today's visit note
          </h2>
          <p className="text-2xs text-ink-500">
            {note.author} · last saved {formatDateTime(note.updatedAt)}
          </p>
        </div>
        <NoteStatusTrack status={note.status} />
      </header>

      {/* The physician's comment, when the note has been sent back. */}
      {cameBack && note.returnComment && (
        <div className="border-b border-attn-100 bg-attn-50 px-3 py-2.5">
          <p className="text-2xs font-semibold uppercase tracking-wide text-attn-700">
            Returned by Dr. Amara Osei
            {note.returnedAt && (
              <span className="ml-1.5 font-normal normal-case tracking-normal text-ink-500">
                {formatDateTime(note.returnedAt)}
              </span>
            )}
          </p>
          <p className="mt-1 text-xs leading-snug text-ink-800">
            {note.returnComment}
          </p>
        </div>
      )}

      {note.status === 'cosigned' && (
        <div className="flex items-center gap-2 border-b border-good-100 bg-good-50 px-3 py-2">
          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" className="text-good-700">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.4" />
            <path d="M4.2 7.2l2 2 3.6-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="text-xs text-good-700">
            <span className="font-semibold">Co-signed by {note.cosignedBy}</span>
            {note.cosignedAt && (
              <span className="text-ink-600"> · {formatDateTime(note.cosignedAt)}</span>
            )}
            <span className="text-ink-600"> · now part of the permanent record</span>
          </p>
        </div>
      )}

      {awaitingPhysician && isPa && (
        <div className="border-b border-link-100 bg-link-100/40 px-3 py-2">
          <p className="text-xs text-link-700">
            <span className="font-semibold">Submitted.</span>{' '}
            <span className="text-ink-700">
              Locked while Dr. Osei reviews it. You'll see her decision here.
            </span>
          </p>
        </div>
      )}

      {contentHidden ? (
        <div className="px-3 py-6 text-center">
          <p className="text-xs text-ink-600">
            {cameBack
              ? 'Sam is revising this note.'
              : 'Sam is writing this note.'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-2xs text-ink-500">
            You'll see it here once it's submitted for your co-signature.
          </p>
          <ul className="mx-auto mt-3 max-w-xs space-y-1.5" aria-hidden="true">
            {[
              'w-full', 'w-[92%]', 'w-[78%]',
              'w-[88%]', 'w-[60%]',
            ].map((w, i) => (
              <li key={i} className={`h-1.5 rounded-full bg-ink-100 ${w}`} />
            ))}
          </ul>
        </div>
      ) : (
      <div className="space-y-3 px-3 py-3">
        {SECTIONS.map((s) => (
          <div key={s.key}>
            <label
              htmlFor={`note-${s.key}`}
              className="flex items-baseline gap-1.5"
            >
              <span className="text-2xs font-semibold uppercase tracking-wide text-ink-600">
                {s.label}
              </span>
              {editable && (
                <span className="text-2xs font-normal text-ink-400">{s.hint}</span>
              )}
            </label>
            {editable ? (
              <textarea
                id={`note-${s.key}`}
                value={note[s.key]}
                onChange={(e) => updateNote(note.id, { [s.key]: e.target.value })}
                rows={s.key === 'subjective' ? 4 : 3}
                className="mt-1 w-full resize-y rounded-md border border-ink-200 px-2 py-1.5 text-xs leading-relaxed text-ink-800 focus:border-link-600"
              />
            ) : (
              <p
                id={`note-${s.key}`}
                className="mt-0.5 text-xs leading-relaxed text-ink-700"
              >
                {note[s.key]}
              </p>
            )}
          </div>
        ))}
      </div>
      )}

      {/* Actions — only ever the ones this person can actually take. */}
      <footer className="flex flex-wrap items-center gap-2 border-t border-ink-100 px-3 py-2.5">
        {isPa && editable && (
          <>
            <button
              type="button"
              onClick={() => submitNote(note.id)}
              className="rounded-md bg-link-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-link-700"
            >
              {cameBack ? 'Resubmit for co-signature' : 'Submit for co-signature'}
            </button>
            <span className="text-2xs text-ink-500">
              {cameBack
                ? 'Goes back to Dr. Osei with your revisions.'
                : 'Dr. Osei must co-sign before this enters the record.'}
            </span>
          </>
        )}

        {isPa && awaitingPhysician && (
          <span className="text-2xs text-ink-500">
            Nothing to do right now — the note is with Dr. Osei.
          </span>
        )}

        {!isPa && note.status === 'draft' && (
          <span className="text-2xs text-ink-500">
            Nothing needed from you yet.
          </span>
        )}

        {!isPa && awaitingPhysician && (
          <>
            <button
              type="button"
              onClick={() => cosignNote(note.id)}
              className="rounded-md bg-good-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-good-700"
            >
              Co-sign note
            </button>
            <button
              type="button"
              onClick={() => {
                setReturning(true)
                setReturnText('')
              }}
              className="rounded-md border border-ink-200 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-50"
            >
              Return with a comment…
            </button>
            <span className="ml-auto text-2xs text-ink-500">
              Co-signing makes this part of Jordan's permanent record.
            </span>
          </>
        )}

        {!isPa && cameBack && (
          <span className="text-2xs text-ink-500">
            Returned to Sam. It will come back here once revised.
          </span>
        )}
      </footer>

      <Modal
        open={returning}
        onClose={() => setReturning(false)}
        title="Return this note to Sam"
        description="Say what needs to change. Sam sees this above the note when they reopen it."
        footer={
          <>
            <button
              type="button"
              onClick={() => setReturning(false)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={returnText.trim() === ''}
              onClick={() => {
                returnNote(note.id, returnText.trim())
                setReturning(false)
              }}
              className="rounded-md bg-attn-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-attn-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Return note
            </button>
          </>
        }
      >
        <label className="block">
          <span className="text-xs font-medium text-ink-800">
            What needs to change?{' '}
            <span className="font-normal text-ink-500">(required)</span>
          </span>
          <textarea
            value={returnText}
            onChange={(e) => setReturnText(e.target.value)}
            rows={4}
            placeholder="e.g. Please add the ibuprofen discussion to the plan — with eGFR at 68 that needs to be documented as stopped, not just recommended."
            className="mt-1 w-full rounded-md border border-ink-200 px-2 py-1.5 text-xs placeholder:text-ink-400"
          />
        </label>
      </Modal>
    </section>
  )
}
