# Decision log

Running record of design decisions and why they were made. Newest at the bottom.

---

## D1 — Build in code rather than Figma

**Decision.** React + TypeScript + Vite + Tailwind, no backend.

**Why.** Two of the required interactions are time-dependent: access that counts
down and expires, and a note that moves through a lifecycle. A prototype where
the expiry *actually happens while you watch* demonstrates something a clicked
Figma prototype can only mime. Code also answers the whole role rather than half
of it.

**Cost.** Less visual exploration per hour than Figma. Mitigated by building a
token layer first so visual changes stay cheap.

---

## D2 — Significance is a property of the data, not the view

**Decision.** Every clinical entity carries a `significance` field:
`critical | today | watch | stable`.

**Why.** The brief's central demand is that a few things be findable in seconds
without hiding the rest. That is a ranking problem, and ranking has to live in
the model or every component reinvents it. Putting it in the data means one
sort key drives the summary, the section ordering, and the density of each row.

**Cost.** In a real product this field is computed — from reference ranges,
trend slope, and rules — not authored. Here it is authored, which is honest for
a prototype but should be named as a simplification.

---

## D3 — The chart is ranked by change, not by category

**Decision.** The primary view leads with what moved since the last visit,
drawing across categories. Category-based navigation (labs, meds, imaging)
remains, underneath.

**Why.** Category grouping is how the data is *stored*, not how it is *read*.
Jordan's three real findings live in three different categories — a lab trend
(A1c), a vitals trend (BP), and a lab-plus-medication interaction (eGFR against
metformin, lisinopril, ibuprofen). Any category-first layout scatters a single
clinical story across three screens.

---

## D4 — Colour means clinical meaning; a separate hue family means access state

**Decision.** Greyscale for all chrome and structure. Red/amber for clinical
urgency. Violet, used nowhere else, for locked / granted / expired.

**Why.** A locked item is not an emergency and an emergency is not a permissions
problem. If both are red, the PA has to read text to tell which kind of thing
they are looking at, which defeats the point of colour.

---

## D5 — Two restricted items, two different mechanisms

**Decision.** `pending-release` and `confidential` are modelled as distinct
restriction kinds with different affordances. The pending lab is requestable.
The confidential note is not.

**Why.** They are different kinds of secret.

- A **result pending release** is a *temporary workflow state*. The physician
  reviews first; the PA sees it in days regardless. The gate is about sequence,
  so a placeholder costs almost nothing and a request path is reasonable.
- A **confidential note** is a *permanent judgment gate*. In this chart it
  exists because Jordan explicitly asked that a psychosocial detail stay out of
  the general record — and one of their family members works at the clinic. A
  "request access" button on that note would invite the PA to apply pressure the
  patient never consented to. The correct affordance is *none*.

Giving both the same lock icon and the same button would assert they are the
same kind of secret. They are not.

**Open question.** Whether the confidential note should be visible to the PA at
all, versus visible-but-inert. Currently modelled as visible-but-inert. See D7
when written.

---

## D6 — Two safety conflicts in the sample data are surfaced, not smoothed over

**Decision.** The medication list carries a `flags` array, and two entries in
the provided sample data trip it:

1. **Amoxicillin against a penicillin allergy with anaphylaxis.** Amoxicillin is
   a penicillin-class antibiotic. The brief lists both a severe penicillin
   allergy and a recent amoxicillin course.
2. **Ibuprofen with falling eGFR on an ACE inhibitor.** NSAID plus ACE inhibitor
   plus declining renal function is a recognised bad combination.

**Why.** It is not clear whether these were deliberate or incidental in the
brief. Either way, a chart whose stated purpose is reducing error for expert
users should find them. Surfacing them is a stronger answer to "what matters at
today's visit" than any purely visual treatment, and it demonstrates that the
ranking model has clinical teeth rather than just typographic ones.

**Note.** Nothing in the data was altered to create these. They are as supplied.

---

## D7 — Keep the flat version in the repo

