# XYZ Family Clinic — chart portal prototype

An interactive prototype for a two-role clinical chart: physicians and
physician assistants working the same patient, with different levels of trust.

Built for the Concordare Trials take-home challenge.

```bash
npm install
npm run dev
```

React · TypeScript · Vite · Tailwind. No backend — all state is in memory, so a
page refresh resets the demo.

---

## What to look at, in order

The demo has two switches in the top bar. **Viewing as** changes who you are.
**Ranked / Flat** switches between the designed chart and a deliberately
unranked version of the same data.

**1. Flip Ranked → Flat.** Same 180 data points, no hierarchy. A1c 8.1 and
Platelet count 231 are typographically identical; the Hepatitis C result sits in
plain text with no gate at all. This is the control condition, kept in the repo
on purpose — the claim that a few things are findable in seconds only means
something against a measurable alternative.

**2. Read the ranked chart as Sam (PA).** Two safety conflicts the chart found
on its own, three trends driving today's visit, six more that are moving, and
everything else one keystroke away. Nothing is deleted.

**3. Look at "Restricted on this chart".** Two locked items, deliberately
treated differently. One can be requested. One cannot, and says why.

**4. Request access to the pending result.** Give a reason, send it.

**5. Switch to Dr. Osei.** Both the co-sign queue and the access request are
waiting at the top — everything blocked on you, in one place. Grant access for
2 minutes.

**6. Switch back to Sam.** The result is visible, with who granted it, why, and
a live countdown. Wait for it to run out, or have Dr. Osei end it early — either
way Sam is told, and the two endings read differently.

**7. Submit the visit note, return it as Dr. Osei, revise it as Sam, co-sign it.**
Watch the track at the top of the note, not the words.

**8. Open Activity as Dr. Osei.** Every view, change, request, and grant.

---

## The decision the brief asks to be defended

**When the PA opens a chart containing something they cannot read, they see that
something is withheld and what class of thing it is — and nothing else.**

*The chart never lies about its own completeness, but the placeholder carries no
clinical payload.*

"1 result pending physician review", never "Hepatitis C antibody". For a
stigmatised serology the test name is itself the disclosure, so naming the item
would leak exactly what the gate exists to protect. Full reasoning, including
why the three alternatives lose and what this one costs, is in
[`DECISIONS.md`](./DECISIONS.md) under **D8**.

A second decision sits underneath it: the two restricted items are **different
kinds of secret** and get different mechanisms. A result pending release is a
temporary workflow state — the PA sees it in days regardless, so a request path
is reasonable. A confidential note restricted at the patient's explicit request
is a permanent judgment gate, and it renders **no request button at all**.
Offering one would invite the PA to apply pressure the patient never consented
to (**D5**).

---

## Where things live

```
src/
  data/
    types.ts          domain model — note the `significance` and `Restricted` types
    patient.ts        Jordan Reyes, fully specified
  state/
    session.tsx       role, notes, access requests, audit trail, the clock
  lib/
    derive.ts         allergy/med cross-checks, trend selection
    format.ts         dates, deltas, durations, significant figures
  components/
    TrendCard         a measurement that is doing something
    Sparkline         trend as shape, coloured by valence not direction
    SafetyBanner      conflicts the chart found
    RestrictedItem    every access state, one component
    AccessCountdown   the hardest requirement in the brief
    ExpiryNotice      the moment access ends
    NoteStatusTrack   note lifecycle as position, not text
    VisitNotePanel    the collaboration seam
    CosignQueue       physician-only
  views/
    ChartView         the ranked chart
    FlatChart         the control condition
    AuditView         physician-only activity log
DECISIONS.md          18 decisions with reasoning and costs
```

---

## Notes on the sample data

Everything not specified in the brief is invented. Two things in the **supplied**
data are worth flagging, because the prototype surfaces both rather than
smoothing them over:

- **Amoxicillin against a documented penicillin allergy with anaphylaxis.**
  Amoxicillin is a penicillin-class antibiotic. Both appear in the brief.
- **Ibuprofen with falling eGFR on an ACE inhibitor** — a recognised bad
  combination for kidneys.

Neither was added to the data. A chart whose purpose is reducing error for
expert users should find them, so `allergyConflicts()` derives the first one by
cross-referencing drug classes rather than hardcoding a warning.

Three deviations from the brief's letter, each deliberate and reversible:

- A ninth problem, **chronic kidney disease stage 2**, names the condition the
  brief describes only as "creatinine creeping up, with a slightly declining
  eGFR".
- Three labs the brief does not list — **ALT, potassium, urine albumin** — each
  load-bearing for a story it does ask for.
- The **psychosocial detail** in the confidential note is invented; the brief
  specifies only that one exists.

---

## Known limitations

- `significance` is authored per-item. In a real product it would be computed
  from reference ranges, trend slope, and clinical rules. Either way it is a
  population-level default, which is why a clinician can override it by pinning
  (**D21**) — pins are shared, attributed, and audited.
- Nothing resolves two clinicians disagreeing by pinning, and nothing expires a
  stale pin.
- The 2-minute grant option exists so expiry can be demonstrated inside an
  interview. It is not a serious clinical duration.
- No persistence. Refreshing resets everything.
- One patient, one chart. The co-sign queue would span a panel in reality.
