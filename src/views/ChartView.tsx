import { useMemo, useRef, useState } from 'react'
import {
  confidentialNotes,
  immunizations,
  imaging,
  labs,
  medications,
  problems,
  referrals,
  visits,
  vitals,
} from '../data/patient'
import { applyPins } from '../lib/derive'
import { matchesChart } from '../lib/search'
import { formatDate, formatDateTime } from '../lib/format'
import Disclosure from '../components/Disclosure'
import PatientBar from '../components/PatientBar'
import PinButton from '../components/PinButton'
import PinnedBand from '../components/PinnedBand'
import RestrictedItem from '../components/RestrictedItem'
import SafetyBanner from '../components/SafetyBanner'
import TrendCard from '../components/TrendCard'
import VisitNotePanel from '../components/VisitNotePanel'
import { CURRENT_NOTE_ID, useSession } from '../state/session'

/**
 * THE "AFTER" — two panes.
 *
 * The first pass was one long column, ranked top to bottom. The ranking was
 * right and the shell was wrong: the visit note sat six sections down, which
 * put the reason the PA opened the screen below every piece of evidence that
 * informs it. Scrolling away from the trends to write the assessment, then back
 * up to check a number, is the actual work — and a single column makes that
 * work into navigation.
 *
 * So: evidence left, document right, both live.
 *
 *   left    what is true about this patient, still ranked
 *             danger  → today → moving → withheld → everything else
 *   right   what you are here to write
 *
 * The ranking inside the left pane is unchanged. Nothing from the flat view is
 * missing; it is re-ranked and re-homed, not reduced.
 *
 * Queues are gone from this screen entirely. "What is blocked on me" is not a
 * property of whichever chart is open — it lives in the Inbox now, and the
 * standing bar links to it.
 */

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-attn-100 text-attn-700',
  'awaiting-scheduling': 'bg-attn-100 text-attn-700',
  completed: 'bg-good-100 text-good-700',
  'no-show': 'bg-critical-100 text-critical-700',
}

