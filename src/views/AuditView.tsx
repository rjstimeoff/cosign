import { useState } from 'react'
import type { AuditAction } from '../data/types'
import { patient } from '../data/patient'
import { useSession } from '../state/session'

/**
 * The audit trail, readable by the physician.
 *
 * Design position: an audit log is not a debug console. The person reading it
 * is asking a specific question — "did anyone see something they shouldn't
 * have?" — so the default view answers that question first. Access events are
 * separable with one control and marked in the list, because scanning forty
 * "viewed chart" rows to find one grant is how real compliance review fails.
 *
 * Physician-only, and that is a considered restriction (DECISIONS.md D13):
 * the log names restricted items in full, so it is the one surface where a
 * gated item's real name appears outside a granted view. Showing it to the PA
 * would undo the gate through the back door.
 *
 * Each row answers who / what / when in that order, because "who" is the
 * question a compliance reader starts from.
 */

const ACTION_LABEL: Record<AuditAction, string> = {
  'viewed-chart': 'Opened chart',
  'viewed-item': 'Viewed',
  'edited-note': 'Edited note',
  'submitted-note': 'Submitted note',
  'cosigned-note': 'Co-signed note',
  'returned-note': 'Returned note',
  'requested-access': 'Requested access',
  'granted-access': 'Granted access',
  'denied-access': 'Declined access',
  'access-expired': 'Access ended',
  'released-result': 'Released result',
  'switched-role': 'Switched role',
  'pinned-item': 'Pinned to chart',
  'unpinned-item': 'Unpinned',
}

const ACCESS_ACTIONS: AuditAction[] = [
  'requested-access',
  'granted-access',
  'denied-access',
  'access-expired',
  'released-result',
]

function timeOf(ts: number): string {
  const d = new Date(ts)
  const h = d.getHours()
  const m = String(d.getMinutes()).padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${m} ${ampm}`
}

function dayOf(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function AuditView() {
  const { role, audit } = useSession()
  const [accessOnly, setAccessOnly] = useState(false)
  const [showDemo, setShowDemo] = useState(false)

  if (role !== 'physician') {
    return (
      <div className="mx-auto max-w-[720px] px-5 py-10">
        <div className="rounded-lg border border-dashed border-gate-500/40 bg-gate-50/40 p-6 text-center">
          <h1 className="text-base font-semibold text-ink-900">
            The audit trail is visible to physicians only
          </h1>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-600">
            This log names restricted items in full, including ones held back
            from your view. Opening it to every role would work around the
            confidentiality it exists to verify.
          </p>
          <p className="mt-3 text-2xs text-ink-500">
            Switch to Dr. Osei above to read it.
          </p>
        </div>
      </div>
    )
  }

  const rows = [...audit]
    .filter((e) => (showDemo ? true : !e.demo))
    .filter((e) => (accessOnly ? ACCESS_ACTIONS.includes(e.action) : true))
    .sort((a, b) => b.timestamp - a.timestamp)

  const accessCount = audit.filter(
    (e) => ACCESS_ACTIONS.includes(e.action) && !e.demo,
  ).length
  const demoCount = audit.filter((e) => e.demo).length

  // Group by day so a reader can orient before reading a single row.
  const groups: Array<{ day: string; items: typeof rows }> = []
  for (const row of rows) {
    const day = dayOf(row.timestamp)
    const last = groups[groups.length - 1]
    if (last && last.day === day) last.items.push(row)
    else groups.push({ day, items: [row] })
  }

  return (
    <div className="mx-auto max-w-[900px] px-5 py-4">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-ink-200 pb-3">
        <div>
          <h1 className="font-serif text-3xl font-normal leading-none text-ink-950">
            Chart activity
          </h1>
          <p className="mt-1.5 text-2xs text-ink-500">
            {patient.name} · <span className="font-mono tnum">{patient.mrn}</span>{' '}
            · every view and change, most recent first
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <label className="flex items-center gap-2 text-xs text-ink-700">
            <input
              type="checkbox"
              checked={accessOnly}
              onChange={(e) => setAccessOnly(e.target.checked)}
              className="accent-gate-600"
            />
            Access events only
            <span className="rounded-full bg-gate-100 px-1.5 py-0.5 text-2xs font-medium text-gate-700 tnum">
              {accessCount}
            </span>
          </label>
          {demoCount > 0 && (
            <label
              className="flex items-center gap-2 text-2xs text-ink-500"
              title="Role switching is a prototype affordance, not a clinical event"
            >
              <input
                type="checkbox"
                checked={showDemo}
                onChange={(e) => setShowDemo(e.target.checked)}
                className="accent-ink-500"
              />
              Show demo events ({demoCount})
            </label>
          )}
        </div>
      </header>

      {groups.map((group) => (
        <section key={group.day} className="mb-4">
          <h2 className="sticky top-11 z-10 -mx-1 bg-ink-100/95 px-1 py-1 text-2xs font-semibold uppercase tracking-wide text-ink-500 backdrop-blur">
            {group.day}
          </h2>
          <ul className="overflow-hidden rounded-lg border border-ink-200 bg-white">
            {group.items.map((e) => (
              <li
                key={e.id}
                className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 border-b border-ink-100 px-3 py-2 last:border-b-0 ${
                  e.demo
                    ? 'bg-ink-50/60 opacity-60'
                    : e.sensitive
                      ? 'bg-gate-50/50'
                      : ''
                }`}
              >
                <span className="tnum w-16 shrink-0 text-2xs text-ink-500">
                  {timeOf(e.timestamp)}
                </span>
                <span
                  className={`w-40 shrink-0 text-xs font-medium ${
                    e.actor === 'System' || e.actor === 'Lab Interface'
                      ? 'text-ink-500'
                      : 'text-ink-900'
                  }`}
                >
                  {e.actor}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-2xs font-medium ${
                    e.sensitive
                      ? 'bg-gate-100 text-gate-700'
                      : 'bg-ink-100 text-ink-600'
                  }`}
                >
                  {ACTION_LABEL[e.action]}
                </span>
                <span className="min-w-0 text-xs text-ink-800">{e.target}</span>
                {e.detail && (
                  <span className="w-full pl-[4.75rem] text-2xs leading-snug text-ink-500">
                    {e.detail}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {rows.length === 0 && (
        <p className="rounded-lg border border-dashed border-ink-200 p-6 text-center text-xs text-ink-500">
          No access events on this chart yet.
        </p>
      )}
    </div>
  )
}
