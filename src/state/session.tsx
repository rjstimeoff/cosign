import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  confidentialNotes,
  draftTemplate,
  initialNotes,
  labs,
  seedAuditEvents,
} from '../data/patient'

/** Today's visit note, once it exists. */
export const CURRENT_NOTE_ID = 'note-current'
import type {
  AccessRequest,
  AccessState,
  AuditAction,
  AuditEvent,
  NoteStatus,
  Pin,
  Role,
  VisitNote,
} from '../data/types'

/**
 * Session state for the demo.
 *
 * Everything that changes while someone is using the prototype lives here:
 * who you are, which notes are in which lifecycle state, which access requests
 * exist, and the audit trail that records all of it.
 *
 * Two deliberate choices:
 *
 * 1. **The clock ticks only when something is counting down.** A permanently
 *    running interval would re-render the whole chart once a second for no
 *    reason. It also matters conceptually: the countdown is a *state the system
 *    is in*, not ambient furniture.
 *
 * 2. **Expiry is an event, not just a computed boolean.** When a grant lapses
 *    the provider records an audit entry and raises `justExpired`, so the UI
 *    can show the PA the moment it happened. The brief is explicit that access
 *    must not vanish in silence, and silence is exactly what you get if expiry
 *    is only ever derived at render time.
 */

const ACTOR: Record<Role, string> = {
  physician: 'Dr. Amara Osei',
  pa: 'Sam Whitfield, PA-C',
}

/** Short by design so the expiry is demonstrable inside an interview. */
export const GRANT_DURATION_OPTIONS = [
  { label: '2 minutes', minutes: 2 },
  { label: '15 minutes', minutes: 15 },
  { label: '1 hour', minutes: 60 },
  { label: 'Until end of today', minutes: 480 },
]

/** Modelled on Epic's Break-the-Glass reason codes. */
export const REASON_CODES = [
  { id: 'direct-care', label: 'Direct patient care' },
  { id: 'care-coordination', label: 'Care coordination with the care team' },
  { id: 'medication-safety', label: 'Medication safety review' },
  { id: 'documentation', label: 'Completing visit documentation' },
  { id: 'unspecified', label: 'Other (explain below)' },
]

interface SessionValue {
  role: Role
  actor: string
  setRole: (r: Role) => void

  now: number

  notes: VisitNote[]
  requests: AccessRequest[]
  audit: AuditEvent[]
  pins: Pin[]

  /**
   * The access that lapsed most recently, for the expiry moment.
   *
   * The reason is carried alongside the item because the two endings are not
   * the same event. A timer running out is impersonal and expected; a
   * physician ending access early is a decision someone made about you. Saying
   * "your time ran out" when a person intervened is a small lie, and the whole
   * design rests on the interface being honest about access.
   */
  justExpired: { itemId: string; reason: 'timeout' | 'revoked' } | null
  acknowledgeExpiry: () => void

  /** Raised once when a live grant enters its final minute; shown to both sides. */
  expiryWarning: { itemId: string } | null
  acknowledgeExpiryWarning: () => void

  accessFor: (itemId: string) => AccessState
  activeGrantFor: (itemId: string) => AccessRequest | undefined
  pendingRequestFor: (itemId: string) => AccessRequest | undefined
  lastRequestFor: (itemId: string) => AccessRequest | undefined

  requestAccess: (itemId: string, reasonCode: string, reasonNote: string) => void
  grantAccess: (requestId: string, minutes: number, note?: string) => void
  denyAccess: (requestId: string, note: string) => void
  revokeAccess: (requestId: string) => void

  /** One-way: lift the gate on a result for good, for everyone. Not a grant. */
  releaseResult: (itemId: string) => void
  isReleased: (itemId: string) => boolean
  releaseInfoFor: (itemId: string) => { itemId: string; at: number; by: string } | undefined

  isPinned: (itemId: string) => boolean
  pinFor: (itemId: string) => Pin | undefined
  pinItem: (itemId: string, label: string) => void
  unpinItem: (itemId: string, label: string) => void
  annotatePin: (itemId: string, reason: string) => void

  /** Creates today's note. Returns the new note's id. */
  startNote: () => void
  updateNote: (noteId: string, patch: Partial<VisitNote>) => void
  submitNote: (noteId: string) => void
  cosignNote: (noteId: string) => void
  returnNote: (noteId: string, comment: string) => void

