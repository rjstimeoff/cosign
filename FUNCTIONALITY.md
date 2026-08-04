# Functionality inventory

Written before the design was stripped back to bare bones, so that rebuilding
the visual layer is a **reorganisation** and never a re-implementation.

Restore point: commit `f84d22b` — the full designed prototype. `git show
f84d22b:src/views/ChartView.tsx` and friends will bring back anything wanted.

Read this in three columns:

- **Logic** — lives in `data/`, `state/`, `lib/`. Layout-agnostic. A redesign
  should not touch these files at all.
- **Affordance** — something the UI has to let a person *do*. The form is free;
  the capability is not.
- **Invariant** — a rule that made the design defensible. Breaking one is a
  design decision that needs its own justification in `DECISIONS.md`.

---

## 1. Two roles, one chart

**Logic** `state/session.tsx` — `role`, `setRole`, `actor`. `ACTOR` maps role →
display name.

**Affordance** Switch between Sam Whitfield, PA-C and Dr. Amara Osei.

**Invariants**
- The switch is a **demo affordance**, not a product feature, and is labelled
  as such. It is **not written to the audit log at all** (**D18**) — a real
  deployment authenticates a login, not a role toggle, so logging it would put
  the prototype's own scaffolding in a compliance trail.
- Everything a role can see or do derives from `role`, never from which screen
  you are on.

---

## 2. Ranked chart (the core claim)

**Logic** `lib/derive.ts` — `todaysTrends()`, `watchTrends()`, `stableLabs()`,
`applyPins()`. Ranking comes from the `significance` field authored per item in
`data/patient.ts`.

**Affordance** Three tiers of measurement, visibly different in weight:
driving-today → also-moving → everything else (reachable, quiet).

**Invariants**
- **Nothing is deleted, only ranked.** Every fact in the flat view exists in
  the ranked view. This is the whole argument.
- Tiers must differ in **size**, not only in heading. Nine equal cards is the
  flat chart with nicer cards.
- Clinical notation is insider-correct: `146/92`, tabular figures, units after
  values, precision matching the series (`5.0`, not `5`).

---

## 3. Flat chart (the control condition)

**Logic** `views/FlatChart.tsx` — same ~180 data points, no hierarchy.

**Affordance** A switch between Ranked and Flat.

**Invariants**
- It is a **case-study device, not product chrome**, and must be visually
  separated from product navigation so a reader knows which is which.
- It must stay honestly *unranked* — improving it defeats its purpose.

---

## 4. Safety conflicts, derived not authored

**Logic** `lib/derive.ts` — `allergyConflicts()` cross-references drug classes
against `allergies[].crossReactsWith`; `safetyFlags()` adds critical medication
flags not already caught.

**Affordance** Conflicts shown prominently on the chart, each stating the
conflict, the evidence, and the date.

**Invariants**
- **Derived, never hardcoded.** The chart must be able to claim it *found* the
  amoxicillin/penicillin conflict, which means any new medication would be
  checked the same way.
- **`safetyFlags()` is the single source.** The standing bar and the banner
  once disagreed on the count (1 vs 2). One function, one number.
- Renders **nothing** when there is nothing to say. No "no alerts found".
- This is the one place red is spent.

---

## 5. Restricted items — two kinds, two mechanisms

**Logic** `state/session.tsx` — `accessFor()` is the single source of truth for
"can this person see this thing". `isRestricted()`, `labelForItem()`.
`components/RestrictedItem.tsx` renders every access state.

**Affordance** The PA sees that something is withheld and what *class* of thing
it is — and nothing else.

**Invariants**
- **"1 result pending physician review", never "Hepatitis C antibody".** For a
  stigmatised serology the test name is itself the disclosure (**D8**). This is
  the decision the brief asks to be defended.
- The two restricted items are **different kinds of secret**:
  - *Result pending release* — a temporary workflow state. Renders a request
    path.
  - *Confidential note, restricted at the patient's request* — a permanent
    judgment gate. Renders **no request button at all**, and says why.
    Offering one would invite pressure the patient never consented to (**D5**).
- Restricted items **cannot be pinned**, for the same reason (**D21a**).
- The chart never lies about its own completeness.

---

## 6. Access request → grant → countdown → expiry

The hardest requirement in the brief. Four distinct states, all load-bearing.

