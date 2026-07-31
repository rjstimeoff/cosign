import { useSession } from '../state/session'

/**
 * Pin, unpin. One control, both directions.
 *
 * Quiet until you want it: the outline sits at low opacity and comes up on
 * hover or focus, so a chart nobody is customising does not look like a
 * settings screen. Once something *is* pinned the mark stays solid at full
 * strength for everyone, because a pin is a shared clinical act and hiding
 * another clinician's judgment behind a hover state would defeat it.
 *
 * Deliberately not a star. A star means "favourite", which is a preference; a
 * pin means "I put this here", which is what actually happened.
 */
export default function PinButton({
  itemId,
  label,
  className = '',
}: {
  itemId: string
  label: string
  className?: string
}) {
  const { isPinned, pinItem, unpinItem } = useSession()
  const pinned = isPinned(itemId)

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        if (pinned) unpinItem(itemId, label)
        else pinItem(itemId, label)
      }}
      aria-pressed={pinned}
      title={pinned ? `Unpin ${label}` : `Pin ${label} to the top of the chart`}
      aria-label={
        pinned ? `Unpin ${label}` : `Pin ${label} to the top of the chart`
      }
      className={`shrink-0 rounded p-0.5 transition-all ${
        pinned
          ? 'text-link-600 opacity-100'
          : 'text-ink-400 opacity-0 hover:text-ink-700 focus-visible:opacity-100 group-hover:opacity-100'
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        width="13"
        height="13"
        viewBox="0 0 14 14"
        fill={pinned ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5.2 1.8h3.6l-.5 3.2 2 1.9v1.2H3.7V6.9l2-1.9z" />
        <path d="M7 8.1v4.1" />
      </svg>
    </button>
  )
}
