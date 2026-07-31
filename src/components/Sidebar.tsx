import { useState } from 'react'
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

      {/* ---- Nav ----------------------------------------------------------- */}
      <ul className="px-3 pt-3">
        {NAV.map((item) => (
          <li key={item.key}>
            <Row
              active={at === item.key}
              onClick={() => go(item.key)}
              label={item.label}
              badge={
                item.key === 'inbox' && role === 'physician' && waiting > 0
                  ? waiting
                  : undefined
              }
              /* Activity's contents are physician-only, but the entry stays
                 visible to the PA. Being watched in secret is worse than being
                 watched — D17. */
              gated={item.key === 'activity' && role === 'pa'}
            />
          </li>
        ))}
      </ul>

      {/* ---- Recent -------------------------------------------------------- */}
      {recent.length > 0 && (
        <>
          <p
            className="px-4 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-[0.06em]"
            style={{ color: 'var(--text-faint)' }}
          >
            Recent
          </p>
          <ul className="px-3">
            {recent.map((r) => (
              <li key={r.id}>
                <Row
                  active={at === 'chart'}
                  onClick={() => onOpenRecent?.(r.id)}
                  label={r.name}
                />
              </li>
            ))}
          </ul>
        </>
      )}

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

/** One line in the sidebar. Active gets the pressed surface, nothing else. */
function Row({
  active,
  onClick,
  label,
  badge,
  gated,
}: {
  active: boolean
  onClick: () => void
  label: string
  badge?: number
  gated?: boolean
}) {
  return (
    /*
      Background and colour are classes, never inline `style`.

      They were inline, alongside `hover:bg-[…]` in the className — and an
      inline style beats a class, so `background: transparent` won every time
      and the hover state could not paint at all. Any property that has a
      `hover:` or `focus:` variant has to live in the class list; putting the
      base value in `style` silently disables the variant.

      Selected darkens *and* takes the pressed surface. Two signals rather than
      one: the surface says where you are, the ink says it is live.
    */
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-[9px] text-left text-[14px] transition-colors duration-100 ${
        active
          ? 'bg-[var(--surface-2)] font-medium text-[var(--text)]'
          : 'text-[var(--text-dim)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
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
