# CLAUDE.md

Chart portal prototype for the Concordare Trials take-home. See
[README.md](./README.md) for what it is and
[DECISIONS.md](./DECISIONS.md) for why it is that way.

## Current state: a complete, working portal

The app is built. It is a two-role clinical chart portal for one patient
(Jordan Reyes), rebuilt from scratch after an earlier design was stripped back
to zero — this time with every visual decision made deliberately, one at a time.

**Three addresses, via hash routing in `App.tsx`:**

- **`/` — the product.** `TopNav` (COSIGN wordmark, Home/Inbox, role switch) →
  `PatientHeader` → `ChartBody` (a ranked chart as a balanced 3-column masonry).
  A **note dock** floats bottom-right (both roles); an **audit dock** floats
  bottom-left (physician only). Each opens a full-height slide-over.
- **`#/design` — the design reference.** `Reference()` — the design system and
  every component in isolation, §00–§13. A build artifact, not the product.
- **`#/decisions` — the decision log.** `DECISIONS.md` rendered in the design
  system.

All five of the brief's must-work interactions plus the audit trail are built:
two roles on one chart, restricted content (the requestable HCV result + the
invisible-to-PA confidential note), the note co-sign lifecycle, access →
grant → countdown → designed expiry, and the physician audit trail.

**Architecture.** Logic lives in `data/`, `state/session.tsx`, `lib/` and is
layout-agnostic — `significance` lives in the data, so re-ranking and re-styling
never touch logic. The UI is (deliberately) one big `App.tsx`; components get
extracted to files later. The old stripped design is at git `f84d22b`.

## Design system

**Built from scratch with RJ, in code — there is no Figma and no `src/ui-kit/`
(that was deleted in the strip).** The tokens live in `src/index.css` under
`@theme`, and the "Decisions so far" log is a comment block at the top of that
same file. `#/design` renders the whole system live.

- **One typeface — Host Grotesk** (Google Fonts, imported at the top of
  `index.css`). Names, body, labels and identifiers are all set in it,
  differentiated by size, weight and tabular figures rather than by switching
  faces. **Clinical values stay in the sans face with tabular figures** —
  `146/92` is a measurement a clinician reads under pressure, not an identifier
  to hand to a mono face. (This supersedes the old three-face rule.)
- **Warm palette.** White canvas; warm near-black ink `#1c1917` with a warm-grey
  family (`ink-soft`/`ink-muted`/`ink-faint`, `hairline`, `fill`); deep-teal
  accent; vibrant green/amber/red **status as accents, not blasts** (a dot, a
  mark, coloured text, a thin fill). Colour is earned.
- **One radius — 16px** on everything, plus `pill` (999) for fully-round things.
  **One space scale**, base 4px.
- **Separating lines break at both ends** — dividers are inset ~16px from the
  card/panel edges (`RowSeam`), never edge-to-edge.
- **Locked = neutral grey, no hue**, disambiguated by a lock mark. *Exceptions,
  earned:* the Safety block shouts (danger ground + red eyebrow), and the
  stable/neutral trend state reads as a washed sky-blue.

**Any pane narrower than the window uses container queries, not viewport
breakpoints** — a pane that is the window minus a rail minus a panel had `xl:`
firing on a column that was never xl-wide, and its contents wrapped. Mark the
pane `@container` and size children with `@2xl:` / `@3xl:`.

## Designing from here

**Deliberate constraint: no reference-gathering.** This was designed without
looking at existing EHRs, so it reads as an outsider's take rather than a copy
of Epic's habits. Be an outsider on *structure*; stay an insider on *notation* —
`146/92`, tabular figures, units after values. Breaking those reads as naive,
not fresh.

**Design decisions are RJ's to make.** Offer options and a recommendation; do
not settle a layout, a hierarchy, or a screen's contents unilaterally because it
seems obvious. The whole thing was co-built one decision at a time, and the
decision log (`DECISIONS.md`, D1–D23) is the record of that — keep it current,
including decisions to *cut* things (pinning, D21; the PA audit tab, D17).

## Early design history — reference only

The first pass (git `f84d22b`) was stripped because too much had been decided by
the tool rather than by RJ. Its component files may still be on disk, unrendered.
They are for *recovering* reasoning, not a default to return to — several of its
arguments were re-derived independently in the rebuild (the Inbox as a real
place, the note as the reason the PA opened the screen), and some were
consciously left out (the two-pane layout, the left rail, Home). Ask before
reusing one.