**Logic** `state/session.tsx` — `requestAccess`, `grantAccess`, `denyAccess`,
`revokeAccess`, `activeGrantFor`, `pendingRequestFor`, `lastRequestFor`,
`justExpired`, `acknowledgeExpiry`. `GRANT_DURATION_OPTIONS`, `REASON_CODES`.
`components/AccessCountdown.tsx`, `components/ExpiryNotice.tsx`.

**Affordance**
- PA requests access, choosing a reason code and optionally explaining.
- Physician grants for a chosen duration, or declines **with a required
  reason**.
- Live countdown visible to **both** sides while a grant runs.
- Physician can end a grant early.
- PA is told when access ends.

**Invariants**
- **Access must never vanish in silence.** Expiry is an *event*, not a derived
  boolean — the provider records an audit entry and raises `justExpired` so the
  moment can be shown.
- **The two endings read differently.** A timer running out is impersonal and
  expected; a physician ending access early is a decision someone made about
  you. Saying "your time ran out" when a person intervened is a lie.
- **Expired ≠ never-had-access.** The difference is what lets the interface say
  "this ended" rather than pretending it was always shut.
- A decline **requires** a written reason. A decline without one reads as a
  refusal to collaborate.
- The clock ticks **only while something is counting down** — a permanent
  interval would re-render the chart every second.
- The 2-minute option exists so expiry is demonstrable in an interview, and is
  labelled as not a serious clinical duration.
- Duration is the physician's judgment call; the default is the shortest.

---

## 7. Visit note lifecycle

**Logic** `state/session.tsx` — `startNote`, `updateNote`, `submitNote`,
`cosignNote`, `returnNote`. `components/NoteStatusTrack.tsx`,
`components/VisitNotePanel.tsx`.

**Affordance** PA writes → submits → physician co-signs, or returns with a
required comment → PA revises → resubmits.

**Invariants**
- **"Returned" travels backwards to Draft**, carrying a mark that it came back
  — it is not a fourth step forward on the track (**D14**). Position is the
  primary signal; the label is confirmation.
- **Submitting freezes the note, even for its author** (**D15**). That is what
  makes "submitted" mean anything, and it protects the co-signature.
- **The physician cannot read a draft until it is submitted** (**D20**). Not
  privacy — it protects the handoff and avoids anchoring. Presence is workflow
  information; contents are not.
- The return comment renders **above** the fields, not beside them (**D16**).
- The lifecycle has a **beginning** — "not started" is a real state.

---

## 8. Audit trail

**Logic** `state/session.tsx` — `log()`, `logView()`, `audit[]`.
`views/AuditView.tsx`. `AuditAction` union in `data/types.ts`.

**Affordance** Every view, change, request, grant, expiry, pin and role switch,
most recent first, filterable to access events only.

**Invariants**
- **Physician-only contents** (**D13**) — the log is the one place a restricted
  item's real name appears outside a granted view.
- **Physician-only, full stop** (**D17**, revised) — the audit is a physician
  oversight tool with no PA-facing affordance. The honesty thesis governs the
  *gates* (which withhold something from the PA); the log withholds nothing from
  the PA, so it owes them no visible tab.
- Demo events (role switches) are not logged at all (**D18**).
- The countdown is the promise; the log is the receipt.

---

## 9. Pinning — the human override of ranking

> **Cut from the delivered UI (D21, revised).** Logic-complete but not surfaced:
> on a single-patient chart there is too little signal for a pin to stand out,
> promoting a row out of its section strips that section's context, and dual
> placement is clutter. The machinery below is intact; the built chart does
> without it.

**Logic** `state/session.tsx` — `pins`, `isPinned`, `pinFor`, `pinItem`,
`unpinItem`, `annotatePin`. `lib/pins.ts` — `resolvePin`, `isPinnable`,
`pinMoves`, `PIN_SOFT_LIMIT`. `lib/derive.ts` — `applyPins`, `trendById`.

**Affordance** Promote any clinical fact above the automatic ranking, with
optional reason added in place.

**Invariants**
- **Shared, attributed, audited** (**D21**). A pin is a small clinical act —
  one clinician telling another *watch this* — not a view preference.
- **No reason required to pin.** Access requests and returned notes require one
  because they take something away or send work back. A pin only says "look at
  this". Ceremony is how a good affordance goes unused.
