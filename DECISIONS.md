# Decision log

Running record of design decisions and why they were made — newest at the
bottom. A few were revised or cut as the build settled; those are kept and marked
rather than quietly deleted, so the reasoning trail stays honest. (One — a
flat-chart control condition — was dropped outright when it left the build, hence
the gap where D7 was.)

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

## D4 — Colour carries clinical meaning; access state carries none of its own

**Decision.** A warm-neutral greyscale for chrome and structure; a deep-teal
accent for interaction and identity; vibrant green / amber / red for clinical
status, spent as accents (a dot, a mark, coloured text, a thin fill) rather than
blasts. Access state — locked / granted / expired — gets **no hue of its own**: a
gated item reads as neutral grey and is told apart by a lock mark, not a colour.

**Why.** A locked item is not an emergency and an emergency is not a permissions
problem; if both spent colour the PA would have to read text to tell which is
which, defeating the point. An earlier version reserved a violet family for
access state — that was cut. Spending a whole hue on "locked" competes with the
status colours for attention and implies access is itself a clinical signal,
which it is not. Absence of colour, plus a lock, says "this is a permissions
thing, not a finding" more quietly and more correctly. The one place the rule
bends is the Safety block, which is allowed to shout (see D6).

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
  exists because Jordan explicitly asked that a psychosocial detail — a history
  of injection drug use, disclosed at an earlier visit — stay out of the general
  record. A "request access" button on that note would invite the PA to apply
  pressure the patient never consented to. The correct affordance is *none*.

Giving both the same lock icon and the same button would assert they are the same
kind of secret. They are not.

**Resolved (D23).** The confidential note is not shown to the PA at all — not
even as an inert placeholder — because for a note restricted at the patient's
request, its very existence is a disclosure. The pending-release *result*, by
contrast, does show a category placeholder (D8). The two secrets get different
visibility for the same reason they get different affordances.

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

**Decision.** A restricted item is marked in the physician's view too, not shown
as ordinary content. The gated HCV result carries a standing "Pending release ·
awaiting your review" flag, and while a temporary grant is live it reads "Access
granted · [PA] · expires in [countdown]" — so the physician can always see, at a
glance, which parts of this chart her PA cannot read.

**Why.** Restriction that is invisible to the person who owns it is impossible to
reason about. Dr. Osei should be able to see, without hunting, which parts of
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

## D17 — The audit trail is physician-only, with no PA-facing affordance

**Decision.** The audit trail is a physician tool — a bottom-left dock, present
only in the physician's view. The PA has no audit affordance at all: no dock, no
tab, no placeholder.

**Why (revised).** An earlier version of this decision gave the PA a visible-but-
empty audit tab, on a "being watched in secret is worse than being watched"
argument. That was over-engineering a non-problem, and it is recorded here as a
change rather than quietly rewritten.

The access *gates* must be honest because they withhold something *from* the PA —
the whole design rests on the interface never lying about what it is hiding. The
audit log withholds nothing from the PA; it records what everyone, the PA
included, already did. So the honesty thesis that governs the gates does not
reach the audit trail — there is nothing being kept from Sam to be honest about.
Audit logging is also standard and disclosed at the policy level in a real
deployment, not a per-chart UI element, so its absence from the PA's screen is
not covert surveillance. It is simply a tool that is not theirs.

The contents remain physician-only for the reason in **D13**: the log names
restricted items in full, and is the one place their real names appear outside a
granted view.

---

## D18 — Demo scaffolding is not logged at all

**Decision.** The role switch is not written to the audit log. It is a demo
mechanism, not a clinical event, and it leaves no trace in the trail.

**Why (revised).** An earlier version logged role switches flagged `demo: true`
and hid them behind a "Show demo events" toggle — on a "don't hide the seams"
argument. That was over-clever twice over: it recorded something that would not
exist in a real deployment (which authenticates a login, not a role toggle), and
then added a filter whose only job was to reveal that clutter, which no reader of
the log wants.

The seam is already honest without it — the role switch sits visibly in the nav,
plainly labelled a demo affordance. A compliance log's credibility comes from
containing only the events a compliance officer would actually read; the cleanest
way to keep it believable is to never put the prototype's own scaffolding in it.

---

## D19 — Restriction markers state what is true now, not a static classification

