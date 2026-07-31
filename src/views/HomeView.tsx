import { PANEL_STATE_LABEL, formatClock, panel } from '../data/panel'
import type { PanelState } from '../data/panel'
import { patient, visits } from '../data/patient'
import { safetyFlags } from '../lib/derive'
import { formatDate } from '../lib/format'
import { CURRENT_NOTE_ID, useSession } from '../state/session'

/**
 * Home — where you stand, not what is next.
 *
 * This screen replaced a bare schedule, and the reason is worth stating: a
 * schedule is a *queue*, and a queue can only ever answer "who is after this
 * one". Landing on one every morning makes the software feel like a conveyor
 * belt — you are always inside the next appointment and never above the day.
 *
 * So the schedule became a section rather than a screen, and two things sit
 * above it: what is waiting on you, and how far through the day you are.
 * Neither invents data; both are read off state that already existed and was
 * previously only visible once you had opened the right chart.
 */

const STATE_STYLE: Record<PanelState, string> = {
  'in-room': 'bg-link-100 text-link-700',
  'checked-in': 'bg-good-100 text-good-700',
  scheduled: 'bg-ink-100 text-ink-600',
  complete: 'bg-ink-100 text-ink-500',
}

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

/**
 * How a colleague would say this person's name out loud.
 *
 * Taking the first token gives "Sam" for `Sam Whitfield, PA-C` and "Dr." for
 * `Dr. Amara Osei`, which is how the greeting shipped and read as a bug the
 * moment you switched roles. An honorific belongs to the *surname*, not to the
 * given name, so it has to carry one along with it.
 */
function shortName(actor: string): string {
  const name = actor.split(',')[0].trim()
  const parts = name.split(/\s+/)
  if (/^(Dr|Mr|Ms|Mrs|Mx)\.?$/i.test(parts[0])) {
    return `${parts[0]} ${parts[parts.length - 1]}`
  }
  return parts[0]
}

