import { useEffect, useRef } from 'react'
import { patient, visits } from '../data/patient'
import { safetyFlags } from '../lib/derive'
import { formatDate } from '../lib/format'
import { CURRENT_NOTE_ID, useSession } from '../state/session'

/**
 * The standing bar: who, why they are here, and what is blocking.
 *
 * The third line is the one that did not exist before. A chart can tell you
 * everything about a patient and still not tell you what you are supposed to
 * *do*, and "what is stopping this encounter from being finished" was
 * previously scattered across a red banner, a note six sections down, and a
 * queue that only appeared for one role.
 *
 * It is a summary, not a duplicate. Each chip is a count and a destination —
 * the evidence itself stays where it belongs, in the chart and in the note.
 * Chips that would say "nothing" do not render; when every chip is gone the bar
 * says so in one quiet line, because "you are done here" is a real answer and
 * an empty strip is not.
 */

type Chip = {
  key: string
  label: string
  tone: 'critical' | 'attn' | 'gate' | 'link'
  onClick?: () => void
}

const TONE: Record<Chip['tone'], string> = {
  critical: 'bg-critical-50 text-critical-700 ring-critical-500/25 hover:bg-critical-100',
  attn: 'bg-attn-50 text-attn-700 ring-attn-500/25 hover:bg-attn-100',
  gate: 'bg-gate-50 text-gate-700 ring-gate-500/25 hover:bg-gate-100',
  link: 'bg-link-100/40 text-link-700 ring-link-600/25 hover:bg-link-100',
}

const NOTE_BLOCK: Record<string, { pa: string | null; physician: string | null }> = {
  draft: { pa: 'Note in progress', physician: null },
  submitted: { pa: null, physician: 'Note awaiting your co-signature' },
  returned: { pa: 'Note returned for revision', physician: null },
  revised: { pa: 'Note returned for revision', physician: null },
  cosigned: { pa: null, physician: null },
}

