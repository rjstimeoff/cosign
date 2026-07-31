import { useEffect, useRef, useState } from 'react'

// The liquid glass text box. React and glass-input.css, nothing else.
//
// The CSS owns the look and the rake/bloom motion. This file owns one thing the
// CSS cannot do: measuring the content so the box springs open to fit it.
//
// If you want a slot above the box (the original parked a model picker there on
// the same left edge as the text), render it yourself above <GlassInput/>. Keep
// it a fixed width. Anything that reflows up there changes the field's width,
// which moves the wrap point, which changes whether it should have reflowed. No
// stable answer exists, so the box could only ever jump.

const SPRING = 'cubic-bezier(0.34, 1.56, 0.64, 1)'
const SETTLE = 'cubic-bezier(0.4, 0, 0.2, 1)'

export function GlassInput({
  onSubmit,
  placeholder = 'Message…',
  ariaLabel = 'Message',
  hint,
  maxHeight = 200,
  autoFocus = true,
  disabled = false,
}: {
  onSubmit: (text: string) => void
  placeholder?: string
  ariaLabel?: string
  hint?: string
  maxHeight?: number
  autoFocus?: boolean
  disabled?: boolean
}) {
  const [value, setValue] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)

  // Auto-grow to fit, one line at a time, until we hit the cap and scroll.
  //
  // The measure is a two-step on purpose. `height:auto` is what tells us the
  // height we want, but it is also not animatable: leave it applied and the
  // transition has nothing to interpolate from and snaps. So we read the
  // target, put the old height back, force a layout flush so the browser
  // commits to it, and only then set the new one. Reading scrollHeight flushes
  // layout but never paints, so none of this is visible.
  useEffect(() => {
    const ta = taRef.current
    if (!ta) return

    const from = ta.style.height
    ta.style.height = 'auto'
    const to = Math.min(ta.scrollHeight, maxHeight)
    ta.style.height = from
    void ta.offsetHeight

    // Overshoot and settle back on the way up: the box springs open. Never on
    // the way down, where undershooting would clip the text against the field's
    // own bottom edge and flash a scrollbar. Things that grow bounce, things
    // that shrink just settle.
    ta.style.transitionTimingFunction = to > (parseFloat(from) || 0) ? SPRING : SETTLE

    // Below the cap the box grows to fit, so there is nothing to scroll. But
    // mid-spring the field is briefly shorter than the text it already holds,
    // and `auto` flashes a scrollbar for those frames. Let the text be revealed
    // by the growing box instead. At the cap the scrollbar is real, so allow it.
    ta.style.overflowY = to >= maxHeight ? 'auto' : 'hidden'
    ta.style.height = to + 'px'
  }, [value, maxHeight])

  const submit = () => {
    const v = value.trim()
    if (!v || disabled) return
    onSubmit(v)
    setValue('')
  }

  return (
    <div className="glass-input-wrap">
      {/* `is-live` latches on the empty to typing edge, so the bloom fires once
          when you start rather than on every keystroke. */}
      <div className={value.length > 0 ? 'glass-input is-live' : 'glass-input'}>
        <textarea
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          autoFocus={autoFocus}
          disabled={disabled}
          style={{ maxHeight }}
        />
        <button
          className="glass-input-send"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label="Send"
        >
          ↑
        </button>
      </div>

      {hint ? <div className="glass-input-hint">{hint}</div> : null}
    </div>
  )
}
