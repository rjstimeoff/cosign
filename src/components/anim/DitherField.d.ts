// Ambient types for the vendored DitherField.jsx (plain JS, ships no types).
// This declaration file leaves the source untouched.
import type { CSSProperties, ReactElement } from 'react'

declare function DitherField(props: {
  /** Data series; the field's crest traces it. Omit for a flat ambient field. */
  points?: number[]
  /**
   * Lower series (same length as `points`). When given, the field fills the
   * BAND between `lower` and `points` instead of from the ground to one crest —
   * used for blood pressure (systolic = points, diastolic = lower). Both share
   * one scale so the gap is the real reading gap.
   */
  lower?: number[]
  /**
   * Fill the whole box with an even texture instead of shaping a crest — the
   * outline is imposed externally (e.g. a CSS clip to the BP ribbon between the
   * systolic and diastolic lines). Ignores `points` / `lower` / `amplitude`.
   */
  fill?: boolean
  /**
   * Named silhouette the field forms from its own density — dense in the core,
   * dithering out at the outline (not a hard clip). 'heart' uses the implicit
   * heart curve; used for the blood-pressure row mark.
   */
  shape?: 'heart'
  /** Lattice pitch in px (default 5). Smaller = finer dots, for small icons. */
  spacing?: number
  /** Dot square size in px (default 2.6). Pair with `spacing` for fine icons. */
  dot?: number
  /** Dither colour ramp, pale crest → deep base. Defaults to the amber ramp. */
  palette?: string[]
  /** Scales the crest's deviation from mid-height (1 = full, ~0.2 = near-flat). */
  amplitude?: number
  /** Animation-clock multiplier (1 = normal). Changes ramp smoothly, no jump. */
  speed?: number
  className?: string
  style?: CSSProperties
}): ReactElement

export default DitherField