**Decision.** `src/views/FlatChart.tsx` renders every fact in the chart with
uniform weight and no ranking. It stays, reachable in the final build.

**Why.** It is the control condition. The claim "these four things are findable
in seconds" is only meaningful against a measurable alternative, and the brief
asks for defended decisions rather than assertions. It also gives the case study
a real before/after instead of a described one.

---

## D8 — The restricted-content decision: category, never content

**This is the decision the brief asks to be defended.**

**Decision.** When the PA opens a chart containing something they cannot read,
they see a placeholder that discloses **that** something is withheld and **what
class** of thing it is — and nothing else. "1 result pending physician review",
never "Hepatitis C antibody".

**The three alternatives, and why they lose.**

*Invisible.* The chart looks complete to the PA. Strongest confidentiality, and
structurally incompatible with the brief: requirement 4 asks the PA to request a
restricted item, and you cannot request what you do not know exists. It also
means the PA documents a visit believing they have the whole picture. In a
product whose premise is that these two people work as a team, a chart that
lies about its own completeness is the one thing it must not do.

*Named but locked.* The PA sees "Hepatitis C antibody — pending release" and
cannot open the value. Best for care coordination, and it is roughly what real
EHRs do. It fails here for a reason specific to this patient: **for a stigmatised
serology, the test name is the disclosure.** Knowing a Hep C screen was ordered
carries nearly the social weight of the result. The gate would leak precisely
what it exists to protect.

*Count only, in the header.* "2 items restricted" with no indication of where or
what kind. Honest and nearly useless — the PA learns the chart is incomplete but
not whether the gap touches what they are working on.

**The principle.** *The chart never lies about its own completeness, but the
placeholder carries no clinical payload.*

**What it costs.** The PA knows a result is being withheld and cannot tell
whether it bears on today's plan. That is a real cost and it is not eliminated —
it is chosen, because the alternative costs are worse. The escalation path
exists to make that cost recoverable.

---

## D9 — Expiry is an event, not a derived boolean

**Decision.** When a grant lapses, the provider records an audit entry and
raises `justExpired`, which renders a persistent notice. Access ending is
something the system *does*, not something the UI notices later.

**Why.** If expiry were only computed at render time, the item would simply
stop appearing. That is exactly the silent disappearance the brief rules out.
Modelling it as an event is what makes an announcement possible at all.

**Details that follow from it.** The notice is not a modal — expiry is not the
PA's fault and does not need consent, and seizing focus from someone mid-sentence
in a note is a worse interruption than the one being reported. It persists until
dismissed rather than auto-hiding, so it cannot be missed by someone who looked
away. It names the category, never the item, under the same rule as D8.

---

## D10 — A timer running out and a physician revoking are different endings

**Decision.** `justExpired` carries a reason (`timeout` or `revoked`) and the
notice says which happened.

**Why.** Found while testing: ending access early wrote `expired` straight to
the request, so the natural-expiry watcher never fired and the item vanished
from the PA's view with no explanation — the exact failure D9 exists to prevent.
Fixing the notification exposed a second problem: the copy said "your time ran
out" when a person had intervened.

Those are not the same event. A timer lapsing is impersonal and expected. A
physician closing access early is a decision someone made about you, mid-task,
and reads as such. Telling the PA a timer lapsed would be a small lie, and the
entire trust model rests on the interface being honest about access.

---

## D11 — The physician sees what is hidden from the PA

**Decision.** Restricted items are marked in the physician's view too, labelled
"not visible to PA", rather than appearing as ordinary content.

**Why.** Restriction that is invisible to the person who owns it is impossible
to reason about. Dr. Osei should be able to see, without hunting, which parts of
this chart her PA cannot read — otherwise she cannot judge whether Sam's draft
note was written with or without the relevant facts.

---

## D12 — Grant duration is the physician's choice, defaulting to the shortest

**Decision.** The physician picks from 2 minutes / 15 minutes / 1 hour / end of
day. The shortest is preselected.

