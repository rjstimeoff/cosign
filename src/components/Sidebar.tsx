import { useLayoutEffect, useRef, useState } from 'react'
import { Mark } from '../ui-kit/Mark'
import { useSession } from '../state/session'
import type { Role } from '../data/types'

/**
 * The sidebar.
 *
 * Styled against `ui-kit/tokens.css` directly — `--sidebar` chrome one step off
 * a white canvas, `--border` hairlines, `--text` / `--text-dim` / `--text-faint`
 * for the three levels of voice. Colours are written as `var(--…)` rather than
 * given Tailwind names on purpose: naming a palette is a design decision, and
 * the kit already made it. This keeps one source.
 *
 * What it holds, top to bottom:
 *
 *   mark      the clinic
 *   search    go somewhere — patients, by name / MRN / reason
 *   nav       Home, Inbox, Activity
 *   recent    charts you have open or were just in
 *   account   who you are, and the switch between the two roles
 *
 * The account row is one line rather than the two stacked chips it used to be,
 * to match the reference. It is still the role switch: clicking it becomes the
 * other person.
 */

export type Destination = 'home' | 'inbox' | 'activity'

const PEOPLE: Record<Role, { name: string; detail: string; initials: string }> = {
  pa: { name: 'Sam Whitfield', detail: 'PA-C', initials: 'SW' },
  physician: { name: 'Dr. Amara Osei', detail: 'Physician', initials: 'AO' },
}

const NAV: Array<{ key: Destination; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'activity', label: 'Activity' },
]

