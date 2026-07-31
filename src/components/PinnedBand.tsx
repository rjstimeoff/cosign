import { useState } from 'react'
import { PIN_SOFT_LIMIT, resolvePin } from '../lib/pins'
import type { PinnedThing } from '../lib/pins'
import { formatDate, formatDateTime } from '../lib/format'
import { useSession } from '../state/session'
import PinButton from './PinButton'
import TrendCard from './TrendCard'

/**
 * What this clinic decided matters about this patient, above what the data
 * decided on its own.
 *
 * The band only exists when something is in it. An empty "Pinned" heading would
 * be a permanent invitation to tidy, and the chart's default state should be
 * the ranked one — the automatic ranking is the product, and pinning is the
 * escape hatch for what it cannot know.
 *
 * Each card carries who pinned it and when, because a pin here is shared. The
 * optional reason is editable in place by either role: it is a note between
 * colleagues about the chart, not an author's field.
 */
export default function PinnedBand({ pinnedIds }: { pinnedIds: string[] }) {
  const things = pinnedIds
    .map((id) => resolvePin(id))
    .filter((t): t is PinnedThing => Boolean(t))

  if (things.length === 0) return null

  const over = things.length > PIN_SOFT_LIMIT

  return (
    <section aria-labelledby="pinned-heading" className="mb-5">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h2
          id="pinned-heading"
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-700"
        >
          <svg
            aria-hidden="true"
            width="12"
            height="12"
            viewBox="0 0 14 14"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
            className="text-link-600"
          >
            <path d="M5.2 1.8h3.6l-.5 3.2 2 1.9v1.2H3.7V6.9l2-1.9z" />
            <path d="M7 8.1v4.1" strokeLinecap="round" />
          </svg>
          Pinned to this chart
        </h2>
        <p className="text-2xs text-ink-500">
          Put here by a clinician, not by the ranking.
        </p>

        {/* Stated, not enforced. A hard cap would be the app telling a
            clinician their judgment is wrong, which nothing else here does. */}
        {over && (
          <p className="ml-auto text-2xs text-warn">
            {things.length} pinned — the more that is pinned, the less pinning
            says.
          </p>
        )}
      </div>

      <div className="grid gap-3 @xl:grid-cols-2 @3xl:grid-cols-3">
        {things.map((t) => (
          <PinnedCard key={t.id} thing={t} />
        ))}
      </div>
    </section>
  )
}

function PinnedCard({ thing }: { thing: PinnedThing }) {
  const { pinFor, annotatePin } = useSession()
  const pin = pinFor(thing.id)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(pin?.reason ?? '')

  if (!pin) return null

  const save = () => {
    annotatePin(thing.id, draft.trim())
    setEditing(false)
  }

  return (
    <div className="flex flex-col rounded-lg bg-white ring-1 ring-link-600/25">
      {thing.kind === 'trend' ? (
        <TrendCard lab={thing.lab} />
      ) : (
        <FactCard thing={thing} />
      )}

      <div className="mt-auto border-t border-ink-100 px-3 py-1.5">
        <p className="text-2xs text-ink-500">
          Pinned by {pin.pinnedBy} ·{' '}
          <span className="font-mono tnum">{formatDateTime(pin.pinnedAt)}</span>
        </p>

        {editing ? (
          <div className="mt-1 flex items-center gap-1.5">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') save()
                if (e.key === 'Escape') setEditing(false)
              }}
              placeholder="Why does this matter for Jordan?"
              className="min-w-0 flex-1 rounded border border-ink-200 px-1.5 py-0.5 text-2xs placeholder:text-ink-400"
            />
            <button
              type="button"
              onClick={save}
              className="shrink-0 rounded bg-ink-800 px-2 py-0.5 text-2xs font-medium text-white"
            >
              Save
            </button>
          </div>
        ) : pin.reason ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-0.5 block w-full text-left text-2xs italic leading-snug text-ink-700 hover:text-ink-900"
          >
            “{pin.reason}”
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="mt-0.5 text-2xs font-medium text-link-600 hover:text-link-700"
          >
            Add a reason
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Everything that is not a trend.
 *
 * A pinned medication has no sparkline, no delta and no reference range, so it
 * cannot borrow the trend card. What it shares is the shape of the first two
 * rows — what this is, then the one value that matters — because that is the
 * shape the eye has already learned from the cards beside it.
 */
function FactCard({ thing }: { thing: Exclude<PinnedThing, { kind: 'trend' }> }) {
  const { title, kicker, value, detail } = describe(thing)

  return (
    <div className="group flex flex-col gap-2 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-ink-700">{title}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-2xs uppercase tracking-wide text-ink-400">
            {kicker}
          </span>
          {/* Unpin from the card itself. Without this the only way to undo a
              pin is to go and find the row it came from — and since roster
              items stay in place rather than moving, that row is exactly where
              you were not looking. */}
          <PinButton itemId={thing.id} label={title} />
        </span>
      </div>
      {value && (
        <p className="text-base font-semibold leading-none text-ink-950">
          {value}
        </p>
      )}
      {detail && (
        <p className="text-xs leading-snug text-ink-600">{detail}</p>
      )}
    </div>
  )
}

function describe(thing: Exclude<PinnedThing, { kind: 'trend' }>): {
  title: string
  kicker: string
  value?: string
  detail?: string
} {
  switch (thing.kind) {
    case 'problem':
      return {
        title: thing.problem.name,
        kicker: 'Problem',
        value: thing.problem.icd10,
        detail: thing.problem.note,
      }
    case 'medication':
      return {
        title: thing.med.name,
        kicker: 'Medication',
        value: `${thing.med.dose} · ${thing.med.frequency}`,
        detail:
          thing.med.flags?.[0]?.detail ??
          `For ${thing.med.treats}. Started ${formatDate(thing.med.startedDate)}.`,
      }
    case 'imaging':
      return {
        title: thing.study.name,
        kicker: thing.study.modality,
        value: formatDate(thing.study.date),
        detail: thing.study.impression,
      }
    case 'referral':
      return {
        title: thing.referral.specialty,
        kicker: 'Referral',
        value: thing.referral.status.replace('-', ' '),
        detail: `${thing.referral.reason} · requested ${formatDate(thing.referral.requestedDate)}`,
      }
    case 'immunization':
      return {
        title: thing.immunization.name,
        kicker: 'Immunization',
        value: formatDate(thing.immunization.date),
        detail: thing.immunization.status.replace('-', ' '),
      }
  }
}