**Why.** The right length is a clinical judgement — "long enough to check one
lab" and "the rest of the clinic day" are different decisions, and only the
physician knows which this is. Defaulting to the shortest puts the burden on
granting *more* time rather than less.

The 2-minute option exists so expiry can be demonstrated live inside an
interview. It is a demo affordance, not a serious clinical duration, and should
be named as such.

---

## D13 — The confidentiality gate is only as good as the audit trail

**Decision.** Every access request, grant, denial, and expiry is written to the
audit log, and the audit view is physician-only.

**Why.** The audit log is the one place a restricted item's real name appears
outside a granted view. That makes the log itself sensitive, which is why it is
gated to the physician rather than shown to both roles.

More broadly: time-limited access is only trustworthy if someone can see it was
used as promised. The countdown is the promise; the log is the receipt.

---

## D14 — "Returned" is a reversal, not a fourth step

**Decision.** The note lifecycle renders as a three-stop track — Draft,
Submitted, Co-signed — and a returned note travels *backwards* to Draft
carrying a mark that says it came back, rather than advancing to a fourth stop.

**Why.** The brief asks that a non-technical user track the note's state at a
glance. A four-step track would put "Returned" after "Submitted", which reads
as forward motion. What actually happened is that the note lost ground and
someone needs to do work on it again. Position on the track is the primary
signal; the label is confirmation.

`revised` sits at Draft with the return still visible, so the PA can see they
are working on something that has already been sent back once.

---

## D15 — Submitting freezes the note, even for its author

**Decision.** Editability derives from the note's status, not from the role. A
submitted note is read-only for the PA who wrote it. It thaws when returned.

**Why.** This is what makes "submitted" mean anything. If the author can keep
editing after submission, the physician may co-sign text that has since changed
— and the co-signature is the thing that carries legal and clinical weight. The
lock is the point of the state, not a restriction bolted onto it.

---

## D16 — Returned comments go above the note, not beside it

**Decision.** The physician's return comment renders full-width above the
fields, in the same amber the track uses for the returned state.

**Why.** A correction the PA has to hunt for is a correction that gets missed.
The entire reason to return a note rather than silently fixing it is that the
PA learns something; hiding the lesson in a sidebar defeats the mechanism.

---

## D17 — The audit tab is visible to the PA, but its contents are not

**Decision.** "Activity" appears in the navigation for both roles. Opening it
as the PA shows an explanation of why it is physician-only rather than a 404 or
a hidden tab.

**Why.** Being watched in secret is worse than being watched. Sam should know
the chart records who viewed what — that knowledge is part of what makes the
access model fair rather than surveillant. Hiding the tab entirely would mean
the PA learns about the audit trail only if someone tells them.

The contents stay gated for the reason in D13: the log names restricted items
in full.

---

## D18 — Demo scaffolding is logged, then filtered

**Decision.** Role switches are written to the audit log flagged `demo: true`,
excluded from the default view, and surfaced behind a "Show demo events"
checkbox.

**Why.** Found while reviewing the audit view: role switching appeared three
times in a row between real clinical events, which made the log read as noise
and undercut its credibility as a compliance artefact. But silently dropping
the events would mean the prototype hides its own seams.

Logging them and filtering them by default is the honest version: the demo
admits what is fake, and the log still reads like something a compliance
officer would actually use.

---

## D19 — Restriction markers state current visibility, not classification

**Decision.** On the physician's view, a gated item's header reads "Visible to
Sam Whitfield, PA-C right now" while a grant is live, and reverts to "Pending
release — not visible to PA" when it lapses.

**Why.** The first version showed the item's *classification*, which meant the
header said "not visible to PA" directly beside a running countdown proving the
opposite. A control whose entire job is telling the physician what her PA can
see cannot contradict itself — she would have to work out which half to
believe, and the answer is not obvious from looking.

---

## D20 — The physician does not read a draft until it is submitted

**Decision.** While a note is with the PA — draft, returned, or being revised —
the physician sees that it exists and whose desk it is on, but not its
contents.