export default function ChartView({ onGoToInbox }: { onGoToInbox: () => void }) {
  const { role, notes, pins } = useSession()
  const currentNote = notes.find((n) => n.id === CURRENT_NOTE_ID)
  const latestVitals = vitals[vitals.length - 1]

  /* The ranking, after the clinician has had their say.
     A pinned *trend* moves up rather than being copied, because the tiers are a
     ranked selection and moving a card between them changes nothing about what
     the chart contains. Pinned roster items (problems, medications,
     immunizations) stay put and are marked in place — see `pinMoves`. */
  const { today, watching, quiet: quietLabs } = applyPins(
    pins.map((p) => p.itemId),
  )

  const activeProblems = problems.filter((p) => p.significance !== 'stable')
  const quietProblems = problems.filter((p) => p.significance === 'stable')
  const hcv = labs.find((l) => l.restricted)!
  const confidentialNote = confidentialNotes[0]

  const [query, setQuery] = useState('')
  const found = useMemo(() => matchesChart(query), [query])

  /* Search dims rather than removes. Filtering the chart down to matches would
     destroy the ranking the moment you typed a character, and would make the
     chart briefly lie about its own contents — the one thing this design will
     not do. A dimmed card is still countable, still readable, still there. */
  const dim = (hit: boolean) =>
    found.active && !hit ? 'opacity-30 transition-opacity' : 'transition-opacity'

  const safetyRef = useRef<HTMLDivElement>(null)
  const restrictedRef = useRef<HTMLElement>(null)
  const noteRef = useRef<HTMLElement>(null)

  const scrollTo = (el: HTMLElement | null) =>
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PatientBar
        query={query}
        setQuery={setQuery}
        matchCount={found.total}
        onJumpToSafety={() => scrollTo(safetyRef.current)}
        onJumpToNote={() => scrollTo(noteRef.current)}
        onJumpToRestricted={() =>
          role === 'physician' ? onGoToInbox() : scrollTo(restrictedRef.current)
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* ---- Evidence -------------------------------------------------- */}
        {/* `@container`, not viewport breakpoints.
            Everything in this pane was sizing itself against the window, but
            the pane is the window minus the rail minus the note — about 840px
            on a 1536px screen. So `xl:grid-cols-6` fired on a column that was
            never xl-wide, and the cards inside it wrapped. In a two-pane shell
            the viewport is not the measure; the pane is. */}
        <div className="@container min-w-0 flex-1 bg-ink-50/60 px-6 py-4 lg:overflow-y-auto">
          <div ref={safetyRef} className="scroll-mt-4">
            <SafetyBanner />
          </div>

          {/* ---- What a clinician promoted, above what the data promoted --- */}
          <div className="mt-4">
            <PinnedBand pinnedIds={pins.map((p) => p.itemId)} />
          </div>

          {/* ---- Today ---------------------------------------------------- */}
          <section aria-labelledby="today-heading">
            <div className="mb-2 flex items-baseline gap-2">
              <h2
                id="today-heading"
                className="text-xs font-semibold uppercase tracking-wide text-ink-700"
              >
                Driving today's visit
              </h2>
              <p className="text-2xs text-ink-500">
                All three worsening. Last drawn {formatDate('2026-07-24')}.
              </p>
            </div>
            <div className="grid gap-3 @xl:grid-cols-2 @3xl:grid-cols-3">
              {today.map((lab) => (
                <div key={lab.id} className={dim(found.trendIds.has(lab.id))}>
                  <TrendCard lab={lab} />
                </div>
              ))}
            </div>
          </section>

          {/* ---- Moving --------------------------------------------------- */}
          <section aria-labelledby="watch-heading" className="mt-5">
            <h2
              id="watch-heading"
              className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              Also moving
            </h2>
            {/* Three across, not six. Six fitted when the app was set in
                system-ui; Inter runs wider and every delta wrapped to two
                lines, which made the second tier look damaged rather than
                quiet. Six only once there is genuinely room for six. */}
            <div className="grid gap-2 @lg:grid-cols-2 @2xl:grid-cols-3 @6xl:grid-cols-6">
              {watching.map((lab) => (
                <div key={lab.id} className={dim(found.trendIds.has(lab.id))}>
                  <TrendCard lab={lab} compact />
                </div>
              ))}
            </div>
          </section>

          {/* ---- Restricted ------------------------------------------------
              Placed here on purpose: after the trends, before the bulk of the
              chart. High enough that the PA cannot finish reading what matters
              without learning the chart is incomplete; low enough that it does
              not outrank an actual clinical finding. */}
          <section
            ref={restrictedRef}
            aria-labelledby="restricted-heading"
            className="mt-5 scroll-mt-4"
          >
            <h2
              id="restricted-heading"
              className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500"
            >
              {role === 'pa' ? 'Restricted on this chart' : 'Restricted from the PA'}
            </h2>
            <div className="grid gap-2 @3xl:grid-cols-2">
              <RestrictedItem itemId={hcv.id} restricted={hcv.restricted!}>
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-700">
                      {hcv.name}
                    </span>
                    <span className="tnum text-2xs text-ink-400">
                      Resulted {formatDate(hcv.resultedDate)}
                    </span>
                  </div>
                  <p className="mt-1 text-num font-semibold leading-none text-critical-600">
                    REACTIVE
                  </p>
                  <p className="mt-1.5 text-2xs text-ink-500 tnum">
                    Reference {hcv.referenceRange}
                  </p>
                  <p className="mt-1.5 text-xs leading-snug text-ink-600">
                    {hcv.interpretation}
                  </p>
                </div>
              </RestrictedItem>

              <RestrictedItem
                itemId={confidentialNote.id}
                restricted={confidentialNote.restricted}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-700">
                      {confidentialNote.title}
                    </span>
                    <span className="tnum text-2xs text-ink-400">
                      {formatDateTime(confidentialNote.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-2xs text-ink-500">
                    {confidentialNote.author}
                  </p>
                  <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1 text-xs leading-relaxed text-ink-700">
                    {confidentialNote.body.split('\n\n').map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </div>
              </RestrictedItem>
            </div>
          </section>

          {/* ---- The rest --------------------------------------------------- */}
          <section aria-labelledby="rest-heading" className="mt-5 pb-6">
            <h2
              id="rest-heading"
              className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-700"
            >
              Full chart
            </h2>
            <div className="grid gap-2 @3xl:grid-cols-2">
              <div className="space-y-2">
                <Disclosure
                  title="Problem list"
                  forceOpen={found.problemIds.size > 0}
                  count={problems.length}
                  hint={`${activeProblems.length} active today`}
                  tone="attn"
                  defaultOpen
                >
                  <ul className="space-y-1.5">
                    {activeProblems.map((p) => (
                      <li key={p.id} className={`group flex flex-col ${dim(found.problemIds.has(p.id))}`}>
                        <span className="flex items-baseline gap-1.5 text-xs font-medium text-ink-900">
                          <PinButton itemId={p.id} label={p.name} />
                          {p.name}
                          {/* ICD-10 is a code, not a finding — the metal. */}
                          <span className="ml-1.5 font-mono text-2xs font-normal text-ink-400 tnum">
                            {p.icd10}
                          </span>
                        </span>
                        {p.note && (
                          <span className="text-2xs text-ink-600">{p.note}</span>
                        )}
                      </li>
                    ))}
                    <li className="pt-1.5 mt-1.5 border-t border-ink-100">
                      <span className="text-2xs uppercase tracking-wide text-ink-400">
                        Stable
                      </span>
                      <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        {quietProblems.map((p) => (
                          <li
                            key={p.id}
                            className={`group flex items-baseline gap-1 text-xs text-ink-600 ${dim(found.problemIds.has(p.id))}`}
                          >
                            <PinButton itemId={p.id} label={p.name} />
                            {p.name}
                          </li>
                        ))}
                      </ul>
                    </li>
                  </ul>
                </Disclosure>

                <Disclosure
                  title="Medications"
                  forceOpen={found.medicationIds.size > 0}
                  count={medications.length}
                  hint="2 flagged"
                  tone="attn"
                >
                  <ul className="divide-y divide-ink-100">
                    {medications.map((m) => (
                      <li key={m.id} className={`group flex items-baseline gap-1.5 py-1.5 ${dim(found.medicationIds.has(m.id))}`}>
                        <PinButton itemId={m.id} label={m.name} />
                        <span className="text-xs text-ink-900">
                          {m.name}{' '}
                          <span className="tnum text-ink-600">{m.dose}</span>
                          <span className="text-ink-400"> · {m.frequency}</span>
                        </span>
                        {m.flags?.map((f) => (
                          <span
                            key={f.label}
                            className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-2xs font-semibold ${
                              f.severity === 'critical'
                                ? 'bg-critical-100 text-critical-700'
                                : 'bg-attn-100 text-attn-700'
                            }`}
                          >
                            {f.label}
                          </span>
                        ))}
                      </li>
                    ))}
                  </ul>
                </Disclosure>

                <Disclosure
                  title="Vitals"
                  count={vitals.length}
                  hint={`BP ${latestVitals.systolic}/${latestVitals.diastolic} today`}
                >
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-2xs uppercase tracking-wide text-ink-400">
                        {['Date', 'BP', 'HR', 'Weight', 'BMI', 'Temp', 'SpO₂'].map(
                          (h) => (
                            <th key={h} className="pb-1 text-left font-medium">
                              {h}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {[...vitals].reverse().map((v) => (
                        <tr key={v.date} className="tnum">
                          <td className="py-1">{formatDate(v.date)}</td>
                          <td className="py-1">
                            {v.systolic}/{v.diastolic}
                          </td>
                          <td className="py-1">{v.heartRate}</td>
                          <td className="py-1">{v.weightLb}</td>
                          <td className="py-1">{v.bmi}</td>
                          <td className="py-1">{v.tempF}</td>
                          <td className="py-1">{v.o2sat}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Disclosure>

                <Disclosure
                  title="Immunizations"
                  forceOpen={found.immunizationIds.size > 0}
                  count={immunizations.length}
                  hint="Up to date"
                >
                  <ul className="divide-y divide-ink-100">
                    {immunizations.map((i) => (
                      <li
                        key={i.id}
                        className={`group flex items-baseline justify-between gap-1.5 py-1.5 text-xs ${dim(found.immunizationIds.has(i.id))}`}
                      >
                        <span className="flex items-baseline gap-1.5 text-ink-800">
                          <PinButton itemId={i.id} label={i.name} />
                          {i.name}
                        </span>
                        <span className="tnum text-ink-500">
                          {formatDate(i.date)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              </div>

              <div className="space-y-2">
                <Disclosure
                  title="Visit history"
                  count={visits.length}
                  hint={`Last seen ${formatDate(visits[1].date)}`}
                  defaultOpen
                >
                  <ol className="space-y-2">
                    {visits.map((v) => (
                      <li key={v.id} className="flex gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-1 size-1.5 shrink-0 rounded-full ${
                            v.isCurrent
                              ? 'bg-link-600'
                              : v.significance === 'critical'
                                ? 'bg-critical-500'
                                : 'bg-ink-300'
                          }`}
                        />
                        <div>
                          <p className="text-xs">
                            <span className="tnum font-medium text-ink-800">
                              {formatDate(v.date)}
                            </span>
                            <span className="text-ink-500"> · {v.provider}</span>
                          </p>
                          <p className="text-xs text-ink-700">{v.type}</p>
                          <p className="text-2xs text-ink-500">{v.summary}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </Disclosure>

                <Disclosure
                  title="Referrals"
                  forceOpen={found.referralIds.size > 0}
                  count={referrals.length}
                  hint="1 pending 11 weeks"
                  tone="attn"
                >
                  <ul className="space-y-1.5">
                    {referrals.map((r) => (
                      <li key={r.id} className={`group flex items-baseline gap-1.5 ${dim(found.referralIds.has(r.id))}`}>
                        <PinButton itemId={r.id} label={`${r.specialty} referral`} />
                        <span className="text-xs text-ink-900">{r.specialty}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-2xs font-medium ${
                            STATUS_STYLE[r.status] ?? 'bg-ink-100 text-ink-600'
                          }`}
                        >
                          {r.status.replace('-', ' ')}
                        </span>
                        <span className="ml-auto tnum text-2xs text-ink-400">
                          {formatDate(r.requestedDate)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Disclosure>

                <Disclosure
                  title="Imaging"
                  forceOpen={found.imagingIds.size > 0}
                  count={imaging.length}
                  hint="Steatosis on ultrasound"
                >
                  <ul className="space-y-2">
                    {imaging.map((i) => (
                      <li key={i.id} className={`group ${dim(found.imagingIds.has(i.id))}`}>
                        <p className="flex items-baseline gap-1.5 text-xs font-medium text-ink-900">
                          <PinButton itemId={i.id} label={i.name} />
                          {i.name}
                          <span className="ml-1.5 tnum text-2xs font-normal text-ink-400">
                            {formatDate(i.date)}
                          </span>
                        </p>
                        <p className="text-2xs text-ink-600">{i.impression}</p>
                      </li>
                    ))}
                  </ul>
                </Disclosure>

                <Disclosure
                  title="Other labs"
                  count={quietLabs.length}
                  hint="All in range"
                  forceOpen={quietLabs.some((l) => found.trendIds.has(l.id))}
                >
                  <ul className="divide-y divide-ink-100">
                    {quietLabs.map((l) => {
                      const last = l.points[l.points.length - 1]
                      return (
                        // `group` so the pin fades in with the row. This list
                        // is where pinning earns its place: promoting a lab
                        // the ranking put at the bottom is the case the
                        // automatic hierarchy cannot cover on its own.
                        <li
                          key={l.id}
                          className={`group flex items-baseline gap-2 py-1.5 text-xs ${dim(found.trendIds.has(l.id))}`}
                        >
                          <PinButton itemId={l.id} label={l.name} />
                          <span className="text-ink-800">{l.name}</span>
                          <span className="ml-auto tnum font-medium text-ink-900">
                            {last.display ?? last.value}
                          </span>
                          <span className="w-24 shrink-0 text-right font-mono tnum text-2xs text-ink-400">
                            {l.referenceRange}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </Disclosure>
              </div>
            </div>
          </section>
        </div>

        {/* ---- The document ----------------------------------------------
            White against the workbench, because the note is the one thing on
            this screen that becomes a permanent record. Everything to its left
            is evidence you consult; this is the artefact you produce. */}
        <aside
          ref={noteRef}
          aria-label="Today's visit note"
          className="shrink-0 border-ink-200 bg-white px-5 py-4 lg:w-[420px] lg:overflow-y-auto lg:border-l xl:w-[460px]"
        >
          <VisitNotePanel note={currentNote} />
        </aside>
      </div>
    </div>
  )
}