export default function PatientBar({
  onJumpToSafety,
  onJumpToNote,
  onJumpToRestricted,
  query = '',
  setQuery,
  matchCount = 0,
}: {
  onJumpToSafety?: () => void
  onJumpToNote?: () => void
  onJumpToRestricted?: () => void
  /** Find-within-this-record. A different verb from the rail's field. */
  query?: string
  setQuery?: (v: string) => void
  matchCount?: number
}) {
  const { role, notes, requests, now } = useSession()

  const visit = visits.find((v) => v.isCurrent)!
  const note = notes.find((n) => n.id === CURRENT_NOTE_ID)
  const conflicts = safetyFlags().length

  const chips: Chip[] = []

  if (conflicts > 0) {
    chips.push({
      key: 'safety',
      tone: 'critical',
      label: `${conflicts} safety ${conflicts === 1 ? 'conflict' : 'conflicts'}`,
      onClick: onJumpToSafety,
    })
  }

  const noteBlock = note
    ? NOTE_BLOCK[note.status][role]
    : role === 'pa'
      ? 'Note not started'
      : null
  if (noteBlock) {
    chips.push({
      key: 'note',
      tone: note?.status === 'returned' || note?.status === 'revised' ? 'attn' : 'link',
      label: noteBlock,
      onClick: onJumpToNote,
    })
  }

  const pending = requests.filter((r) => r.status === 'pending').length
  if (pending > 0) {
    chips.push({
      key: 'access',
      tone: 'gate',
      label:
        role === 'physician'
          ? `${pending} access ${pending === 1 ? 'request' : 'requests'} to decide`
          : `${pending} access ${pending === 1 ? 'request' : 'requests'} awaiting Dr. Osei`,
      onClick: onJumpToRestricted,
    })
  }

  const live = requests.filter(
    (r) => r.status === 'granted' && (r.expiresAt ?? 0) > now,
  ).length
  if (live > 0) {
    chips.push({
      key: 'live',
      tone: 'gate',
      label: `${live} time-limited ${live === 1 ? 'grant' : 'grants'} running`,
      onClick: onJumpToRestricted,
    })
  }

  return (
    <header className="shrink-0 border-b border-ink-200 bg-white">
      {/* ---- Who ---------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 pt-3.5 pb-2.5">
        <div
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-ink-800 text-xs font-semibold text-white"
        >
          {patient.photoInitials}
        </div>

        {/* The one name on the screen that belongs to a person rather than a
            record. Serif, because it is the masthead of this document — and
            because it is the only way the chart says "this is somebody" in a
            visual language otherwise built for scanning numbers. */}
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-medium leading-none text-ink-950">
            {patient.name}
          </h1>
          <p className="mt-1 text-2xs text-ink-500">
            {patient.age} · {patient.pronouns} ·{' '}
            <span className="font-mono tnum">{patient.mrn}</span> · DOB{' '}
            <span className="font-mono tnum">{formatDate(patient.dob)}</span>
          </p>
        </div>

        {/* Why they are here. The reason for the visit is the single most
            load-bearing fact on this screen and it used to be a small grey
            line in the corner. */}
        <div className="min-w-0 border-l border-ink-200 pl-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Here for
          </p>
          <p className="truncate text-xs font-medium text-ink-800">{visit.type}</p>
        </div>

        <div className="ml-auto text-right">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-ink-400 tnum">
            {formatDate(visit.date)}
          </p>
          <p className="text-2xs text-ink-500">
            {patient.primaryPa} · {patient.primaryPhysician}
          </p>
        </div>
      </div>

      {/* ---- What is blocking --------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-ink-100 bg-ink-50/60 px-6 py-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
          Blocking
        </span>
        {chips.length === 0 ? (
          <span className="text-2xs text-ink-500">
            Nothing waiting on you for this encounter.
          </span>
        ) : (
          chips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.onClick}
              className={`rounded-full px-2 py-0.5 text-2xs font-medium ring-1 ring-inset transition-colors ${TONE[c.tone]}`}
            >
              {c.label}
            </button>
          ))
        )}

        {setQuery && <ChartSearch query={query} setQuery={setQuery} matchCount={matchCount} />}
      </div>
    </header>
  )
}

/**
 * Find something in this record.
 *
 * The second of the two searches, and the one that is on-thesis: the chart
 * holds around 180 discrete facts, and the claim the whole design rests on is
 * that a few of them are findable in seconds. Ranking answers "what should I
 * notice" without being asked. This answers "where is the thing I already came
 * for" — a different question, and one the hierarchy cannot help with, because
 * the hierarchy does not know what you walked in wanting.
 *
 * `/` focuses it, the way it does in every tool built for people who use it all
 * day. Escape clears and releases. The key handler is bound to the document
 * rather than the field for the obvious reason that you cannot press a key
 * "in" a field you have not focused yet.
 */
function ChartSearch({
  query,
  setQuery,
  matchCount,
}: {
  query: string
  setQuery: (v: string) => void
  matchCount: number
}) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing =
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const active = query.trim().length > 0

  return (
    <div className="relative ml-auto flex items-center">
      <svg
        aria-hidden="true"
        width="11"
        height="11"
        viewBox="0 0 14 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        className="pointer-events-none absolute left-2 text-ink-400"
      >
        <circle cx="6.2" cy="6.2" r="4" />
        <path d="M9.2 9.2l3 3" />
      </svg>
      <input
        ref={ref}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setQuery('')
            ref.current?.blur()
          }
        }}
        placeholder="Find in chart"
        aria-label="Find in this chart"
        className="w-44 rounded-full border border-ink-200 bg-white py-0.5 pl-6 pr-14 text-2xs text-ink-900 placeholder:text-ink-400 focus:w-56 focus:border-link-600"
      />
      <span
        aria-live="polite"
        className={`pointer-events-none absolute right-2.5 text-[10px] tnum ${
          active
            ? matchCount > 0
              ? 'text-ink-500'
              : 'text-bad'
            : 'text-ink-300'
        }`}
      >
        {active ? `${matchCount}` : '/'}
      </span>
    </div>
  )
}