  /**
   * Note ids whose co-signature the PA has now seen. A fresh co-sign is *news*
   * (unlike a returned note, which is standing work that clears when resubmitted)
   * so it notifies once and clears on view. Lifted here, not held in a component,
   * so the dock and the Inbox agree on one count and can't drift.
   */
  seenCosigns: string[]
  acknowledgeCosign: (noteId: string) => void

  /**
   * Access decisions (granted / denied) the PA has seen — the request-side mirror
   * of `seenCosigns`. A decision is the answer to a request the PA made, so it
   * lands on their status board and clears once viewed; a live grant also drops
   * on its own when it expires.
   */
  seenRequests: string[]
  acknowledgeRequest: (requestId: string) => void

  logView: (target: string, sensitive?: boolean) => void
}

const SessionContext = createContext<SessionValue | null>(null)

let seq = 0
const nextId = (prefix: string) => `${prefix}-${++seq}`

export function SessionProvider({
  children,
  seedRole,
  seedRequests,
}: {
  children: React.ReactNode
  /** Design-reference only: prime the session to a fixed state so each face of
   *  a flow can be shown in isolation. The product mounts this with neither. */
  seedRole?: Role
  seedRequests?: AccessRequest[]
}) {
  const [role, setRoleState] = useState<Role>(seedRole ?? 'pa')
  const [notes, setNotes] = useState<VisitNote[]>(initialNotes)
  const [requests, setRequests] = useState<AccessRequest[]>(seedRequests ?? [])
  const [audit, setAudit] = useState<AuditEvent[]>(seedAuditEvents)
  const [pins, setPins] = useState<Pin[]>([])
  const [seenCosigns, setSeenCosigns] = useState<string[]>([])
  const [seenRequests, setSeenRequests] = useState<string[]>([])
  // Results the physician has released to the chart. Release is a one-way act,
  // distinct from a temporary grant: the item stops being restricted for good,
  // for everyone. We keep who/when so the released row can attribute it.
  const [released, setReleased] = useState<
    { itemId: string; at: number; by: string }[]
  >([])
  const [now, setNow] = useState(() => Date.now())
  const [justExpired, setJustExpired] = useState<
    { itemId: string; reason: 'timeout' | 'revoked' } | null
  >(null)
  // A one-shot heads-up when a live grant crosses into its final minute — shown
  // to both sides. Raised once per grant (tracked by request id) so the ticking
  // clock can't re-fire it every second.
  const [expiryWarning, setExpiryWarning] = useState<{ itemId: string } | null>(null)
  const warnedRef = useRef<Set<string>>(new Set())

  const actor = ACTOR[role]

  const log = useCallback(
    (action: AuditAction, target: string, detail?: string, sensitive?: boolean) => {
      setAudit((prev) => [
        ...prev,
        {
          id: nextId('aud'),
          timestamp: Date.now(),
          actor: ACTOR[roleRef.current],
          actorRole: roleRef.current,
          action,
          target,
          detail,
          sensitive,
        },
      ])
    },
    [],
  )

  // Kept in a ref so `log` stays referentially stable while still recording
  // the role that was active at the moment of the action.
  const roleRef = useRef(role)
  roleRef.current = role

  const hasLiveGrant = requests.some(
    (r) => r.status === 'granted' && (r.expiresAt ?? 0) > now,
  )

  // Tick only while a grant is live. See note 1 above.
  useEffect(() => {
    if (!hasLiveGrant) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [hasLiveGrant])

  // Final-minute heads-up. Fires once as a live grant crosses 60s remaining;
  // the request id guards against the per-second tick re-raising it.
  useEffect(() => {
    for (const r of requests) {
      if (r.status !== 'granted' || !r.expiresAt) continue
      const remaining = r.expiresAt - now
      if (remaining > 0 && remaining <= 60_000 && !warnedRef.current.has(r.id)) {
        warnedRef.current.add(r.id)
        setExpiryWarning({ itemId: r.itemId })
      }
    }
  }, [now, requests])

  // Expiry as an event. See note 2 above.
  useEffect(() => {
    const lapsed = requests.filter(
      (r) => r.status === 'granted' && (r.expiresAt ?? 0) <= now,
    )
    if (lapsed.length === 0) return

    setRequests((prev) =>
      prev.map((r) =>
        lapsed.some((l) => l.id === r.id) ? { ...r, status: 'expired' as const } : r,
      ),
    )
    for (const r of lapsed) {
      setAudit((prev) => [
        ...prev,
        {
          id: nextId('aud'),
          timestamp: Date.now(),
          actor: 'System',
          actorRole: 'physician',
          action: 'access-expired',
          target: labelForItem(r.itemId),
          detail: `Time-limited access for ${r.requestedBy} ended after ${r.grantedDurationMinutes} min`,
          sensitive: true,
        },
      ])
    }
    setJustExpired({ itemId: lapsed[0].itemId, reason: 'timeout' })
  }, [now, requests])

  // The role switch is a demo mechanism, not a clinical event — a real
  // deployment authenticates a user, it doesn't toggle who you are. It is not
  // logged: an audit trail that recorded it would be recording the prototype's
  // own scaffolding, which no reader of the log wants (see D18).
  const setRole = useCallback((r: Role) => setRoleState(r), [])

  const activeGrantFor = useCallback(
    (itemId: string) =>
      requests.find(
        (r) =>
          r.itemId === itemId &&
          r.status === 'granted' &&
          (r.expiresAt ?? 0) > now,
      ),
    [requests, now],
  )

  const pendingRequestFor = useCallback(
    (itemId: string) =>
      requests.find((r) => r.itemId === itemId && r.status === 'pending'),
    [requests],
  )

  const lastRequestFor = useCallback(
    (itemId: string) =>
      [...requests].reverse().find((r) => r.itemId === itemId),
    [requests],
  )

  /**
   * The single source of truth for "can this person see this thing".
   *
   * Physicians are never gated. For the PA, an expired grant is deliberately
   * *not* the same state as never having had one — the difference is what
   * lets the interface say "this ended" rather than pretending it was always
   * shut.
   */
  const isReleased = useCallback(
    (itemId: string) => released.some((r) => r.itemId === itemId),
    [released],
  )
  const releaseInfoFor = useCallback(
    (itemId: string) => released.find((r) => r.itemId === itemId),
    [released],
  )

  const accessFor = useCallback(
    (itemId: string): AccessState => {
      // A released result is no longer gated for anyone — it is simply in the
      // chart. This is checked before role so both faces resolve to `visible`.
      if (isReleased(itemId)) return 'visible'
      if (role === 'physician') return 'visible'

      const restricted = isRestricted(itemId)
      if (!restricted) return 'visible'

      if (activeGrantFor(itemId)) return 'granted'

      const last = [...requests]
        .reverse()
        .find((r) => r.itemId === itemId && r.status === 'expired')
      if (last) return 'expired'

      return 'locked'
    },
    [role, requests, activeGrantFor, isReleased],
  )

  const requestAccess = useCallback(
    (itemId: string, reasonCode: string, reasonNote: string) => {
      const req: AccessRequest = {
        id: nextId('req'),
        itemId,
        requestedBy: ACTOR.pa,
        requestedAt: new Date().toISOString(),
        reasonCode,
        reasonNote,
        status: 'pending',
      }
      setRequests((prev) => [...prev, req])
      log(
        'requested-access',
        labelForItem(itemId),
        `Reason: ${REASON_CODES.find((c) => c.id === reasonCode)?.label ?? reasonCode}${
          reasonNote ? ` — "${reasonNote}"` : ''
        }`,
        true,
      )
    },
    [log],
  )

  /*
    Read the request from state rather than capturing it inside a setState
    updater. React runs updaters lazily during render, so a variable assigned
    inside one is still empty on the next line — which silently blanked the
    audit labels and stopped the expiry notice from ever firing.
  */
  const grantAccess = useCallback(
    (requestId: string, minutes: number, note?: string) => {
      const expiresAt = Date.now() + minutes * 60_000
      const itemId = requests.find((r) => r.id === requestId)?.itemId ?? ''
      setRequests((prev) =>
        prev.map((r) => {
          if (r.id !== requestId) return r
          return {
            ...r,
            status: 'granted' as const,
            decidedAt: new Date().toISOString(),
            decidedBy: ACTOR.physician,
            decisionNote: note,
            expiresAt,
            grantedDurationMinutes: minutes,
          }
        }),
      )
      setJustExpired(null)
      setNow(Date.now())
      log(
        'granted-access',
        labelForItem(itemId),
        `Time-limited access granted to ${ACTOR.pa} for ${minutes} min`,
        true,
      )
    },
    [log, requests],
  )

  const denyAccess = useCallback(
    (requestId: string, note: string) => {
      const itemId = requests.find((r) => r.id === requestId)?.itemId ?? ''
      setRequests((prev) =>
        prev.map((r) => {
          if (r.id !== requestId) return r
          return {
            ...r,
            status: 'denied' as const,
            decidedAt: new Date().toISOString(),
            decidedBy: ACTOR.physician,
            decisionNote: note,
          }
        }),
      )
      log('denied-access', labelForItem(itemId), note, true)
    },
    [log, requests],
  )

  const revokeAccess = useCallback(
    (requestId: string) => {
      const itemId = requests.find((r) => r.id === requestId)?.itemId ?? ''
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: 'expired' as const, expiresAt: Date.now() }
            : r,
        ),
      )
      log('access-expired', labelForItem(itemId), 'Ended early by Dr. Osei', true)
      setNow(Date.now())
      /*
        Revocation writes `expired` straight to the request, so the natural
        expiry effect — which only watches grants still marked `granted` —
        never sees it. Without this line the item would vanish from the PA's
        view with no explanation, which is precisely the silent disappearance
        the design is meant to prevent. Ending access early is *more* abrupt
        than a timer running out, not less, so it warrants the same notice.
      */
      setJustExpired({ itemId, reason: 'revoked' })
    },
    [log, requests],
  )

  /*
    Release is the physician's other verb, and it is not a grant. A grant lends
    the PA a timed window onto a result that stays restricted; a release decides
    the result belongs in the record and lifts the gate for good, for everyone.
    It is one-way — you do not un-publish to a chart — so there is no inverse.

    A release supersedes any open request for the item: the thing the PA asked
    to see is now simply in the chart, so a still-pending ask is closed rather
    than left lit on the physician's inbox. The audit keeps the fuller story via
    its own `released-result` entry.
  */
  const releaseResult = useCallback(
    (itemId: string) => {
      setReleased((prev) =>
        prev.some((r) => r.itemId === itemId)
          ? prev
          : [...prev, { itemId, at: Date.now(), by: ACTOR.physician }],
      )
      setRequests((prev) =>
        prev.map((r) =>
          r.itemId === itemId && (r.status === 'pending' || r.status === 'granted')
            ? {
                ...r,
                status: 'granted' as const,
                decidedAt: new Date().toISOString(),
                decidedBy: ACTOR.physician,
                decisionNote: 'Released to the chart',
                expiresAt: undefined,
              }
            : r,
        ),
      )
      setJustExpired(null)
      log(
        'released-result',
        labelForItem(itemId),
        `Released to the chart, now visible to ${ACTOR.pa}`,
        false,
      )
    },
    [log],
  )

  /* ---- Pins -------------------------------------------------------------
     Shared, attributed, and audited. The label is passed in rather than
     derived, because `labelForItem` only knows about labs and confidential
     notes, and a pin should work on anything the chart can rank.

     No reason is required to pin. That is a deliberate asymmetry with access
     requests and returned notes, both of which do require one: those take
     something away from someone, or send work back. A pin only says "look at
     this", costs nothing, and reveals nothing — putting a required field in
     front of it would be ceremony, and ceremony is how a good affordance goes
     unused. A reason can be added afterwards, on the pinned card. */
  const isPinned = useCallback(
    (itemId: string) => pins.some((p) => p.itemId === itemId),
    [pins],
  )

  const pinFor = useCallback(
    (itemId: string) => pins.find((p) => p.itemId === itemId),
    [pins],
  )

  const pinItem = useCallback(
    (itemId: string, label: string) => {
      setPins((prev) =>
        prev.some((p) => p.itemId === itemId)
          ? prev
          : [
              ...prev,
              {
                itemId,
                pinnedBy: ACTOR[roleRef.current],
                pinnedByRole: roleRef.current,
                pinnedAt: new Date().toISOString(),
              },
            ],
      )
      log('pinned-item', label, 'Promoted to the top of the chart')
    },
    [log],
  )

  const unpinItem = useCallback(
    (itemId: string, label: string) => {
      setPins((prev) => prev.filter((p) => p.itemId !== itemId))
      log('unpinned-item', label, 'Returned to its ranked position')
    },
    [log],
  )

  const annotatePin = useCallback((itemId: string, reason: string) => {
    setPins((prev) =>
      prev.map((p) => (p.itemId === itemId ? { ...p, reason } : p)),
    )
  }, [])

  const patchNote = useCallback(
    (noteId: string, patch: Partial<VisitNote>) =>
      setNotes((prev) =>
        prev.map((n) => (n.id === noteId ? { ...n, ...patch } : n)),
      ),
    [],
  )

  const startNote = useCallback(() => {
    const now = new Date().toISOString()
    setNotes((prev) =>
      prev.some((n) => n.id === CURRENT_NOTE_ID)
        ? prev
        : [
            ...prev,
            {
              ...draftTemplate,
              id: CURRENT_NOTE_ID,
              status: 'draft' as const,
              createdAt: now,
              updatedAt: now,
            },
          ],
    )
    log(
      'edited-note',
      'Visit note started',
      'Vitals and problem list pulled forward from the encounter',
    )
  }, [log])

  const updateNote = useCallback(
    (noteId: string, patch: Partial<VisitNote>) => {
      patchNote(noteId, { ...patch, updatedAt: new Date().toISOString() })
    },
    [patchNote],
  )

  const setStatus = useCallback(
    (noteId: string, status: NoteStatus, extra: Partial<VisitNote> = {}) => {
      patchNote(noteId, { status, updatedAt: new Date().toISOString(), ...extra })
    },
    [patchNote],
  )

  const submitNote = useCallback(
    (noteId: string) => {
      setStatus(noteId, 'submitted', { submittedAt: new Date().toISOString() })
      log('submitted-note', 'Visit note submitted for co-signature', 'Sent to Dr. Osei')
    },
    [setStatus, log],
  )

  const cosignNote = useCallback(
    (noteId: string) => {
      setStatus(noteId, 'cosigned', {
        cosignedAt: new Date().toISOString(),
        cosignedBy: ACTOR.physician,
      })
      log('cosigned-note', 'Visit note co-signed', 'Note entered the permanent record')
    },
    [setStatus, log],
  )

  const returnNote = useCallback(
    (noteId: string, comment: string) => {
      setStatus(noteId, 'returned', {
        returnedAt: new Date().toISOString(),
        returnComment: comment,
      })
      log('returned-note', 'Visit note returned for revision', comment)
    },
    [setStatus, log],
  )

  const logView = useCallback(
    (target: string, sensitive?: boolean) => log('viewed-item', target, undefined, sensitive),
    [log],
  )

  const acknowledgeExpiry = useCallback(() => setJustExpired(null), [])
  const acknowledgeExpiryWarning = useCallback(() => setExpiryWarning(null), [])
  const acknowledgeCosign = useCallback(
    (noteId: string) =>
      setSeenCosigns((prev) => (prev.includes(noteId) ? prev : [...prev, noteId])),
    [],
  )
  const acknowledgeRequest = useCallback(
    (requestId: string) =>
      setSeenRequests((prev) => (prev.includes(requestId) ? prev : [...prev, requestId])),
    [],
  )

  const value = useMemo<SessionValue>(
    () => ({
      role,
      actor,
      setRole,
      now,
      notes,
      requests,
      audit,
      pins,
      isPinned,
      pinFor,
      pinItem,
      unpinItem,
      annotatePin,
      justExpired,
      acknowledgeExpiry,
      expiryWarning,
      acknowledgeExpiryWarning,
      accessFor,
      activeGrantFor,
      pendingRequestFor,
      lastRequestFor,
      requestAccess,
      grantAccess,
      denyAccess,
      revokeAccess,
      releaseResult,
      isReleased,
      releaseInfoFor,
      startNote,
      updateNote,
      submitNote,
      cosignNote,
      returnNote,
      seenCosigns,
      acknowledgeCosign,
      seenRequests,
      acknowledgeRequest,
      logView,
    }),
    [
      role, actor, setRole, now, notes, requests, audit, justExpired,
      acknowledgeExpiry, expiryWarning, acknowledgeExpiryWarning,
      accessFor, activeGrantFor, pendingRequestFor,
      lastRequestFor, requestAccess, grantAccess, denyAccess, revokeAccess,
      releaseResult, isReleased, releaseInfoFor,
      startNote, updateNote, submitNote, cosignNote, returnNote,
      seenCosigns, acknowledgeCosign, seenRequests, acknowledgeRequest, logView,
      pins, isPinned, pinFor, pinItem, unpinItem, annotatePin,
    ],
  )

  return <SessionContext value={value}>{children}</SessionContext>
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}

// ---------------------------------------------------------------------------

function isRestricted(itemId: string): boolean {
  if (confidentialNotes.some((n) => n.id === itemId)) return true
  return labs.some((l) => l.id === itemId && l.restricted)
}

/**
 * Audit-safe label for an item.
 *
 * The audit log is readable by the physician, so naming the item is fine here.
 * This is the one place a restricted item's real name is allowed to appear
 * outside a granted view — and it is why the audit view is physician-only.
 */
export function labelForItem(itemId: string): string {
  const lab = labs.find((l) => l.id === itemId)
  if (lab) return lab.name
  const note = confidentialNotes.find((n) => n.id === itemId)
  if (note) return note.title
  return itemId
}