- **Pins move what was ranked and copy what was enumerated** (**D21a**). A
  pinned trend leaves its tier. A pinned medication stays in the medication
  list and is marked in place, because that list is a **roster** whose
  completeness is a safety property — a clinician scanning for an interaction
  must see all thirteen.
- **The limit is on count, not type**, and is stated rather than enforced. Past
  five: "the more that is pinned, the less pinning says."
- Restricted items are not pinnable (see §5).
- Unpin must be reachable **from the pinned card**, not only from the origin
  row — roster items stay put, so that row is where you are not looking.

---

## 10. Two searches, two verbs

**Logic** `lib/search.ts` — `searchPanel()` (navigation), `matchesChart()`
(location within one record).

**Affordance**
- Rail field: find a patient by name / MRN / reason / provider.
- Chart field: find a fact in the open record. `/` focuses it.

**Invariants**
- **They must not merge.** A navigation field that re-scoped itself to the open
  chart could no longer take you to a *different* patient, which is the one
  thing it is for — and a field whose meaning changes under you cannot be used
  from muscle memory.
- **Chart search dims, never filters.** Removing non-matches would destroy the
  ranking the instant you type and would make the chart briefly lie about its
  contents.
- Sections containing a match open, and their toggle is suppressed while
  forced. A search reporting "3 matches" that leaves them inside collapsed
  sections has not found anything.
- Matching *rows* are marked, not just their sections — otherwise search opens
  a drawer and abandons you.
- Rows with no chart behind them say so rather than failing silently.

---

## 11. The shell

**Logic** `App.tsx` — `Destination` = `home | chart | inbox | activity`.
`components/AppRail.tsx`.

**Affordance** Home, Inbox, Activity, the open/recent chart, the account chip.

**Invariants**
- **"Who I am" and "who I am looking at" are different facts** and must not
  share a bar. The account chip lives in the rail; the patient owns the
  standing bar.
- **The chart is a screen you enter**, not the app. It opens from somewhere.
- **Inbox means work blocked on you** — it is a *place*, not a banner riding on
  whichever chart is open. Both roles have one and they are **not mirror
  images**: the physician's is a work queue, the PA's is a status board.
  Padding it with messages would bury real decisions under invented ones.
- **"Waiting on you" holds debts, never findings.** A note Sam owes is a debt;
  a safety conflict is a fact. Mixing them means no heading can be accurate.
  Findings ride on the schedule row of the patient they describe.
- Queues name the **patient first** — a practice-wide queue where rows do not
  identify the subject invites co-signing the wrong person's note.
- Only one chart is built, and every surface says so rather than failing
  silently.

---

## 12. Sample data

`data/patient.ts` — Jordan Reyes, fully specified. `data/panel.ts` — seven
scaffolding rows plus Jordan.

**Invariants**
- Two conflicts are **in the supplied brief data** and are surfaced rather than
  smoothed over: amoxicillin against a documented penicillin allergy with
  anaphylaxis, and ibuprofen with falling eGFR on an ACE inhibitor.
- Deviations from the brief's letter are deliberate and documented: a ninth
  problem (CKD stage 2, justified by the declining creatinine/eGFR the brief
  specifies), four extra labs (ALT, potassium, urine albumin, vitamin D — each
  tied to the existing story: ALT to the HCV, potassium to lisinopril, UACR to
  diabetic nephropathy, vitamin D to the deficiency on the problem list), and the
  invented psychosocial detail in the confidential note.
- Panel rows carry a name, a time, and a reason and **nothing else**.
  Inventing labs for patients nobody can open would be inventing evidence.
- `TODAY` is fixed at `2026-07-31` so the demo is reproducible.

---

## Known bugs already fixed — do not reintroduce

- `formatDate` split on `-` and assumed a bare `YYYY-MM-DD`; an ISO *timestamp*
  rendered as `NaN Jul 2026`. Every "when did this happen" field stores a
  timestamp. It now slices to 10 chars first.
- A greeting taking the first name token produced "Good afternoon, Dr." — an
  honorific belongs to the surname and has to carry one.
- Viewport breakpoints inside a pane: the chart pane is the window minus the
  rail minus the note, so `xl:` fired on a column that was never xl-wide. Pane
  content uses **container queries**.
- The safety count appeared twice from two different derivations and disagreed.
- `m` was used for both the search-matches object and the `medications.map((m)
  => …)` parameter. The matches object is now `found`.