**Why.** Not a privacy rule. Dr. Osei has full access to Jordan's chart, and the
note is Jordan's record, not Sam's private workspace. Two other reasons:

1. **It protects the handoff.** If she can read the note the whole time,
   submitting is not a transfer of work — it is a flag flip on something she
   has already seen. Submission should be the moment the note arrives.
2. **It avoids anchoring.** Reading a half-finished assessment forms an opinion
   against a version the author may have already discarded.

Presence is workflow information and stays visible. Contents are not.

---

## D21 — The chart's ranking is a default, and a clinician can override it

**Decision.** Any measurement can be **pinned** to the top of the chart. Pinned
items leave the tier the data assigned them and appear in a band above
"Driving today's visit". Pins are **shared, attributed, and audited** — if Sam
pins Jordan's eGFR, Dr. Osei sees it pinned, by Sam, dated.

**Why.** The brief's real question is *how do you decide what gets surfaced*,
and until now this prototype answered it entirely from `significance` — a field
authored in the data, which a real product would compute from reference ranges
and trend slope. Either way that is a **population-level** answer: it encodes
what usually matters for a patient like this one. It cannot know that Jordan's
platelet count matters because of something said in a room.

Ranking automatically and ranking manually are not competing answers. The
automatic ranking earns its place by being right most of the time and by
working on a chart nobody has curated. The pin earns its place by being the
only thing that can carry a fact the data does not contain. Shipping only the
first claims the algorithm is complete; shipping only the second is the flat
chart with extra steps.

**Why shared rather than personal.** A personal pin is a view preference, and
view preferences say nothing about how a patient is being cared for. A shared
pin is a small clinical act: it is one clinician telling another *watch this*,
through structure rather than through a message that has to be read and
dismissed. That is also why it carries a name and a timestamp and why it is
written to the audit trail beside grants and co-signatures — an unattributed
pin would let anyone rearrange a colleague's chart anonymously.

**Why no reason is required.** Access requests require a reason and returned
notes require a comment; pinning does not. Those two take something away or
send work back. A pin only says "look at this" — it costs nothing and reveals
nothing, so a required field in front of it would be ceremony, and ceremony is
how a good affordance goes unused. A reason can be added afterwards, in place,
by either role.

**What it costs.** Two people can now disagree by pinning, and nothing resolves
that. A chart could accumulate stale pins from a visit six months ago; nothing
expires them or prompts a review. Both are real, and both are the price of
letting the chart be edited by the people using it.

### D21a — Anything clinical takes a pin; the limit is on count, not type

Pinning began on measurements only. Extending it to problems, medications,
imaging, referrals and immunizations settles three sub-questions.

**Why not restrict by type.** Nobody can explain why potassium takes a pin and
warfarin does not. A type restriction is invisible in the data model and
arbitrary from the user's side, and an affordance that appears on some rows but
not others reads as unfinished rather than as considered.

**The real constraint is scarcity, and it is stated rather than enforced.** A
pin only means something while pins are few; a chart with twelve has rebuilt
the flat view above the ranked one. Past five, the band says so — "the more
that is pinned, the less pinning says" — and then does nothing. A hard cap
would be the app telling a clinician their judgment is wrong, which nothing
else in this design does: durations, reasons and note contents are all left to
the person holding the responsibility.

**Pins move what was ranked and copy what was enumerated.** A pinned trend
leaves its tier, because the tiers are a ranked *selection* and moving a card
between them changes nothing about what the chart holds. A pinned medication
stays in the medication list and is marked in place, because that list is a
**roster** whose completeness is the point — a clinician scanning thirteen
medications for an interaction must see all thirteen. Lifting warfarin out to
feature it at the top would be a safety defect dressed as tidiness. The rule is
a property of the section, not of the item.

**Restricted items cannot be pinned.** Not because it would leak — the
placeholder carries no clinical payload either way — but because pinning one is
a way for the PA to apply standing, visible pressure about a gate somebody else
chose. That is the dynamic **D5** avoids by rendering no request button on the
confidential note. If a thing cannot be requested, it should not be promotable.
