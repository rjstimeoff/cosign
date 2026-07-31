import { useRef, useState } from 'react'
import { patient } from '../data/patient'
import { formatDateTime } from '../lib/format'
import { searchPanel } from '../lib/search'
import { Mark } from '../ui-kit/Mark'
import { useSession } from '../state/session'
import type { Role } from '../data/types'

/** Where you can be in the product. */
export type Destination = 'home' | 'chart' | 'inbox' | 'activity'

/**
 * The application frame.
 *
 * The chart is a screen inside a product, not the product. Before this existed
 * the patient's name and the logged-in user's name sat in the same bar, which
 * quietly claimed they were the same kind of fact. They are not: one is who you
 * are, the other is who you are looking at.
 *
 * Four zones, top to bottom:
 *
 *   search    go somewhere. Navigation only — it never re-scopes itself to the
 *             open chart, because a navigation field that did could no longer
 *             take you to a *different* patient, which is the one thing it is
 *             for. Finding something *within* a chart is a different verb and
 *             has its own field, in the standing bar.
 *   nav       Home, Inbox, Activity
 *   recent    charts you have open or were just in
 *   you       the account chip, and below a hairline the case-study switch
 *
 * That last split is deliberate. "Viewing as" is the product's own demo
 * affordance; Ranked / Flat is an argument aimed at a reader of the case study
 * and is not part of the product at all.
 */

const PEOPLE: Record<Role, { name: string; detail: string; initials: string }> = {
  pa: { name: 'Sam Whitfield', detail: 'PA-C', initials: 'SW' },
  physician: { name: 'Dr. Amara Osei', detail: 'Physician', initials: 'AO' },
}

const NAV: Array<{ key: Destination; label: string; icon: React.ReactNode }> = [
  {
    key: 'home',
    label: 'Home',
    icon: (
      <>
        <path d="M2.5 6.8L8 2.5l5.5 4.3V13a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5z" />
        <path d="M6.3 13.5V9h3.4v4.5" />
      </>
    ),
  },
  {
    key: 'inbox',
    label: 'Inbox',
    icon: (
      <>
        <path d="M2.5 8.5h3l1 2h3l1-2h3" />
        <path d="M4 3.5h8l1.5 5v4a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-4z" />
      </>
    ),
  },
  {
    key: 'activity',
    label: 'Activity',
    icon: <path d="M2 8h3l2-4.5L9.5 12l1.5-4H14" />,
  },
]

