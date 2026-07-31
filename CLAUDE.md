# CLAUDE.md

Chart portal prototype for the Concordare Trials take-home. See
[README.md](./README.md) for what it is and
[DECISIONS.md](./DECISIONS.md) for why it is that way.

## Current state: blank on purpose

**The app renders nothing.** `App.tsx` is an empty `SessionProvider` over a
white page. This is deliberate, not broken.

RJ took the visual design back to zero because too much of it had been decided
by Claude rather than by RJ. **Do not rebuild it.** Do not "restore" the shell,
the two-pane chart, Home, or the rail because they are mentioned below or
because the files are still on disk. Build only what is asked for, when it is
asked for.

- **[FUNCTIONALITY.md](./FUNCTIONALITY.md) is the working document.** It lists
  every feature, the file holding its logic, and the invariants a new design
  has to keep. Read it before adding any UI.
- **Logic is intact and layout-agnostic.** `data/`, `state/`, `lib/` were not
  touched by the strip. `significance` lives in the data, so re-ranking and
  re-styling never touch logic.
- **The old design is at git `f84d22b`**, and its component files are still on
  disk but unrendered. Both are for *recovering* a decision, not a default to
  return to. Ask before reusing one.

The one surviving visual decision is the white canvas (`--color-bg`).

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

**Any pane narrower than the window uses container queries, not viewport
breakpoints.** Learned the hard way: a pane that was the window minus a rail
minus a side panel — roughly 840px on a 1536px screen — had `xl:` firing on a
column that was never xl-wide, and its contents wrapped. Mark the pane
`@container` and size its children with `@2xl:` / `@3xl:`. This applies to any
multi-column layout, whatever gets built.

## Designing from here

**Deliberate constraint: no reference-gathering.** RJ chose to design this
without looking at existing EHRs, so the result reads as an outsider's take
rather than a copy of Epic's habits. Be an outsider on *structure*; stay an
insider on *notation* — `146/92`, tabular figures, units after values. Breaking
those reads as naive, not fresh.

Design decisions are RJ's to make. Offer options and a recommendation; do not
settle a layout, a hierarchy, or a screen's contents unilaterally because it
seems obvious.

### Open questions

- **Safety flags vs. the kit.** The kit's `--bad` and `--warn` are muted by
  design. The allergy conflict may be the one place the app should shout. Test
  it rather than assume.
- **Activity's scope.** Its content is one patient's log. If it ever becomes a
  top-level destination again, that position claims practice-wide and the two
  disagree — either make it genuinely cross-patient (needs invented data) or
  keep it inside the chart.

---

## Reference only — the design that was stripped

Everything below describes the version at git `f84d22b`. It is recorded so the
*reasoning* is not lost, **not as a plan and not as a default.** Several of
these are good arguments; none of them are decisions any more. Do not implement
one because it appears here.

- **Two-pane chart inside an app frame.** A left rail held the product; the
  chart was evidence left, visit note right, both live. It existed because the
  note — the reason the PA opened the screen — had been sitting six sections
  down a long page.
- **The exoskeleton.** The chart as a screen you enter from a schedule, rather
  than the whole app. The role switcher sat at the rail's foot, on the argument
  that "who am I" is account chrome and should not share a bar with "who am I
  looking at".
- **Inbox as a place.** "What is blocked on me" is not a property of whichever
  chart happens to be open, so the co-sign and access queues became a
  destination with a badge. Both roles had one, and they were not mirror
  images: the physician's a work queue, the PA's a status board.
- **A standing bar** carrying who / why they are here / what is blocking.
- **Home over a bare schedule.** A schedule is a queue and can only say who is
  next; Home said where you stand. Its "Waiting on you" section held debts
  only — never findings — because a note Sam owes and a safety conflict are
  different kinds of thing and one heading cannot cover both. Findings rode on
  the schedule row of the patient they described.
- **Two searches, two verbs.** A navigation field (go somewhere) and a
  find-in-record field (locate here), kept separate on the grounds that a
  navigation field which re-scopes to the open chart can no longer reach a
  different patient. Chart search dimmed rather than filtered.
- **Rejected then, and the reasoning still holds:** fake messages in the Inbox
  would bury real decisions under invented ones.

Two of these are not really visual and are recorded as invariants in
`FUNCTIONALITY.md` rather than here: **pinning** (§9) and the **derivation of
safety flags from one source** (§4).
