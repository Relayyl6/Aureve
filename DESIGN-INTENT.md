# DESIGN-INTENT.md: From Reference to Intention

This document answers one question for the implementing agent: **what is this platform trying to make a person feel and do, and which design decisions follow from that?**
It translates the analysed reference ([INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md)) through the client's brief ([CLIENT-SPEC.md](./CLIENT-SPEC.md), [CONTENT.md](./CONTENT.md) §1) into intent statements that settle ambiguous design choices.

**Use it like this:** when [DESIGN.md](./DESIGN.md), [MOTION.md](./MOTION.md) or [PAGES.md](./PAGES.md) leave a choice open, resolve it with §1-§3 and §7 here; before merging UI work, run the review in §10. Authority: client's words → this document → DESIGN/MOTION/PAGES/COMPONENTS.

Related: [DECISIONS.md](./DECISIONS.md) D-08, D-11 · [BRAND-ASSETS.md](./BRAND-ASSETS.md) · [THEMES.md](./THEMES.md) · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md)

---

## 1. The brief, restated as design intent

| The client said | What it means for design |
|-----------------|--------------------------|
| "We design the feeling of home." | Every screen is judged by **feeling first**, features second. The product sells warmth and belonging, not software |
| "Your space. Your story. Your experience." | **Personal, authored, experiential.** The visitor is the protagonist; the studio is the host. Copy and flow use "your" |
| "People should experience their spaces, not just admire them." | **Spatial, not gridded.** The visitor *stands in* rooms and *walks* the front door; no product catalogue pages as the main metaphor |
| "Open a 3D room, stand inside, point at curtains, walls, floor or furniture, and change them; every choice updates instantly." | **Direct manipulation, zero lag.** Feedback ≤ 100 ms; nothing between pointing and changing |
| "Not an ordinary furniture arrangement game." | **Curated, never gamified.** Slots and designed combinations, not drag-and-drop chaos; no score, badge or "level" language |
| "As close to visualising a real interior as possible." | **Credible light and material.** Restraint beats effects; a believable room beats a spectacular scene |
| Luxurious, artistic, contemporary, regal, timeless; not a template | **A point of view.** Burgundy depth, gold detail, arches, editorial type; distinctive enough that no template could produce it |
| Warm, confident, refined, thoughtful, welcoming | **A host's voice.** Calm, generous, never pushy |
| Burgundy · white · royal purple · gold; arches, lines; luxury-publication layouts | The **brand system** in DESIGN §3; arch and fine line as organising shapes |
| Own **or rent**; diaspora; Abuja | **Inclusion by design.** Renters are first-class; remote clients get hand-off and WhatsApp; phones on modest data are the baseline |
| Save → share → Request a Design Consultation | **Everything leads to a conversation.** The experience ends in a human, not a checkout |
| Start with one room to test the concept | **Depth over breadth.** One room that feels real beats ten that feel like diagrams |

**The one-sentence intent:** *Let someone step into a beautiful room, make it theirs in seconds, and leave wanting to talk to Auréve about making it real.*

---

## 2. What the reference taught us: seven design truths