export default function AppRail({
  at,
  go,
  chartOpen,
  lastOpenedAt,
  flat,
  setFlat,
}: {
  at: Destination
  go: (d: Destination) => void
  chartOpen: boolean
  lastOpenedAt: string | null
  flat: boolean
  setFlat: (v: boolean) => void
}) {
  const { role, setRole, notes, requests } = useSession()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const results = searchPanel(query)

  /* What is waiting on the person currently signed in. The PA has no queue —
     nothing routes to them for approval — so the badge is physician-only, and
     its absence is information rather than an omission. */
  const waiting = countWaiting(notes, requests)
  const blocking = role === 'physician' ? waiting : 0

  return (
    <nav
      aria-label="Application"
      className="flex w-[212px] shrink-0 flex-col border-r border-ink-200 bg-ink-50"
    >
      <div className="flex items-center gap-2 px-4 pb-2.5 pt-3.5">
        <Mark size={22} className="shrink-0 rounded" />
        <span className="font-serif text-base font-medium leading-none text-ink-900">
          XYZ Family Clinic
        </span>
      </div>

      {/* ---- Go somewhere ------------------------------------------------ */}
      <div className="relative px-2 pb-2">
        <svg
          aria-hidden="true"
          width="12"
          height="12"
          viewBox="0 0 14 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-[9px] text-ink-400"
        >
          <circle cx="6.2" cy="6.2" r="4" />
          <path d="M9.2 9.2l3 3" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setQuery('')
              inputRef.current?.blur()
            }
            if (e.key === 'Enter' && results.length === 1 && results[0].openable) {
              setQuery('')
              go('chart')
            }
          }}
          placeholder="Find a patient"
          aria-label="Find a patient"
          className="w-full rounded-md border border-ink-200 bg-white py-1 pl-7 pr-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-link-600"
        />

        {query.trim() && (
          <div className="absolute inset-x-2 top-full z-20 overflow-hidden rounded-md border border-ink-200 bg-white shadow-card">
            {results.length === 0 ? (
              <p className="px-2.5 py-2 text-2xs text-ink-500">
                Nobody on today's schedule matches.
              </p>
            ) : (
              <ul className="max-h-64 overflow-y-auto">
                {results.map(({ row, openable }) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      disabled={!openable}
                      onClick={() => {
                        setQuery('')
                        go('chart')
                      }}
                      className={`flex w-full items-center gap-2 px-2.5 py-1.5 text-left ${
                        openable
                          ? 'hover:bg-ink-50'
                          : 'cursor-default opacity-55'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`grid size-5 shrink-0 place-items-center rounded-full text-[8px] font-semibold ${
                          openable ? 'bg-ink-800 text-white' : 'bg-ink-100 text-ink-500'
                        }`}
                      >
                        {row.name
                          .split(' ')
                          .map((w) => w[0])
                          .join('')
                          .slice(0, 2)}
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate text-xs text-ink-900">
                          {row.name}
                        </span>
                        <span className="block truncate font-mono text-[10px] text-ink-400 tnum">
                          {row.mrn}
                        </span>
                      </span>
                      {!openable && (
                        <span className="ml-auto shrink-0 text-[10px] text-ink-400">
                          no chart
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <ul className="px-2">
        {NAV.map((item) => {
          const active = at === item.key
          const gated = item.key === 'activity' && role === 'pa'
          return (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => go(item.key)}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors ${
                  active
                    ? 'bg-white text-ink-900 shadow-sm'
                    : 'text-ink-600 hover:bg-white/70 hover:text-ink-900'
                }`}
              >
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={active ? 'text-ink-700' : 'text-ink-400'}
                >
                  {item.icon}
                </svg>
                <span className="text-xs font-medium">{item.label}</span>

                {item.key === 'inbox' && blocking > 0 && (
                  <span className="ml-auto grid size-4 shrink-0 place-items-center rounded-full bg-attn-500 text-[9px] font-bold text-white tnum">
                    {blocking}
                  </span>
                )}
                {gated && (
                  <span
                    aria-hidden="true"
                    title="Physician only"
                    className="ml-auto text-sm leading-none text-gate-500"
                  >
                    ·
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      {/* ---- Charts you have open, or were just in ----------------------- */}
      {chartOpen && (
        <div className="mt-5 px-2">
          <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Recent
          </p>
          <button
            type="button"
            onClick={() => go('chart')}
            aria-current={at === 'chart' ? 'page' : undefined}
            className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
              at === 'chart' ? 'bg-white shadow-sm' : 'hover:bg-white/70'
            }`}
          >
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-ink-800 text-[9px] font-semibold text-white"
            >
              {patient.photoInitials}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-xs font-medium text-ink-900">
                {patient.name}
              </span>
              <span className="block truncate text-[10px] text-ink-500">
                {at === 'chart'
                  ? 'Open now'
                  : lastOpenedAt
                    ? formatDateTime(lastOpenedAt)
                    : `${patient.age} · ${patient.pronouns}`}
              </span>
            </span>
          </button>
        </div>
      )}

      <div className="flex-1" />

      {/* ---- Case-study affordance --------------------------------------
          Boxed and labelled, because it is not part of the product. It exists
          so the ranking claim can be checked instead of asserted. */}
      {at === 'chart' && (
        <div className="mx-2 mb-2 rounded-md border border-dashed border-ink-300 px-2 py-2">
          <p className="pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Case study
          </p>
          <div className="flex gap-0.5 rounded bg-ink-100 p-0.5">
            {(
              [
                [false, 'Ranked'],
                [true, 'Flat'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={label}
                type="button"
                onClick={() => setFlat(key)}
                aria-pressed={flat === key}
                className={`flex-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  flat === key
                    ? 'bg-ink-800 text-white'
                    : 'text-ink-600 hover:bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ---- Who you are -------------------------------------------------- */}
      <div className="border-t border-ink-200 p-2">
        <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
          Viewing as
        </p>
        <div className="space-y-0.5">
          {(Object.keys(PEOPLE) as Role[]).map((r) => {
            const p = PEOPLE[r]
            const active = role === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={active}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                  active ? 'bg-white shadow-sm' : 'hover:bg-white/70'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white ${
                    active
                      ? r === 'physician'
                        ? 'bg-ink-800'
                        : 'bg-link-600'
                      : 'bg-ink-300'
                  }`}
                >
                  {p.initials}
                </span>
                <span className="min-w-0 leading-tight">
                  <span
                    className={`block truncate text-xs font-medium ${
                      active ? 'text-ink-900' : 'text-ink-500'
                    }`}
                  >
                    {p.name}
                  </span>
                  <span className="block text-[10px] text-ink-400">{p.detail}</span>
                </span>
                {/* Shown on the inactive physician chip so the PA can see that
                    switching over would land on something. */}
                {r === 'physician' && !active && waiting > 0 && (
                  <span className="ml-auto grid size-4 shrink-0 place-items-center rounded-full bg-attn-500 text-[9px] font-bold text-white tnum">
                    {waiting}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

/** Work waiting on the physician, regardless of who is currently signed in. */
function countWaiting(
  notes: ReturnType<typeof useSession>['notes'],
  requests: ReturnType<typeof useSession>['requests'],
): number {
  return (
    notes.filter((n) => n.status === 'submitted').length +
    requests.filter((r) => r.status === 'pending').length
  )
}
