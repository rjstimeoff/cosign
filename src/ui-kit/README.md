# ui-kit

The visual language and the liquid glass text box, lifted out of **idle** so they
can be reused in another project.

Self-contained. No dependencies, no build step, no install. Copy the folder,
import two CSS files, and you have the look. The React component is optional.

## See it first

```bash
open demo.html
```

Plain HTML and CSS, so it runs straight off the filesystem with nothing
installed. It shows the glass box (empty, live, and over a busy ground), the
palette, the status ink, the three typefaces, and a switcher for the accent
pair. If this page looks right after you copy the folder, the kit is intact.

## Install

1. Copy `ui-kit/` into your project. Anywhere. `src/ui-kit/` is a fine home.
2. Copy `logo.png` and `favicon.png` into wherever you serve static assets
   (`public/` in Vite and Next).
3. Import the CSS once, at your app root, before your own styles:

```ts
import './ui-kit/tokens.css'
import './ui-kit/glass-input.css'
```

4. Use it:

```tsx
import { GlassInput } from './ui-kit/GlassInput'

<GlassInput
  onSubmit={(text) => console.log(text)}
  placeholder="Ask anything…"
  hint="Enter to send, Shift+Enter for a new line."
/>
```

That is the whole integration. Fonts come from Google Fonts via an `@import` at
the top of `tokens.css`, so there are no font files to move and nothing to
configure.

## The one decision: the accent pair

`--anchor` and `--partner` are a **pair, not two separate accents.**

The glass bezel has a specular that travels around it on a loop, and it
disperses on the way through, the way real glass splits light: leading fringe is
`--partner`, white core, trailing fringe is `--anchor`. That is the only reason
there are two of them.

They default to graphite, so an unconfigured project renders an honest
monochrome rim instead of borrowing someone else's brand color. To make it a
prism, override them anywhere:

```css
:root {
  --anchor: #b4593c;   /* terracotta */
  --partner: #4a6b86;  /* payne's grey */
}
```

Pick colors that read as **one light dispersed**, not as a brand and its
complement. Warm and cool on opposite sides of a neutral is the shape that
works. Try a few in `demo.html` before you commit.

## What is in here

| File | What it is |
| --- | --- |
| `tokens.css` | The visual language. Palette, three typefaces, radius constants, shadows, status ink. Two sections: TOKENS (required) and BASE (optional resets, delete if it fights yours). |
| `glass-input.css` | The glass box. Bezel, traveling specular, bloom, the springing field, the send button. |
| `GlassInput.tsx` | React wrapper. Owns only the auto-grow measurement, which is the one thing CSS cannot do. About 70 lines, React is the only import. |
| `Mark.tsx` | The logo, as a sized `<img>`. |
| `logo.png`, `favicon.png` | The artwork. |
| `demo.html` | Standalone preview, no build. |

## Things worth knowing

**`backdrop-filter` is dormant on white.** The blur and saturate are real, but a
plain white ground has nothing behind it to refract, so all you see is the
bezel. Put the box over an image, a gradient, or scrolling content and it
switches on. You may get more of the effect in the new project than idle ever
showed. `demo.html` has both versions side by side.

**Layout assumptions.** `.glass-input` centers itself with `max-width:
var(--column, 860px)`. If your parent is a flex column, add `flex: 0 0 auto` to
`.glass-input-wrap` so the column never squeezes the box.

**Reduced motion is handled.** A perpetual shimmer is exactly what
`prefers-reduced-motion` is asking you to stop, so the rake and the bloom both
switch off, and the specular hides rather than freezing mid-sweep.

**Do not put a reflowing element above the box.** The original parked a model
picker there at a fixed width, deliberately. Anything that changes width up
there changes the field's width, which moves the text's wrap point, which
changes whether it should have reflowed. There is no stable answer, so the box
can only jump.

## The rules the look came from

Worth keeping if you want new screens to match rather than drift.

- **Color is earned.** The palette is almost entirely grayscale on purpose. A
  hue has to mean something: the accent pair means "who is speaking", status ink
  means "what happened". Nothing gets color for decoration.
- **Three faces, three jobs.** `--sans` for chrome and body. `--mono` is "the
  metal", every raw value the machine owns: IDs, emails, phone numbers,
  filenames, code. `--serif` is display only. Never let the prose face set a
  filename.
- **Radius is a constant, never a ratio.** `--r-pill: 28px` is a true pill at
  56px tall and relaxes into a rounded rect as the box grows. The pill is not a
  state you design, it is what 28px looks like at that height.
- **Borderless.** Separation comes from whitespace and hairlines, almost never
  from a box. A stroke reads as a form field, not as speech. If you find
  yourself reaching for a bordered card, reach for air and a hairline instead.
- **One measure.** Content and input share a left and a right edge, so they read
  as one document instead of two grids. That is what `--column` is for.

## Provenance

Extracted 2026-07-31 from `idle` (commit `c5668b9`), where it was
`src/index.css` and `src/components/Composer.tsx`. Renamed for reuse:
`.composer` is now `.glass-input`, `.composer.live` is now `.glass-input.is-live`,
`.send` is now `.glass-input-send`, and the `@keyframes` are namespaced
`glass-rake` and `glass-bloom`. The model picker that sat above the box was
dropped, since it only made sense in a multi-model chat app.
