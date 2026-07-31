import type { LabPoint } from '../data/types'

/**
 * A trend, drawn small.
 *
 * Design notes:
 *
 * - The reference band is shaded rather than drawn as a line. A clinician needs
 *   "is it in range" answered pre-attentively; a boundary line makes you compare
 *   two positions, a band makes you compare a position to a region.
 * - The most recent point is the only one marked. Sparklines that dot every
 *   sample read as a chart and invite study; this one has to read as a shape.
 * - The line is coloured by *valence*, not direction. Falling LDL and rising
 *   A1c are both "bad up" / "good down" in different directions — colouring by
 *   direction would make a statin success look like a diabetes failure.
 */

interface Props {
  points: LabPoint[]
  refLow?: number
  refHigh?: number
  valence: 'improving' | 'worsening' | 'neutral'
  width?: number
  height?: number
  label: string
}

const STROKE = {
  improving: 'var(--color-good-600)',
  worsening: 'var(--color-attn-600)',
  neutral: 'var(--color-ink-400)',
}

export default function Sparkline({
  points,
  refLow,
  refHigh,
  valence,
  width = 132,
  height = 36,
  label,
}: Props) {
  if (points.length < 2) return null

  const values = points.map((p) => p.value)

  // Pad the domain so the line never touches the edge, and always include the
  // reference bounds so "in range" is spatially truthful rather than relative
  // to whatever happened to be measured.
  const candidates = [...values]
  if (refLow !== undefined) candidates.push(refLow)
  if (refHigh !== undefined) candidates.push(refHigh)
  const rawMin = Math.min(...candidates)
  const rawMax = Math.max(...candidates)
  const pad = (rawMax - rawMin) * 0.18 || 1
  const min = rawMin - pad
  const max = rawMax + pad

  const x = (i: number) => (i / (points.length - 1)) * (width - 8) + 4
  const y = (v: number) => height - 4 - ((v - min) / (max - min)) * (height - 8)

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.value)}`).join(' ')
  const last = points[points.length - 1]

  // Reference band, clamped to the drawing area.
  const bandTop = refHigh !== undefined ? y(refHigh) : 0
  const bandBottom = refLow !== undefined ? y(refLow) : height
  const bandY = Math.max(0, Math.min(bandTop, bandBottom))
  const bandH = Math.min(height, Math.abs(bandBottom - bandTop)) || 0

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="overflow-visible"
    >
      {(refLow !== undefined || refHigh !== undefined) && bandH > 0 && (
        <rect
          x={0}
          y={bandY}
          width={width}
          height={bandH}
          fill="var(--color-ink-100)"
          rx={2}
        />
      )}
      <path
        d={path}
        fill="none"
        stroke={STROKE[valence]}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={x(points.length - 1)}
        cy={y(last.value)}
        r={3}
        fill={STROKE[valence]}
        stroke="white"
        strokeWidth={1.5}
      />
    </svg>
  )
}