export default function HomeView({
  onOpenChart,
  onGoToInbox,
}: {
  onOpenChart: () => void
  onGoToInbox: () => void
}) {
  const { role, actor, notes, requests } = useSession()
  const today = visits.find((v) => v.isCurrent)!
  const note = notes.find((n) => n.id === CURRENT_NOTE_ID)

  const firstName = shortName(actor)
  /* Findings ride with the patient they describe, so scanning the day tells
     you which patients have something hot before you open anything. Only
     Jordan has a chart, so only Jordan can have a count — the other rows show
     nothing rather than a reassuring zero they have not earned. */
  const conflictsFor = (id: string) =>
    id === patient.id ? safetyFlags().length : 0
  const seen = panel.filter((p) => p.state === 'complete').length
  const mine = panel.filter((p) =>
    role === 'pa' ? p.provider.startsWith('Sam') : p.provider.startsWith('Dr.'),
  ).length

  /*
    Work this person owes, and nothing else.

    The first version of this section also listed safety conflicts, and that is
    what made it unreadable: a conflict is a *finding*, not a debt. Nothing is
    waiting on Sam because Jordan is on amoxicillin — it is something to know
    before walking in. Mixing the two meant no heading could be accurate, which
    is exactly why "blocked on you" read as vague.

    So conflicts moved onto the schedule row for the patient they describe, and
    this list holds only things that will not move until this person moves
    them. Phrased from their side of the handoff, too: the same note is "not
    started" to the person who has to write it and "awaiting your co-signature"
    to the person who has to sign it.
  */
  const owed: Array<{ key: string; text: string; go: () => void }> = []

  if (role === 'pa') {
    if (!note)
      owed.push({
        key: 'note',
        text: `Visit note not started · ${patient.name}`,
        go: onOpenChart,
      })
    else if (note.status === 'returned' || note.status === 'revised')
      owed.push({
        key: 'note',
        text: `Note returned for revision · ${patient.name}`,
        go: onOpenChart,
      })
  } else {
    const waiting = notes.filter((n) => n.status === 'submitted').length
    if (waiting > 0)
      owed.push({
        key: 'cosign',
        text: `${waiting} note${waiting === 1 ? '' : 's'} awaiting your co-signature`,
        go: onGoToInbox,
      })
    const pending = requests.filter((r) => r.status === 'pending').length
    if (pending > 0)
      owed.push({
        key: 'access',
        text: `${pending} access request${pending === 1 ? '' : 's'} to decide`,
        go: onGoToInbox,
      })
  }

  return (
    <div className="flex-1 overflow-y-auto bg-white">
      <div className="mx-auto max-w-[880px] px-8 py-8">
        <header className="mb-6">
          <h1 className="font-serif text-4xl font-normal leading-none text-ink-950">
            {greeting()}, {firstName}
          </h1>
          <p className="mt-2 text-xs text-ink-500">
            <span className="font-mono tnum">{formatDate(today.date)}</span> ·{' '}
            {mine} of {panel.length} on the schedule are yours
          </p>
        </header>

        {/* ---- Waiting on you -------------------------------------------- */}
        <section className="mb-7">
          <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Waiting on you
          </h2>
          {owed.length === 0 ? (
            <p className="rounded-lg border border-dashed border-ink-200 px-4 py-5 text-center text-xs text-ink-500">
              Nothing is waiting on you right now.
            </p>
          ) : (
            <ul className="divide-y divide-ink-100 border-y border-ink-100">
              {owed.map((b) => (
                <li key={b.key}>
                  <button
                    type="button"
                    onClick={b.go}
                    className="group flex w-full items-center gap-3 px-2 py-2.5 text-left transition-colors hover:bg-ink-50"
                  >
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-attn-500"
                    />
                    <span className="text-sm text-ink-900">{b.text}</span>
                    <span className="ml-auto text-2xs font-medium text-link-600 opacity-0 transition-opacity group-hover:opacity-100">
                      Go →
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---- The day --------------------------------------------------- */}
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">
              Your day
            </h2>
            <span className="flex items-center gap-2">
              <span className="text-2xs text-ink-500 tnum">
                {seen} of {panel.length} seen
              </span>
              <span
                aria-hidden="true"
                className="flex h-1 w-24 overflow-hidden rounded-full bg-ink-100"
              >
                <span
                  className="h-full rounded-full bg-ink-400"
                  style={{ width: `${(seen / panel.length) * 100}%` }}
                />
              </span>
            </span>
          </div>

          <ul className="divide-y divide-ink-100 border-y border-ink-100">
            {panel.map((p) => {
              const openable = Boolean(p.openable)
              const Row = openable ? 'button' : 'div'
              return (
                <li key={p.id}>
                  <Row
                    {...(openable
                      ? { type: 'button' as const, onClick: onOpenChart }
                      : {})}
                    className={`flex w-full items-center gap-4 px-2 py-2.5 text-left transition-colors ${
                      openable ? 'cursor-pointer hover:bg-ink-50' : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`w-16 shrink-0 font-mono text-xs tnum ${
                        p.state === 'complete' ? 'text-ink-400' : 'text-ink-600'
                      }`}
                    >
                      {formatClock(p.time)}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-[9px] font-semibold ${
                        openable ? 'bg-ink-800 text-white' : 'bg-ink-100 text-ink-500'
                      }`}
                    >
                      {initials(p.name)}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={`truncate text-sm font-medium ${
                            openable ? 'text-ink-950' : 'text-ink-700'
                          }`}
                        >
                          {p.name}
                        </span>
                        <span className="shrink-0 text-2xs text-ink-400 tnum">
                          {p.age} · {p.pronouns}
                        </span>
                      </span>
                      <span className="block truncate text-2xs text-ink-500">
                        {p.reason}
                      </span>
                    </span>

                    <span className="hidden w-40 shrink-0 truncate text-2xs text-ink-500 sm:block">
                      {p.provider}
                    </span>

                    {conflictsFor(p.id) > 0 && (
                      <span
                        title={`${conflictsFor(p.id)} safety conflicts on this chart`}
                        className="flex shrink-0 items-center gap-1 rounded bg-critical-50 px-1.5 py-0.5 text-2xs font-semibold text-critical-700 ring-1 ring-inset ring-critical-500/25"
                      >
                        <svg
                          aria-hidden="true"
                          width="10"
                          height="10"
                          viewBox="0 0 14 14"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        >
                          <path d="M7 2.6L1.6 11.6h10.8z" strokeLinejoin="round" />
                          <path d="M7 6v2.4M7 10.1v.05" />
                        </svg>
                        <span className="tnum">{conflictsFor(p.id)}</span>
                        <span className="sr-only"> safety conflicts</span>
                      </span>
                    )}

                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-2xs font-medium ${STATE_STYLE[p.state]}`}
                    >
                      {PANEL_STATE_LABEL[p.state]}
                    </span>

                    <span className="w-20 shrink-0 text-right text-2xs font-medium">
                      {openable ? (
                        <span className="text-link-600">Open chart →</span>
                      ) : (
                        <span className="text-ink-300">—</span>
                      )}
                    </span>
                  </Row>
                </li>
              )
            })}
          </ul>

          <p className="mt-3 text-2xs leading-relaxed text-ink-400">
            One chart is built. The other seven rows carry a name, a time, and a
            reason and nothing else — inventing labs and problems for patients
            you cannot open would be inventing evidence, and this prototype's
            whole argument is that its chart is honest about what it knows.
          </p>
        </section>
      </div>
    </div>
  )
}

function initials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
}
