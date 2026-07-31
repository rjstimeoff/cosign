import { useEffect, useRef } from 'react'

/**
 * Minimal accessible modal.
 *
 * Focus moves in on open and returns to the trigger on close, Escape
 * dismisses, and the surface is labelled. Tab is loosely trapped by looping
 * focus within the panel — enough for a prototype, and it means keyboard users
 * can actually complete the access-request flow, which is the flow the brief
 * cares most about.
 */

interface Props {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
  tone?: 'default' | 'gate'
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  tone = 'default',
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const restoreRef = useRef<HTMLElement | null>(null)

  /*
    onClose is almost always an inline arrow function at the call site, so it
    is a new value on every render. Depending on it here would tear down and
    re-run this effect on every keystroke — which re-focuses the first element
    in the panel and makes the textarea impossible to type more than one
    character into. Holding it in a ref keeps the handler current while the
    effect stays keyed to `open` alone.
  */
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    restoreRef.current = document.activeElement as HTMLElement

    const panel = panelRef.current
    const focusable = panel?.querySelector<HTMLElement>(
      'input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])',
    )
    focusable?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'input, textarea, select, button, [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.hasAttribute('disabled'))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      restoreRef.current?.focus()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink-950/40 motion-safe:animate-[fadeIn_120ms_ease-out]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby={description ? 'modal-desc' : undefined}
        className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl motion-safe:animate-[popIn_140ms_cubic-bezier(0.2,0.9,0.3,1)]"
      >
        <div
          className={`rounded-t-xl px-4 py-3 ${
            tone === 'gate' ? 'bg-gate-50 border-b border-gate-100' : 'border-b border-ink-100'
          }`}
        >
          <h2 id="modal-title" className="text-base font-semibold text-ink-950">
            {title}
          </h2>
          {description && (
            <p id="modal-desc" className="mt-0.5 text-xs text-ink-600">
              {description}
            </p>
          )}
        </div>
        <div className="px-4 py-3">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-ink-100 px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