export default function Sidebar({
  at,
  go,
  recent = [],
  onOpenRecent,
}: {
  at: Destination | 'chart'
  go: (d: Destination) => void
  /** Charts opened this session. Empty until one is. */
  recent?: Array<{ id: string; name: string }>
  onOpenRecent?: (id: string) => void
}) {
  const { role, setRole, notes, requests } = useSession()
  const [query, setQuery] = useState('')

  /*
    One highlight, not one per row.

    Every row used to paint its own background on hover, which meant the
    selected row and the hovered row were two separate highlights arguing about
    which one you were looking at. A single blob that travels between them
    makes selection and hover the same object: it rests on where you are and
    goes to meet where you are pointing.

    It is measured rather than animated between fixed positions, because rows
    are not a uniform height — the Inbox badge and a long patient name both
    change it — and a blob that assumed they were would drift.
  */
  const listRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [blob, setBlob] = useState({ top: 0, height: 0, shown: false })

  /* When a chart is open the active row is the chart's own entry under Recent,
     not a nav destination — so the blob has to resolve `'chart'` to that id or
     it would find nothing and fade out while you are standing on it. */
  const activeKey = at === 'chart' ? (recent[0]?.id ?? '') : at
  const target = hovered ?? activeKey

  useLayoutEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>(
      `[data-row="${CSS.escape(target)}"]`,
    )
    if (!row) {
      setBlob((b) => ({ ...b, shown: false }))
      return
    }
    setBlob({ top: row.offsetTop, height: row.offsetHeight, shown: true })
  }, [target, recent.length, role])

  const me = PEOPLE[role]
  const other: Role = role === 'pa' ? 'physician' : 'pa'

  /* Work waiting on the physician. The PA has no approval queue, so the badge
     is physician-only and its absence is information, not an omission. */
  const waiting =
    notes.filter((n) => n.status === 'submitted').length +
    requests.filter((r) => r.status === 'pending').length

  return (
    <nav
      aria-label="Application"
      className="flex h-full w-[260px] shrink-0 flex-col border-r"
      style={{
        background: 'var(--sidebar)',
        borderColor: 'var(--border)',
      }}
    >
      {/* ---- The clinic --------------------------------------------------- */}
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-5">
        <Mark size={26} className="shrink-0 rounded-md" />
        <span
          className="text-[15px] font-semibold tracking-tight"
          style={{ color: 'var(--text)' }}
        >
          XYZ Family Clinic
        </span>
      </div>

      {/* ---- Go somewhere -------------------------------------------------- */}
      <div className="px-3 pb-1 pt-2">
        {/* Border is a class too — see the note in `Row`. Inline `borderColor`
            was overriding `focus-within:` and the field never showed focus. */}
        <div className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-white px-3 py-2.5 transition-colors focus-within:border-[var(--text-dim)]">
          <svg
            aria-hidden="true"
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="shrink-0"
            style={{ color: 'var(--text-faint)' }}
          >
            <circle cx="6.2" cy="6.2" r="4" />
            <path d="M9.2 9.2l3 3" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
            placeholder="Find a patient"
            aria-label="Find a patient"
            className="w-full bg-transparent text-[14px] outline-none placeholder:text-[var(--text-faint)]"
            style={{ color: 'var(--text)' }}
          />
        </div>
      </div>

      {/* ---- Nav and Recent, sharing one highlight ------------------------- */}
      <div
        ref={listRef}
        className="relative pt-3"
        onMouseLeave={() => setHovered(null)}
      >
        {/* The blob. Transform and height are transitioned at slightly
            different rates on purpose — the height lags the travel, so it
            stretches a little on the way and settles after it lands. The
            overshoot in the easing curve is what makes it read as a jump
            rather than a slide. `prefers-reduced-motion` is handled globally
            in index.css, which flattens the duration to nothing. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 right-3 rounded-lg"
          style={{
            background: 'var(--surface-2)',
            height: blob.height,
            transform: `translateY(${blob.top}px)`,
            opacity: blob.shown ? 1 : 0,
            transition:
              'transform 260ms cubic-bezier(.34,1.46,.64,1), height 340ms cubic-bezier(.34,1.46,.64,1), opacity 140ms ease',
          }}
        />

        <ul className="relative px-3">
          {NAV.map((item) => (
            <li key={item.key}>
              <Row
                rowKey={item.key}
                active={at === item.key}
                hovered={hovered === item.key}
                onHover={() => setHovered(item.key)}
                onClick={() => go(item.key)}
                label={item.label}
                badge={
                  item.key === 'inbox' && role === 'physician' && waiting > 0
                    ? waiting
                    : undefined
                }
                /* Activity's contents are physician-only, but the entry stays
                   visible to the PA. Being watched in secret is worse than
                   being watched — D17. */
                gated={item.key === 'activity' && role === 'pa'}
              />
            </li>
          ))}
        </ul>

        {recent.length > 0 && (
          <>
            <p
              className="relative px-4 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-[0.06em]"
              style={{ color: 'var(--text-faint)' }}
            >
              Recent
            </p>
            <ul className="relative px-3">
              {recent.map((r) => (
                <li key={r.id}>
                  <Row
                    rowKey={r.id}
                    active={at === 'chart'}
                    hovered={hovered === r.id}
                    onHover={() => setHovered(r.id)}
                    onClick={() => onOpenRecent?.(r.id)}
                    label={r.name}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="flex-1" />

      {/* ---- Who you are ---------------------------------------------------
          One row, as in the reference. Still the role switch: clicking it
          becomes the other person. The demo affordance the brief allows. */}
      <div className="border-t p-3" style={{ borderColor: 'var(--border)' }}>
        <button
          type="button"
          onClick={() => setRole(other)}
          title={`Viewing as ${me.name} — switch to ${PEOPLE[other].name}`}
          aria-label={`Viewing as ${me.name}. Switch to ${PEOPLE[other].name}.`}
          className="group flex w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-[var(--surface-2)]"
        >
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-full text-[10px] font-semibold"
            style={{ background: 'var(--surface-2)', color: 'var(--text-dim)' }}
          >
            {me.initials}
          </span>
          <span className="min-w-0 leading-tight">
            <span
              className="block truncate text-[13px] font-medium"
              style={{ color: 'var(--text)' }}
            >
              {me.name}
            </span>
            <span
              className="block truncate text-[12px]"
              style={{ color: 'var(--text-faint)' }}
            >
              {me.detail}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="ml-auto shrink-0 text-[11px] opacity-0 transition-opacity group-hover:opacity-100"
            style={{ color: 'var(--text-faint)' }}
          >
            Switch
          </span>
        </button>
      </div>
    </nav>
  )
}

/**
 * One line in the sidebar.
 *
 * Carries no background of its own — the travelling blob behind the list is
 * the only surface. All a row does is set its ink, so hover and selection can
 * never paint two competing highlights.
 */
function Row({
  rowKey,
  active,
  hovered,
  onHover,
  onClick,
  label,
  badge,
  gated,
}: {
  rowKey: string
  active: boolean
  hovered: boolean
  onHover: () => void
  onClick: () => void
  label: string
  badge?: number
  gated?: boolean
}) {
  return (
    <button
      type="button"
      data-row={rowKey}
      onClick={onClick}
      onMouseEnter={onHover}
      onFocus={onHover}
      aria-current={active ? 'page' : undefined}
      className={`relative flex w-full items-center gap-2 rounded-lg px-3 py-[9px] text-left text-[14px] transition-colors duration-150 ${
        active ? 'font-medium' : ''
      } ${
        active || hovered ? 'text-[var(--text)]' : 'text-[var(--text-dim)]'
      }`}
    >
      <span className="min-w-0 truncate">{label}</span>

      {badge !== undefined && (
        <span
          className="ml-auto grid size-[18px] shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white tnum"
          style={{ background: 'var(--warn)' }}
        >
          {badge}
        </span>
      )}
      {gated && (
        <span
          aria-hidden="true"
          title="Physician only"
          className="ml-auto shrink-0 text-[15px] leading-none"
          style={{ color: 'var(--text-faint)' }}
        >
          ·
        </span>
      )}
    </button>
  )
}