**Decision.** The physician's markers on a gated item reflect its *current*
state, never a fixed label. A standing "Pending release · awaiting your review"
says it is not yet in the permanent record; when a temporary grant is live, a
second marker reads "Access granted · [PA] · expires in [countdown]". Neither
ever asserts the PA cannot see something while a live countdown proves they can.

**Why.** An earlier version labelled the item by its *classification* — "not
visible to PA" — which then sat directly beside a running countdown proving the
opposite. A control whose whole job is telling the physician what her PA can see
cannot contradict itself; she would have to work out which half to believe. Two
current-state markers, each true at the moment it shows, remove the question.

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

## D21 — Considered and cut: pinning, a human override of the ranking

**Considered.** Letting either clinician *pin* an item to lift it above the
automatic ranking — shared, attributed, and audited, so a pin would be one
clinician telling another *watch this* rather than a private view preference. The
machinery is built and tested (`lib/pins.ts`, `applyPins`, the session actions);
it is **not wired into the delivered chart.**

**Why cut.** A pin only earns its keep on a dense chart where a deliberate human
flag can stand out against a dozen competing signals. On a single, well-specified
patient there is too little to rank against, so a pin reads as ceremony rather
than judgment — and the mechanics fight the layout: promoting a row *out* of its
section strips that section's context (a medication scanned for interactions must
stay in the roster of all thirteen), while echoing it in *both* places is
clutter. Cutting a fully-built feature that would muddy the chart is the more
disciplined call than shipping it to look complete.

## D22 — The physician does not author visit notes; this encounter's note is the PA's

In real practice both roles write notes — but each for their own encounters, and
the co-signature is a *supervision* requirement specific to the PA's notes, not a
step every note passes through. The brief pins this encounter down: the PA sees
the patient first and drafts; the physician reviews. So the product models one
visit note with one author — the PA — and the physician's levers on it are
**co-sign** and **return**, never co-authoring.

**Considered and rejected: letting the physician write, with a "lock once the PA
starts."** A lock only solves a concurrency problem, and that problem exists only
if two people can author the same note — which the scenario never asks for.
Physician-authored notes would also add a second lifecycle branched on author (a
PA's note routes to co-sign; a physician's is final on their own signature), which
buys realism the brief did not ask for and dilutes the two-trust-levels story that
is the centerpiece.

**The meaningful locks already sit at the right seams.** Submitting freezes the
note even for its author (**D15**); the physician cannot read a draft until it is
submitted (**D20**). The physician's view of an unsubmitted note is therefore a
*gated* card — "a visit note has one author, and this one is Sam's" — which
implies a physician can draft in general while making plain that for this
encounter the note is locked to the PA.

## D23 — The confidential note is absent from the PA's view, not shown as a placeholder

**D8** shows the PA a category placeholder for a withheld *result* ("1 result
pending physician review") because a pending lab is an ordinary workflow state and
naming the class discloses nothing about the patient. A confidential *note*
restricted at the patient's request is a different kind of secret: its very
existence is the disclosure. Telling the PA "1 confidential note" signals that
something sensitive about this patient is being kept from them — precisely the
inference the patient asked to avoid when they requested that a psychosocial
disclosure stay out of the general record.

So the confidential note is **invisible to the PA entirely** — no locked row, no
count, nothing — and appears only in the physician's note panel. This is stronger
protection than a placeholder, and it is the same reasoning that makes the note
non-requestable (**D5**): there is nothing to request because there is nothing the
PA is permitted to know is there.

---

## D24 — The demo opens before the note is started

**Decision.** Today's visit note begins in a real **"not started"** state — no
draft exists until the PA presses *Start note*, which pulls the encounter's data
forward into an editable draft. The brief implies the PA's current draft already
exists; this deliberately steps back one beat.

**Why.** Must-work #3 asks that the note's lifecycle be legible at a glance. A
lifecycle with no visible beginning is only half a state machine — "not started"
is a real state the physician's view also has to answer ("Sam hasn't started this
visit's note yet"), and starting from it lets the whole arc —
nothing → draft → submitted → co-signed, with return looping back — be watched
from its true start rather than picked up mid-stream. It also makes the
physician's *gated* pre-submission view (D20, D22) something you arrive at
honestly rather than a state asserted at load.
