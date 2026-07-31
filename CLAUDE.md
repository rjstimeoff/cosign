# CLAUDE.md

Chart portal prototype for the Concordare Trials take-home. See
[README.md](./README.md) for what it is and
[DECISIONS.md](./DECISIONS.md) for why it is that way.

## Design system

The visual language lives in [`src/ui-kit/`](./src/ui-kit/README.md).

**Read `src/ui-kit/README.md` before writing any UI.** It defines the palette,
the three typefaces and what each is for, radius and shadow constants, status
ink, and the rules the look came from — colour is earned, borderless, one
measure, radius is a constant not a ratio. New screens should match it rather
than drift.

`src/ui-kit/demo.html` is a standalone preview of the kit. Open it to check the
kit still renders correctly after changes.

The kit is wired in at `src/main.tsx` — `tokens.css` loads before `index.css`,
which maps Tailwind's `font-sans` / `font-mono` / `font-serif` and the radius
scale onto the kit's variables. **Inter, EB Garamond and Geist Mono only reach
the app through that import.** It was missing for the whole first pass and the
app silently rendered in system-ui, which is the sort of thing that looks like
a styling opinion rather than a bug. If the type ever looks generic, check that
import first.

Face assignments, and the one deliberate departure: `--serif` is display only
(patient name, page titles, the masthead). `--mono` is the metal — MRNs,
ICD-10, reference ranges, timestamps. **Clinical values stay in `--sans` with
tabular figures**, against the kit's instinct to give numbers to the mono face:
`146/92` is a measurement a clinician reads under time pressure, not an
identifier the machine owns.

**Layout inside a pane uses container queries, never viewport breakpoints.**
The chart pane is the window minus the rail minus the note — roughly 840px on a
1536px screen — so `xl:` fired on a column that was never xl-wide and the cards
inside it wrapped. `ChartView`'s left pane is an `@container`; size its children
with `@2xl:` / `@3xl:`. Any new pane needs the same treatment.

## Current phase: visual design

All five required interactions work. Functionality is done; do not rebuild it.
State, data model, access logic, and note lifecycle are layout-agnostic and
carry over unchanged — `significance` lives in the data, so re-ranking and
re-styling never touches logic.

What is being rebuilt: the views. Layout, typography, colour, density, motion.

**Deliberate constraint: no reference-gathering.** RJ chose to design this
without looking at existing EHRs, so the result reads as an outsider's take
rather than a copy of Epic's habits. Be an outsider on *structure*; stay an
insider on *notation* — `146/92`, tabular figures, units after values. Breaking
those reads as naive, not fresh.

### Settled

- **Layout shell — two panes inside an app frame.** A left rail holds the
  product (Today, Inbox, Activity, the open chart, and the account chip). The
  chart itself is evidence left, visit note right, both live. The note no
  longer sits six sections down.
- **The exoskeleton.** The chart is a screen inside a product, not the product.
  It opens from **Today**, a real schedule of eight; only Jordan's row opens,
  and the screen says so. The role switcher moved to the rail's foot, because
  "who am I" is account chrome and was previously sharing a bar with "who am I
  looking at".
- **The queue found an address.** "What is blocked on me" is not a property of
  whichever chart is open, so the co-sign and access queues left the chart and
  became **Inbox**, with a rail badge. Both roles have one and they are not
  mirror images: the physician's is a work queue, the PA's is a status board.
- **The standing bar** answers who / why they are here / what is blocking, and
  its chips link to the evidence. `safetyFlags()` in `lib/derive.ts` is the one
  source the bar and the banner share — they used to disagree on the count.
- **Pinning (D21).** A clinician can promote any measurement above the
  automatic ranking. Pins are shared, attributed and audited, so the ranking
  reads as a default rather than a verdict. A pinned trend *moves* — it never
  appears twice; see `applyPins()` in `lib/derive.ts`.

### The rail

**Home replaced Today.** A schedule is a queue, and a queue can only say who is
next — landing on one every morning is what made the app feel like a conveyor
belt. Home says where you stand: greeting, **Waiting on you**, and the schedule
as a *section* with a `n of 8 seen` marker.

**"Waiting on you" holds debts only — never findings.** It first shipped as
"Blocked on you" and mixed the two: a note Sam owes (nothing moves until Sam
moves it) sat beside "2 safety conflicts", which is a *fact*, not a debt.
Nothing is waiting on Sam because Jordan is on amoxicillin. With both in one
list no heading could be accurate, which is what made the section read as
vague. Safety flags now ride on the **schedule row for the patient they
describe**, so scanning the day shows which patients are hot before you open
anything. Keep that separation — anything added here must be something that
does not happen unless this person does it.

**Two searches, two verbs — and they must not merge.** The rail field *goes
somewhere* (patients, by name / MRN / reason). The standing-bar field *finds
something here*. A navigation field that re-scoped itself to the open chart
could no longer take you to a different patient, which is the one thing it is
for; it also could not be used from muscle memory, because you would have to
look at the screen to predict what typing does. `/` focuses the chart field.

Chart search **dims, never filters**. Removing non-matches would destroy the
ranking the instant you typed a character and would make the chart briefly lie
about its own contents. Matching rows stay lit, sections containing a match
`forceOpen` — a search that reports "3 matches" and leaves them inside collapsed
sections has not found anything.

Rejected in the same pass: **fake messages in the Inbox.** Inbox means *work
blocked on you*; burying two real decisions under six invented ones would ship
the "before" state inside the "after".

Still open: **Activity's scope.** Its content is one patient's log but its rail
position claims practice-wide. Either make it genuinely cross-patient (needs
invented data) or move it into the chart beside the note. Leaning the latter.

### Open questions

- **Safety flags vs. the kit.** The kit's `--bad` and `--warn` are muted by
  design. The allergy conflict may be the one place the app should shout. Test
  it rather than assume.
- **The note pane's empty state.** Before the note is started the right pane is
  mostly air, which undersells the thing the layout was rearranged to promote.

### Known weaknesses to fix

1. Competent but characterless — reads as an internal tool, no point of view.
   The shell now has a structure; the *typography* still does not have a voice.
2. Trend cards carry the whole "findable in seconds" argument and do not look
   like the hero.
3. The expiry moment is functional, not memorable. It is the hardest thing in
   the brief and deserves real motion.
4. Density is uneven — the top breathes, "Full chart" is cramped.
5. No dark mode, no design-system page.
6. `Today` and `Inbox` are laid out plainly. They exist to establish the frame
   and have not had a design pass of their own.
