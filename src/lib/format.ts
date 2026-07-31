const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

/**
 * `2026-07-24` → `24 Jul 2026`
 *
 * Tolerates a full ISO timestamp as well as a bare date. It did not, and the
 * failure was silent in the worst way: `'2026-07-31T15:59:04Z'.split('-')`
 * yields `31T15:59:04Z` for the day, which `Number` turns into `NaN`, which
 * renders as the plausible-looking `NaN Jul 2026`. Anything in this app that
 * records *when something happened* stores a timestamp rather than a date, so
 * every such caller was one keystroke from a broken date.
 */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** `2026-07-24` → `Jul 2026` — for axis labels and "since" phrases. */
export function formatMonth(iso: string): string {
  const [y, m] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

/** `2026-07-31T09:41:00` → `31 Jul, 9:41 AM` */
export function formatDateTime(iso: string): string {
  const dt = new Date(iso)
  const h = dt.getHours()
  const mins = String(dt.getMinutes()).padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${dt.getDate()} ${MONTHS[dt.getMonth()]}, ${h12}:${mins} ${ampm}`
}

/**
 * Signed change, formatted to the same precision as the values themselves.
 * `+0.7`, `-30`, `+0.14`. The sign is always shown — an unsigned delta makes
 * the reader do a comparison the number should have already done for them.
 */
export function formatDelta(from: number, to: number): string {
  const diff = to - from
  const decimals = Math.max(decimalsOf(from), decimalsOf(to))
  const abs = Math.abs(diff).toFixed(decimals)
  return `${diff >= 0 ? '+' : '−'}${abs}`
}

/**
 * Renders a value at the precision the *series* uses, not the precision
 * JavaScript happens to keep.
 *
 * Potassium 5.0 stringifies to "5", which reads as a different measurement
 * from the 4.1 / 4.3 / 4.5 above it — the eye sees a category change where
 * there is only a trailing zero. Lab values carry significant figures and the
 * display has to respect them.
 */
export function formatValue(value: number, series: number[]): string {
  const decimals = Math.max(...series.map(decimalsOf))
  return value.toFixed(decimals)
}

function decimalsOf(n: number): number {
  const s = String(n)
  const dot = s.indexOf('.')
  return dot === -1 ? 0 : s.length - dot - 1
}

/** Milliseconds → `12:04` or `0:47`. Used by the access countdown. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
