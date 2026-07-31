import { useState } from 'react'
import type { Restricted } from '../data/types'
import { REASON_CODES, useSession } from '../state/session'
import { formatDateTime } from '../lib/format'
import AccessCountdown from './AccessCountdown'
import Modal from './Modal'

/**
 * The gate.
 *
 * One component renders every access state so the states are guaranteed to be
 * mutually exclusive and to share a visual language:
 *
 *   locked      the PA knows something is here, and its category, and nothing else
 *   pending     a request is with the physician
 *   granted     content is visible, with why and until-when attached to it
 *   expired     access ended, and the interface says so rather than reverting
 *   denied      the physician answered no, with a reason
 *
 * The chosen trust model (see DECISIONS.md, D5/D8) is visible in two details:
 *
 * - The placeholder names a *category*, never the item. "1 result pending
 *   physician review", not "Hepatitis C antibody". For this patient the test
 *   name would disclose the diagnosis the gate exists to protect.
 * - `requestable: false` renders no button at all. The confidential note is
 *   restricted at the patient's explicit request; offering a request button
 *   would invite the PA to apply pressure the patient never consented to.
 *   Refusing to render the affordance is the honest answer.
 */

interface Props {
  itemId: string
  restricted: Restricted
  /** The real content — rendered only when access is `visible` or `granted`. */
  children: React.ReactNode
}

