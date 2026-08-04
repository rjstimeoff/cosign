# COSIGN — a two-role clinical chart portal

**Live demo → [cosign-two.vercel.app](https://cosign-two.vercel.app/)** (built for
a wide screen — open it on a laptop or desktop).

An interactive prototype of a chart portal used by **two roles on the same
patient**: a physician and a physician assistant, working as a team with
different levels of trust. Built for the Concordare Trials take-home challenge.

The whole design was built from scratch, in code, one decision at a time — no
reference-gathering from existing EHRs, so it reads as an outsider's take on
*structure* while staying an insider on *notation* (`146/92`, units after
values, tabular figures).

```bash
npm install
npm run dev
```

React · TypeScript · Vite · Tailwind. No backend — all state is in memory, so a
refresh resets the demo.

## Three addresses

| Route | What it is |
|---|---|
| `/` | **The product** — the chart portal |
| `/#/design` | **The design system** — palette, type, space, and every component in isolation (§00–§13) |
| `/#/decisions` | **The decision log** — 24 decisions, rendered live from `DECISIONS.md` |

## What to look at, in order

Top-right of the bar is **Viewing as** — a demo toggle for who you are (a
perfectly good fake, per the brief). Two floating docks: the **note** bottom-right
(both roles), the **audit trail** bottom-left (physician only).

1. **Read the chart as Sam (PA).** It leads with what matters *today*: two safety
   conflicts the chart *derived* on its own (amoxicillin vs. a penicillin allergy;
   ibuprofen vs. a failing kidney on an ACE inhibitor), the trends driving this
   visit, and a watch list — then every roster and log beneath, quieter. Nothing
   is deleted; the other ninety percent is one glance down.
2. **Find the restricted result.** In *Driving today*, one row reads **"1 result
   pending physician review"** — never the test name. Click **Request access**,
   give a reason, send it.
3. **Switch to Dr. Osei (physician).** The **Inbox** in the top bar now carries
   both the note **To co-sign** and the **access request**. Grant access for
   **2 minutes** (the short option exists so expiry is demonstrable live).
4. **Switch back to Sam.** The result is now visible — with who granted it, why,
   and a **live countdown**. Let it run out (a one-minute-left toast fires first),
   or have Dr. Osei end it early: the two endings are told differently, because a
   timer lapsing and a person intervening are not the same event.
5. **The visit note.** Open the bottom-right dock. As Sam, start the note → write
   → **submit** (it freezes, even for you). As Dr. Osei, **co-sign** it, or
   **return** it with a comment; as Sam, revise and resubmit. Track the state on
   the **status track**, not the words — "returned" travels *backward* to Draft.
6. **The audit trail** (Dr. Osei, bottom-left dock). Every view, change, request,
   grant, and expiry — grouped by day, with the access events a compliance reader
   wants one filter away.

## The decision the brief asks to be defended

**When the PA opens a chart containing something they cannot read, they see that
something is withheld and what *class* of thing it is — and nothing else.**

> *The chart never lies about its own completeness, but the placeholder carries
> no clinical payload.*

"1 result pending physician review", never "Hepatitis C antibody" — for a
stigmatised serology the test name is itself the disclosure, so naming the item
would leak exactly what the gate protects. Full reasoning, and why the three
alternatives lose, is in [`DECISIONS.md`](./DECISIONS.md) under **D8**.

Underneath it, the two restricted items are **different kinds of secret** and get
different mechanisms (**D5**, **D23**):

- A **result pending release** is a temporary workflow state — the PA sees it in
  days regardless — so a request path is reasonable.
- A **confidential note**, restricted at the patient's explicit request, is a
  permanent judgment gate. It offers **no request button**, and it is **invisible
  to the PA entirely** — for a note restricted this way, even revealing that it
  exists is a disclosure.

## Where things live

```
src/
  App.tsx            the entire UI (kept in one file; components extract later)
  index.css          the design tokens (@theme) + the decisions-so-far log
  data/
    types.ts         domain model — significance, restriction kinds, note lifecycle
    patient.ts       Jordan Reyes, fully specified
  state/
    session.tsx      role, notes, access requests, the audit trail, the clock
  lib/
    derive.ts        derived safety conflicts + trend selection
    pins.ts          logic-complete, not shipped (see D21)
    search.ts        logic-complete, not shipped
    format.ts        dates, deltas, durations
  components/anim/   the dither field — the trend "mood" behind each reading

DECISIONS.md         24 decisions, with reasoning and costs (revised/cut ones marked)
FUNCTIONALITY.md     every feature ↔ its logic ↔ the invariant it must keep
```

Logic (`data/`, `state/`, `lib/`) is layout-agnostic: `significance` lives in the
data, so ranking and restyling never touch it.

## Notes on the sample data

Nothing needs to be medically accurate, but it is kept coherent. Two conflicts
are in the **supplied** brief data and are surfaced rather than smoothed over
(the amoxicillin/penicillin and ibuprofen/renal ones above) — `derive.ts`
*finds* the first by cross-referencing drug classes, so any new drug would be
checked the same way.

A few deliberate deviations from the brief's letter, each documented and each
serving the "intentionally dense" mandate: a ninth problem (**CKD stage 2**,
named from the declining eGFR the brief describes), four extra labs (**ALT,
potassium, urine albumin, vitamin D** — each tied to the existing story), and the
invented psychosocial detail in the confidential note.

## Known limitations

- `significance` is authored per-item; a real product would compute it from
  reference ranges, trend slope, and rules. Either way it is a population-level
  default (see D21).
- **Pinning** (a human override of the ranking) is built in `lib/pins.ts` and
  tested, but deliberately **not shipped** — on a single-patient chart it reads as
  ceremony, and moving a row out of its section strips that section's context
  (**D21**).
- No persistence — a refresh resets everything.
- One patient, one chart. A real cosign queue would span a panel of patients.
