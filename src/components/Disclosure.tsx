import { useId, useState } from 'react'

/**
 * A collapsed section of the chart.
 *
 * This is the component that keeps the brief's promise: nothing is deleted, it
 * is just not shouting. Two details matter more than they look:
 *
 * - The summary line carries a count and, where useful, a one-line state
 *   ("all in range", "2 flagged"). A disclosure whose header is only a noun
 *   forces you to open it to learn whether opening it was worth it.
 * - It is a real <button> with aria-expanded, not a div with a click handler,
 *   so keyboard and screen-reader users get the same affordance.
 */

interface Props {
  title: string
  count?: number
  /** Short state summary shown in the closed header — the "worth opening?" cue. */
  hint?: string
  /** Draw attention to the header without opening it. */
  tone?: 'default' | 'attn'
  defaultOpen?: boolean
  /**
   * Force open regardless of what the user last did, for search.
   *
   * A search that reports "3 matches" and leaves two of them inside collapsed
   * sections has not found anything — it has told you something exists and
   * made you go looking. When this is true the section opens and its toggle is
   * suppressed, because a control that snaps back the moment you use it is
   * worse than no control.
   */
  forceOpen?: boolean
  children: React.ReactNode
}

export default function Disclosure({
  title,
  count,
  hint,
  tone = 'default',
  defaultOpen = false,
  forceOpen = false,
  children,
}: Props) {
  const [userOpen, setUserOpen] = useState(defaultOpen)
  const open = forceOpen || userOpen
  const id = useId()

  return (
    <section className="rounded-lg border border-ink-200 bg-white">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          disabled={forceOpen}
          onClick={() => setUserOpen((o) => !o)}
          className="flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-ink-50 rounded-lg disabled:hover:bg-transparent"
        >
          <svg
            aria-hidden="true"
            width="10"
            height="10"
            viewBox="0 0 10 10"
            className={`shrink-0 text-ink-400 transition-transform duration-150 ${
              open ? 'rotate-90' : ''
            }`}
          >
            <path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-xs font-semibold text-ink-800">{title}</span>
          {count !== undefined && (
            <span className="tnum text-2xs text-ink-400">{count}</span>
          )}
          {hint && (
            <span
              className={`ml-auto text-2xs ${
                tone === 'attn' ? 'text-attn-700 font-medium' : 'text-ink-500'
              }`}
            >
              {hint}
            </span>
          )}
        </button>
      </h3>
      {open && (
        <div id={id} className="border-t border-ink-100 px-3 py-3">
          {children}
        </div>
      )}
    </section>
  )
}