export default function RestrictedItem({ itemId, restricted, children }: Props) {
  const {
    role,
    now,
    accessFor,
    activeGrantFor,
    pendingRequestFor,
    lastRequestFor,
    requestAccess,
  } = useSession()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [reasonCode, setReasonCode] = useState(REASON_CODES[0].id)
  const [reasonNote, setReasonNote] = useState('')

  const state = accessFor(itemId)
  const grant = activeGrantFor(itemId)
  const pending = pendingRequestFor(itemId)
  const last = lastRequestFor(itemId)

  // Physician: no gate, but the item is still marked so the physician can see
  // what the PA cannot. Restriction that is invisible to its owner is hard to
  // reason about — Dr. Osei should know this note is hidden from her PA.
  if (role === 'physician') {
    /*
      The header states the *current* visibility, not the item's default
      classification. While a grant is live the item IS visible to the PA, and
      saying "not visible to PA" beside a running countdown makes the physician
      distrust one of the two — which is fatal for a control whose whole job is
      telling her what her PA can see right now.
    */
    const label = grant
      ? `Visible to ${grant.requestedBy} right now`
      : restricted.kind === 'confidential'
        ? 'Confidential — not visible to PA'
        : 'Pending release — not visible to PA'

    return (
      <div
        className={`rounded-lg border ${
          grant
            ? 'border-gate-500/50 bg-white'
            : 'border-gate-500/25 bg-gate-50/50'
        }`}
      >
        <div
          className={`flex items-center gap-2 border-b px-3 py-1.5 ${
            grant ? 'border-gate-100 bg-gate-50' : 'border-gate-100'
          }`}
        >
          {grant ? <UnlockIcon /> : <LockIcon />}
          <span className="text-2xs font-semibold uppercase tracking-wide text-gate-700">
            {label}
          </span>
          {grant && (
            <span className="ml-auto">
              <AccessCountdown expiresAt={grant.expiresAt!} now={now} size="sm" />
            </span>
          )}
        </div>
        <div className="p-3">{children}</div>
      </div>
    )
  }

  // ---- PA, access currently granted ------------------------------------
  if (state === 'granted' && grant) {
    const reason =
      REASON_CODES.find((c) => c.id === grant.reasonCode)?.label ?? grant.reasonCode
    return (
      <div className="overflow-hidden rounded-lg border-2 border-gate-500/40 bg-white">
        {/* The three things the brief demands, in one band, in this order:
            you can see it · why · until when */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 bg-gate-50 px-3 py-2">
          <UnlockIcon />
          <span className="text-xs font-semibold text-gate-700">
            Temporary access
          </span>
          <span className="text-2xs text-ink-600">
            Granted by {grant.decidedBy} · {reason}
          </span>
          <span className="ml-auto">
            <AccessCountdown expiresAt={grant.expiresAt!} now={now} />
          </span>
        </div>
        <p className="border-b border-gate-100 bg-gate-50/60 px-3 pb-2 text-2xs text-ink-600">
          This will disappear from your view when the timer ends. You will be told
          when it does.
        </p>
        <div className="p-3">{children}</div>
      </div>
    )
  }

  // ---- PA, everything else ---------------------------------------------
  return (
    <>
      <div
        className={`rounded-lg border border-dashed p-3 ${
          state === 'expired'
            ? 'border-ink-300 bg-ink-50'
            : 'border-gate-500/40 bg-gate-50/40'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5">
            <LockIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink-800">
              {restricted.placeholderLabel}
            </p>

            {state === 'locked' && (
              <p className="mt-0.5 text-2xs text-ink-600">
                {restricted.kind === 'pending-release'
                  ? 'Held for physician review before it is released to the chart. You will see it here once released.'
                  : 'Restricted by Dr. Amara Osei at the patient’s request.'}
              </p>
            )}

            {state === 'expired' && last && (
              <p className="mt-0.5 text-2xs text-ink-600">
                Your temporary access ended{' '}
                {last.expiresAt ? formatDateTime(new Date(last.expiresAt).toISOString()) : ''}
                . This item is restricted again.
              </p>
            )}

            {pending && (
              <p className="mt-0.5 flex items-center gap-1.5 text-2xs text-attn-700">
                <span className="size-1.5 rounded-full bg-attn-500 motion-safe:animate-pulse" />
                Request sent to Dr. Osei · awaiting a decision
              </p>
            )}

            {last?.status === 'denied' && !pending && (
              <p className="mt-1 rounded border border-ink-200 bg-white px-2 py-1 text-2xs text-ink-700">
                <span className="font-medium">Dr. Osei declined:</span>{' '}
                {last.decisionNote}
              </p>
            )}

            {/* The affordance itself is the argument. No button on the
                confidential note — see the component docblock. */}
            {restricted.requestable && !pending && (
              <button
                type="button"
                onClick={() => setDialogOpen(true)}
                className="mt-2 rounded-md border border-gate-500/40 bg-white px-2.5 py-1 text-2xs font-medium text-gate-700 transition-colors hover:bg-gate-50"
              >
                {state === 'expired' ? 'Request access again' : 'Request access…'}
              </button>
            )}

            {!restricted.requestable && (
              <p className="mt-1.5 text-2xs italic text-ink-500">
                This note cannot be requested. Speak with Dr. Osei directly if it
                affects care.
              </p>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        tone="gate"
        title="Request temporary access"
        description="Dr. Osei will see your reason and decide how long to grant. Every request and decision is recorded in this chart’s audit log."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-ink-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reasonCode === 'unspecified' && reasonNote.trim() === ''}
              onClick={() => {
                requestAccess(itemId, reasonCode, reasonNote.trim())
                setDialogOpen(false)
                setReasonNote('')
              }}
              className="rounded-md bg-gate-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-gate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Send request
            </button>
          </>
        }
      >
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-ink-800">
            Why do you need this for Jordan’s care?
          </legend>
          <div className="space-y-1">
            {REASON_CODES.map((c) => (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink-50"
              >
                <input
                  type="radio"
                  name="reason"
                  value={c.id}
                  checked={reasonCode === c.id}
                  onChange={() => setReasonCode(c.id)}
                  className="accent-gate-600"
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="mt-3 block">
          <span className="text-xs font-medium text-ink-800">
            Add context{' '}
            <span className="font-normal text-ink-500">
              {reasonCode === 'unspecified' ? '(required)' : '(optional)'}
            </span>
          </span>
          <textarea
            value={reasonNote}
            onChange={(e) => setReasonNote(e.target.value)}
            rows={3}
            placeholder="e.g. Rising ALT with a new hepatic finding on ultrasound — need to know whether serology changes today's plan."
            className="mt-1 w-full rounded-md border border-ink-200 px-2 py-1.5 text-xs placeholder:text-ink-400"
          />
        </label>
      </Modal>
    </>
  )
}

function LockIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" className="shrink-0 text-gate-600">
      <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.75 6V4.25a2.25 2.25 0 014.5 0V6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

function UnlockIcon() {
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" className="shrink-0 text-gate-600">
      <rect x="2.5" y="6" width="9" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.75 6V4.25a2.25 2.25 0 014.35-.65" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