Each truth is a distilled principle (not a copy of the reference's look). **Pattern IDs (R1-R21) are in INSPIRATION-ANALYSIS §4.**

| # | Truth | Evidence in the reference | Intention for Auréve |
|---|-------|---------------------------|----------------------|
| **T1** | **Space is the interface.** The front door is a place you walk through, not a page you scroll | Curved gallery, camera on a rail, "scroll or drag to walk round" (R1) | The **Gallery of Rooms** is Auréve's front door; the 3D room is the product; the site around them behaves like architecture |
| **T2** | **Light and depth create belief.** Arched alcoves, spot pools, curved walls, foreshortened foreground objects make a flat image feel inhabited | Alcove spotlights, edge-cropped foreground prints (R1, R21) | Warm light pools, gold arch rims and one slow depth cue make rooms feel real; this is also the lighting-first rule for the configurator |
| **T3** | **Choreograph, don't switch.** Change is staged: pull back, move, push in; fade to a quiet dot, then reveal | Gallery move 3 s with pull-back peak; fade-to-black with dot (R2, R5) | Every change of context (theme, viewpoint, room, page) gets a short, legible choreography; **atmosphere is slow, feedback is instant** |
| **T4** | **Name the action where the pointer is.** The cursor says what will happen | "LOOK CLOSER" chip (R3) | The pointer chip says **Change / Enter / Open**; touch gets ring + label; nothing is mysterious |
| **T5** | **Two ways to see everything.** A spatial, expressive view and a plain, fast list | Gallery | List toggle (R7); clothesline vs rows (R6) | Every spatial view has a list twin: that is **accessibility, speed and trust in one pattern** |
| **T6** | **Quiet chrome, loud content.** Hairlines, small mono labels, no fills; the work supplies the colour | Utility bar, option chips, art-led colour (R19, R20) | UI is a **thin hairline frame** in neutral/ivory/burgundy; the room, the swatches and the snapshots carry colour |
| **T7** | **Theatre with a fast exit.** Dramatic transitions are short, skippable and never cost the visitor time | Dim → blur-to-sharp 0.6 s; 1.2-1.5 s black was a *flaw* | Drama only where it pays (portal, gallery); **no gate longer than 0.35 s** when assets are cached; skippable; reduced-motion = cut |

**What the reference does *not* settle** (decided by the brief and the build): colour judgement in a configurator, instant material swaps, lighting presets, mobile data realism, renter rules, consultation conversion. Those follow DESIGN, MOTION, ACCESSIBILITY-PERFORMANCE and DECISIONS.

---

## 3. The emotional arc: the journey we are designing

| Beat | The visitor feels | We show | Signature motion/pattern | Must never happen | Brief anchor | Signal we watch (`[PROPOSED]` events) |
|------|-------------------|---------|---------------------------|-------------------|--------------|----------------------------------------|
| **1. Arrive** | Awe, calm, curiosity ("this is different") | Burgundy-and-ivory gallery hero, one headline, one invitation | Slow depth drift, arch window, light pools (T2) | A wall of text, a popup, a stock photo | "not a template" | `visualise_click` rate; bounce |
| **2. Choose** | Orientation, taste ("which one is me?") | Theme rooms in alcoves; plate with one-liner | Pull-back/pan/push-in between themes (T3), pointer chip (T4) | Menus of 30 options; hidden prices of effort | "themes… personalised lifestyle" | `theme_selected` |
| **3. Belong** | Safety, being understood ("they thought of renters") | Own/rent in plain words | Soft toggle, reassuring one-liner | Jargon, a fork that hides choices | "owners and renters" | `own_rent_selected` |
| **4. Enter** | Immersion, a small thrill | Alcove fly-in → fade to a star dot → arch portal → the room | Portal (T3, T7), panorama first | A spinner, a blank canvas, a 10-second wait | "stand inside a space" | `room_ready` time |
| **5. Shape** | Agency, delight, play with taste (not a game) | Tap → chip + ring → picker; instant change | Fly-in to frame + placard; 100 ms response (T3, T4) | Lag; surprise changes; a "random" button | "every choice updates instantly" | `first_change` ≤ 30 s |
| **6. Judge** | Confidence ("this really looks like it would") | True colour, believable light, honest disclaimer | Lighting presets as a slow fade; nothing else moves while judging | Distortion shaders, idle sway, UI colour bleed | "as close to a real interior as possible" | `changes≥5`; `lighting_changed` |
| **7. Keep** | Pride, ownership ("my room") | Design sheet: palette, snapshot, items | Optimistic drawer; star glint once | Forcing an account | "Save Your Design" | `design_saved` |
| **8. Share / Ask** | Trust, momentum ("I want to talk to them") | Share links, WhatsApp, consult with the design attached | Numbered form + sticky design card; QR hand-off | A cold form; losing the design | "Request a Design Consultation; WhatsApp" | `consult_requested`; `whatsapp_clicked` |
| **9. Return** | Familiarity, anticipation | Design Line of saved rooms; compare | Clothesline rail; Gallery | List (T5, R6) | Phase 2 accounts | `design_reopened` |

The arc is a **ladder with a human at the top**; every beat has a way out toward the studio (WhatsApp, consult) and a way back (undo, reset, list).

---

## 4. Intent per surface

Format: **Intent** (one sentence) · **Feels** · **Primary action** · **Signature** (from the reference, adapted) · **Brand anchor** · **Mobile** · **Constraint**.

### 4.1 Home
**Intent:** make a stranger want to walk in.
**Feels:** hush, elegance, invitation. **Primary:** *Visualise your space*. **Signature:** the **Gallery of Rooms** pre-rendered (R1), pointer-follow depth, the tagline *The Art of Living Beautifully.* **Brand:** burgundy-950 night, ivory wall, gold hairline double arches, flowing lines (A1). **Mobile:** stacked headline over a single large arch window; swipeable alcoves. **Constraint:** no three.js; LCP is the hero still.

### 4.2 Theme step (Gallery of Rooms, live)
**Intent:** let taste choose the room.
**Feels:** curiosity, a little theatre. **Primary:** *Enter the room →*. **Signature:** curved wall, alcove plates, pull-back/pan/push-in, glass wipe (R1, R2). **Brand:** arch alcoves; theme accent only in the plate and ring. **Mobile:** simplified rail, 3-4 alcoves, snap, ≥ 44 px buttons; **T3: coverflow of arch cards**. **Constraint:** list of themes always reachable (radio group).

### 4.3 Own/rent
**Intent:** say "you belong here" in one question.
**Feels:** reassurance. **Primary:** choose. **Signature:** two large soft toggles and one explanatory line; no friction. **Brand:** ivory card, hairline. **Constraint:** switchable any time; never blocks the consultation.

### 4.4 The room (exploring)
**Intent:** make the room feel inhabited and *yours to touch*.
**Feels:** presence, calm control. **Primary:** tap anything. **Signature:** **pointer chip + ring**, **fly-in to frame + placard** (R3, R4), five named viewpoints, lighting as the hero effect. **Brand:** gold ring in arch outline; neutral ivory chrome. **Mobile:** room ≥ 55% visible when a sheet is open; one-thumb dock. **Constraint:** ≥ 30 fps p50 on the reference Android; idle drift off; Room items list equivalent.

### 4.5 Picker (sheet / side panel / item page)
**Intent:** make choosing feel like selecting from a designer's tray, not browsing a database.
**Feels:** clarity, taste. **Primary:** pick a swatch/item. **Signature:** **sticky preview + option chips + dependent rows** (R9); every swatch has a name. **Brand:** hairline chips, serif names. **Mobile:** swatch rail; sheet clamps at 45%. **Constraint:** renter mode hides permanent pickers; landlord tag on L; no prices unless supplied.

### 4.6 Lighting
**Intent:** the moment the room comes alive.
**Feels:** wonder, warmth. **Primary:** a preset or the time scrubber. **Signature:** 700 ms light fade; lamps warm up (never flash). **Brand:** the client's *warm evening light*. **Constraint:** while judging colour, nothing else moves.

### 4.7 "Your design" drawer / design sheet
**Intent:** turn a play session into something worth keeping and sending.
**Feels:** pride, closure. **Primary:** *Request a design consultation*. **Signature:** **blur-and-dim drawer, optimistic population** (R10, R11); mood-board layout (palette chips + snapshot + item list, BRAND-ASSETS A9). **Brand:** ivory sheet, gold hairlines, star glint on save. **Constraint:** colour disclaimer visible; no account needed.

### 4.8 Share and hand-off
**Intent:** make showing a partner, family or a friend abroad effortless.
**Feels:** ease, social proof. **Primary:** WhatsApp/share/QR. **Signature:** native share sheet; **QR "Continue on your phone"** (R16); OG image = the design snapshot on a burgundy field. **Constraint:** share links carry no personal data; `noindex`.

### 4.9 Consultation (contact)
**Intent:** a warm human handshake, not a form.
**Feels:** being heard. **Primary:** *Send*. **Signature:** **numbered sections + sticky design card** (R17); WhatsApp as an equal route. **Brand:** burgundy field, ivory card. **Constraint:** enquiry saved before email; consent explicit; email failure never loses the lead.

### 4.10 Design Line (saved designs, compare)
**Intent:** make returning feel like walking back into your own gallery.
**Feels:** familiarity, ownership. **Primary:** open a design / compare. **Signature:** **clothesline rail, centre emphasis, Gallery | List** (R6, R7). **Brand:** gold string, brass clips, calm tilt ≤ 6°. **Constraint:** list default under reduced motion; keyboard arrows.

### 4.11 Editorial pages (About, Services, Process, Journal, FAQ, Portfolio)
**Intent:** a luxury interiors publication.
**Feels:** trust, taste, expertise. **Primary:** read, then consult. **Signature:** huge display headings, ivory canvas, asymmetric columns, arch-topped photo windows, numbered TOC where long (R17), split-name founder hero when supplied (R14), coverflow highlights (R15). **Brand:** burgundy type, gold hairlines, purple accents. **Constraint:** no invented proof; sections with no content are hidden.

### 4.12 Legal
**Intent:** respect the reader's time and rights.
**Primary:** find the clause. **Signature:** **sticky numbered TOC with scroll-spy** (R17); plain language. **Constraint:** lawyer-reviewed.

### 4.13 Admin enquiry screen
**Intent:** make the owner's next action obvious in five seconds.
**Primary:** WhatsApp / mark contacted. **Signature:** three blocks (contact, brief, **design with embedded viewer**); neutral and high contrast. **Constraint:** works one-handed on a phone.

### 4.14 Empty, error, loading
**Intent:** stay in character, never leave a dead end.
**Signature:** line-drawn empty arch wall, one sentence, one action (R18); the **panorama is the loading state** for the room. **Constraint:** every error says what to do next.

---

## 5. Translation table: reference pattern → Auréve expression → why

| Pattern | Reference expression | **Auréve expression** | Brief requirement served |
|---------|---------------------|-----------------------|--------------------------|
| R1 Curved gallery + alcoves | White gallery of prints | **Ivory gallery of theme rooms, gold double-hairline arch alcoves, burgundy night, warm pools** | "Experience their spaces"; arches; regal |
| R2 Pull-back/pan/push-in | Collection to collection | **Theme to theme; viewpoint to viewpoint** | "Stand inside"; smooth, elegant transitions |
| R3 Pointer chip | "LOOK CLOSER" | **"Change / Enter / Open"** | "Point at curtains, walls, floor or furniture" |
| R4 Fly-in + placard | Frame a print | **Frame the selected object; placard shows name + finish** | Clarity and instant response |
| R5 Fade-to-dot | Enter a collection | **Alcove → star dot → arch portal → room** | Entering a space |
| R6 Clothesline | Prints on a string | **Design Line of saved rooms; compare ≤ 5** | Save and share; return later |
| R7 Gallery \| List | View toggle | **Everywhere a collection appears** | Accessibility; speed |
| R9 Sticky-media page | Product page | **Item picker; shop in P3** | Real products in Phase 3 |
| R10/R11 Blur-dim drawer | Cart | **"Your design" drawer → consultation** | Save Your Design / Request a Consultation |
| R12 Command palette | Search collections | **Search rooms, items, materials** | 1,164-item library findable |
| R13 Route transition | Dim/black/blur | **Dim 0.35 s → blur-to-sharp 0.6 s** | Smooth, elegant |
| R14 Split-name hero, logo ring | Artist page | **Founder hero; press ring (hidden until real)** | About; credibility without invention |
| R15 Coverflow | Selected projects | **Theme fallback; portfolio highlights** | Portfolio; T3 fallback |
| R16 QR/AR hand-off | "See it on your wall" | **Continue on your phone (P1); See it in your home (P3)** | Diaspora; shop; mobile |
| R17 Numbered form/TOC | Checkout, legal | **Consultation form; legal pages** | Contact/Book a Consultation |
| R18 In-character empties | "Nothing is up just now" | **Warm, one-line empties** | Brand voice |
| R19 Utility bar | Search, currency, theme, saved, bag | **Search, Appearance, Saved, Account, My design** | Business hub |
| R20 Micro-labels | Mono grey | **Tracked small caps, ≥ 4.5:1** | Editorial typography |
| R21 Idle parallax | Gallery drift | **Home/gallery only; off while judging** | Depth without distortion |

---

## 6. Brand translation: scoring the reference against Regal · Architectural · Editorial

| Reference trait | Regal | Architectural | Editorial | Decision |
|-----------------|:----:|:-------------:|:---------:|----------|
| Curved alcoved gallery | ◐ | ● | ◐ | **Adopt**, recoloured ivory + burgundy + gold |
| Black/white UI | ○ | ◐ | ● | **Adapt**: ivory for content, burgundy for brand moments |
| Condensed all-caps display | ○ | ◐ | ● | **Replace** with high-contrast serif caps (logo-aligned) |
| Mono grey micro-labels | ○ | ◐ | ● | **Adapt** to tracked small caps in Jost |
| Pointer chip, round arrows | ◐ | ◐ | ◐ | **Adopt** (ink pill, ivory round buttons with gold hairline) |
| Clothesline | ◐ | ● | ● | **Adopt** with gold string and brass clips |
| RGB-split glitch | ○ | ○ | ◐ | **Restrict** (list/portfolio, subtle) |
| Pop-up newsletter | ○ | ○ | ○ | **Defer** until after a save |
| Duotone portrait, logo ring | ◐ | ◐ | ● | **Adopt later**, hidden until real content |
(● strong · ◐ partial · ○ weak)

**Identity vs theme (D-08):** the reference changes content per collection while the shell stays constant. Auréve does the same: the **shell (logo, type, burgundy/ivory/gold, arches, motion language) never changes; the theme changes the room, a thin accent zone and the mood band.**

---

## 7. When principles collide: tie-breakers

| Conflict | Decision |
|----------|----------|
| **Realism vs speed** | Lower the tier (textures, DPR, effects) before cutting a feature; never ship a room that fails the 12 s / 30 fps gates |
| **Theatre vs speed** | Keep the choreography *only if* it adds ≤ 0.35 s of waiting; otherwise shorten or make it skippable |
| **Delight vs judgement** | While a visitor compares colours or materials, **nothing else moves** and no colour-distorting effect runs |
| **Brand drama vs neutral stage** | Burgundy frames the experience; **ivory/neutral surrounds the room** (DESIGN §2) |
| **Luxury vs accessibility** | Gold on light is ornament only; hints ≥ 4.5:1; every spatial view has a list twin |
| **Novelty vs trust** | Prefer a familiar control (a sheet, a chip) over an exotic one when money or personal data is involved |
| **Breadth vs depth** | One superb room before many adequate ones; one great interaction before three mediocre ones |
| **Personalisation vs privacy** | Designs carry no personal data; the free-text "describe your own" is stored with consent and read by a human |
| **Reference fidelity vs originality** | Take the **pattern**, change the **expression**; if it looks like the reference, change it |
| **Marketing polish vs honesty** | Never invent awards, testimonials, stats, handles or prices to fill a layout |

---

## 8. Voice and microcopy intent

Auréve speaks like a **gracious host who respects your taste**: warm, confident, concise, never salesy, never techy.

| Moment | Intent | Example direction |
|--------|--------|-------------------|
| Invitation | Open a door | "Step into the room." |
| Instruction | Light touch, plain | "Scroll or drag to walk round. Click a room to look closer." |
| Feedback | Quiet confirmation | "Saved. Your link is ready to share." |
| Rental reassurance | Inclusive | "In rental mode we only show changes that won't need a builder." |
| Empty | In character | "Nothing is on the line just now." |
| Failure | Honest and helpful | "We've switched to a lighter view so it stays smooth." |
| Consultation | Human | "Tell us about your space and the feeling you want." |
Rules: use *you/your*; sentence case; no exclamation marks, emoji, gaming words or hype; the accent in AURÉVE always visible.

---

## 9. Guardrails (never)

1. Never copy the reference's artwork, names, copy, layout or fonts; adapt the pattern.
2. Never block the page or the first paint on 3D; Home uses the pre-rendered gallery.
3. Never let an effect alter the colour of the room, swatches or snapshots.
4. Never make a spatial view the only way to do something.
5. Never show an empty section, an invented proof, a placeholder price or a dead social icon.
6. Never ask for an account before a visitor can design, save or share.
7. Never use game language (levels, scores, badges, unlocks).
8. Never move the thing being judged.
9. Never put an interruption over the stage (newsletter, cookie, promo).
10. Never treat renters as a footnote.

---

## 10. Design-intent review (run before merging UI work)

**The three questions**
1. **Feeling:** does this make the visitor feel *at home, invited and in control*? Which beat of §3 does it serve?
2. **Brand:** is it **Regal, Architectural and Editorial** (§6)? Is the arch/line language present and the shell unchanged by theme?
3. **Truth:** is the room judged truthfully (colour, light, scale), and does the screen have a list/keyboard twin, a reduced-motion cut and a lower-tier fallback?

**Checklist**
- [ ] Names the beat of the arc it serves (§3) and the primary action (§4)
- [ ] Feedback ≤ 100 ms; any wait ≤ 0.35 s of added gating, or skippable
- [ ] Uses a reference *pattern* (R-id) with an Auréve expression, not the reference's look
- [ ] Gold text only on burgundy/near-black; hints ≥ 4.5:1; purple ≤ 10%
- [ ] Mobile: room ≥ 55% visible with a sheet open; thumb-reachable primary actions
- [ ] No interruption over the stage; no effect on judged colour
- [ ] Copy in the host's voice (§8); no invented facts
- [ ] Home still imports no three.js; marketing budgets hold
- [ ] Verified on the reference Android, an older iPhone and desktop

---

## 11. Success criteria `[PROPOSED]`: validate after the soft launch

| Intent | Measure | Starting target (to be revised with real data) |
|--------|---------|------------------------------------------------|
| "Make a stranger want to walk in" | Home → *Visualise your space* click rate | Establish a baseline in week 1; aim to improve month on month |
| "Experience, not admire" | Median time to first change after `room_ready` | ≤ 30 s |
| "Instantly" | Material/colour change → visible | ≤ 100 ms (measured) |
| "Real" | Reference-device frame rate, time to interactive | ≥ 30 fps p50; ≤ 12 s at 1.5 Mbps |
| "Make it theirs" | Share of sessions with ≥ 5 changes | Establish baseline; investigate if < 30% |
| "Keep" | `design_saved` / `room_ready` | Baseline, then improve |
| "Conversation" | `consult_requested` + `whatsapp_clicked` per saved design | Baseline; the headline business metric |
| "Belong" | Renter-mode share; drop-off at the own/rent step | Watch for friction |
| "Accessible" | Sessions completed via the Room items list; axe violations | Zero serious/critical; list path works end to end |
These are hypotheses about what good looks like; none is a client fact.

---

## 12. Traceability: brief → intent → documents

| Brief requirement | Design intent (this doc) | Where it is built |
|-------------------|--------------------------|-------------------|
| Experience spaces; stand inside; point and change | §2 T1, T4; §3 beats 4-5; §4.2, §4.4 | DESIGN §6.2-6.3; MOTION §6, §11; ROOM-SPEC |
| Instant response | §3 beat 5; §7; §11 | MOTION §1, §6; ACCESSIBILITY-PERFORMANCE §1.2 |
| Not a furniture game; curated | §1; §9.7 | DECISIONS T-04; ROOM-SPEC §5 |
| Realistic interiors | §2 T2; §3 beat 6; §4.6 | ARCHITECTURE §6; ASSET-PIPELINE |
| Luxurious, artistic, regal, not a template | §6; §4.1 | DESIGN §1-§5, §10; BRAND-ASSETS |
| Burgundy/white/purple/gold; arches; editorial | §6; §4.11 | DESIGN §3-§4; BRAND-ASSETS §3-§4 |
| Themes incl. Personalised Lifestyle | §4.2; §6 (identity vs theme) | THEMES; DECISIONS D-07, D-08 |
| Owners **and renters** | §3 beat 3; §4.3; §9.10 | DECISIONS D-06; ITEM-LIBRARY §3 |
| Save → Share → Consult; WhatsApp | §3 beats 7-8; §4.7-4.9 | PAGES §3-§5; ADMIN §4.2 |
| Business hub: services, portfolio, process, journal, FAQ | §4.11 | PAGES §6-§11; ROADMAP 2a |
| Phone-first, diaspora, Abuja | §3; §7; §4.8 | ACCESSIBILITY-PERFORMANCE; DEPLOYMENT |
| Smooth animation, elegant transitions | §2 T3, T7; §5 | MOTION §4, §11 |
| Start with one living room | §7 breadth vs depth | ROADMAP; ROOM-SPEC-LIVING-01 |
| Future shop, real products, AR | §5 R9, R16 | ROADMAP 3a/3b; ASSET-PIPELINE |
