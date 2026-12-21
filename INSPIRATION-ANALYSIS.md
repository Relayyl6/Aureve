# INSPIRATION-ANALYSIS.md: Reference Breakdown (frame by frame)

Evidence for [DESIGN.md](./DESIGN.md), [MOTION.md](./MOTION.md), [PAGES.md](./PAGES.md), [COMPONENTS.md](./COMPONENTS.md) and [DECISIONS.md](./DECISIONS.md) D-11.
Related: [BRAND-ASSETS.md](./BRAND-ASSETS.md) · [CLIENT-SPEC.md](./CLIENT-SPEC.md) §6

> **Reuse the patterns, never the content.** The reference is another artist's commercial site (artwork, names, copy, prices, logos belong to them). Nothing here may be copied into Auréve. The goal is the **interaction, motion and structural language**, adapted to Auréve's identity (burgundy / ivory / gold / purple, arch and line motifs).

## 0. Method and confidence

| Item | Detail |
|------|--------|
| Source | Screen recording `Screen Recording 2026-12-05 013024.mp4`, **1920×1080, 30 fps, 5 min 59 s**, with sound; browser DevTools opened for ~20 s (2:09-2:40) in a mobile viewport |
| Sampling | **120 uniform frames** (one per 3 s, labelled contact sheets) to map the whole session; then **16 dense windows** at 0.3-0.6 s intervals (≈ 190 frames) over every transition; plus full-resolution crops of the UI chrome |
| Stored frames | 34 named key frames + 2 crops in `reference/frames/` (ids below, e.g. **F08**) |
| Timing accuracy | Durations are **estimated to ±0.4 s** from the sampling interval. Re-measure in a browser before locking values |
| Tags | **[observed]** visible in one or more frames · **[inferred]** the likely mechanism linking frames · **[A]** how Auréve should use it |
| Limits | A frame sequence shows states, not easing curves; the sound track was not analysed; DevTools source appeared only as thumbnails and was not used |

The video is **a tour of one shop/portfolio site**: a 3D gallery front door, collection pages (two views), a product page, an "about" page, legal pages, cart and checkout, an AR hand-off modal, and a mobile layout check. The URL bar shows the structure: `/shop` (collections), `/shop/prints/collection/<name>` (collection), `/shop/prints/<collection>/<item>` (product), `/wishlist`, `/auctions`, `/info`, legal pages.

---

## 1. The reference in one paragraph

A **curved, white-walled 3D gallery** is the home page: the visitor stands inside a corridor that bends away from them, with **arched, spot-lit alcoves** holding framed prints, a **dark glossy floor** and a **near-black void** above. A **collection title plate** floats at the bottom centre ("ENTER THE COLLECTION →"); round **← →** buttons and scroll/drag move the camera along the wall. Clicking a print flies the camera in to frame it. Entering a collection fades to black and reveals the prints **hanging from a string like a clothesline**, swinging as you scroll; a top-right **Gallery | List** toggle switches to an editorial list with a distorting scroll effect. Everything else is a **dark, editorial, type-led site** (condensed all-caps display, serif body, mono micro-labels) with theatrical page transitions, a blur-and-dim cart drawer, and an AR hand-off ("See it on your wall" + QR).

**Why it matters for Auréve:** it is the closest real example of the client's own idea, "stand inside a space and interact with what's on the walls", executed with restraint. Its arches, lit alcoves, curved wall and camera-on-a-rail are almost exactly Auréve's brand language and DECISIONS T-03 ("stand-and-look with jump points").

---

## 2. Visual language (observed)

| Aspect | Observation | Frames |
|--------|-------------|--------|
| **Colour** | Two moods: (a) **black UI** (`≈ #000-#0A0A0A`) for pages, cream/white text; (b) **bright warm-white gallery** (`≈ #EDEBE4`) with soft vignette and a **deep blue-black void**. Art provides all colour (saturated flat colour fields). Accent = pure white pills | F01, F14, F32 |
| **Light** | Each print sits in an **arched alcove with a soft elliptical spotlight pool** on the wall; a faint vertical gradient darkens the wall toward the ceiling; the floor shows **soft glow/reflection** under the title | F01, F06 |
| **Geometry** | The wall **curves** (a large-radius arc), so prints recede in a vanishing line; foreground prints are large and **cropped by the viewport edge**, giving depth | F01-F07 |
| **Display type** | **Condensed, heavy, all-caps** with slightly quirky letterforms; huge for names and section titles ("SELECTED PROJECTS", "NEARLY THERE"), small for collection titles | F14, F21 |
| **Body type** | A **book serif**, small, generous leading | F14, F16 |
| **Micro-labels** | **Monospace, tracked, grey, all-caps** ("SCROLL OR DRAG TO WALK ROUND / CLICK A PAINTING TO LOOK CLOSER") | F36 |
| **UI chrome** | Slim top bar: logo mark + "Help" left; **Search field with a `Ctrl K` hint**, currency pill, moon (appearance toggle), bookmark (saved), person, bag with count (right). Hairline outlines, pill radii, no fills | F35 |
| **Controls** | Round translucent **prev/next** buttons; **white pill** toggle `GALLERY | LIST` top-right; hairline **option chips** (paper, size, frame) with the selected one outlined in white | F01, F14 |
| **Labels on art** | Small **handwritten-style placard** under a focused print (artist name + title) | F10 |
| **Cursor** | Native arrow, plus a small **dark pill chip that follows the pointer over art** ("LOOK CLOSER"); on the about page a **thin white curved trail** follows the pointer | F08, F20-F22 |
| **Texture** | The about portrait is a **duotone red with halftone/scan texture**; list-mode image rows show **RGB-split / scan-line glitch** while scrolling | F19, F22 |
| **Empty states** | In character: "NOTHING IS UP JUST NOW", "YOUR BAG IS EMPTY / The work is still on the line. Pick something up." | F27, F30 |

---

## 3. Frame-by-frame timeline

IDs refer to files in `reference/frames/`. **[A]** = Auréve adaptation.

### Scene A: The 3D gallery (0:00-0:33; returns at 1:06, 5:00, 5:18-5:30, 5:57)

**F01 · `01-gallery-idle` (0:03).** [observed] Camera stands mid-corridor looking down the curve. Seven prints in lit arches shrink toward a distant end wall; a **collection plate** ("12 PRINTS") hangs on the wall at right; the **title** repeats at bottom centre with a tiny eyebrow above and an underlined **ENTER THE COLLECTION →** below; **← →** round buttons bottom-right; mono hint text under them; **GALLERY | LIST** toggle top-right (white pill). The scene is **never fully still**: successive frames (0:00 → 0:06) show the wall drifting slightly. [inferred] idle camera sway or pointer-follow parallax (see F06).
[A] Auréve: the **Gallery of Rooms**: each alcove frames a *room render of a theme*; plate = theme name + "3 rooms"; bottom title = the selected theme; CTA **Enter the room →** (DECISIONS D-11).

**F34 · `34-newsletter-popup` (from ≈ 0:09, persists).** [observed] A **black card, bottom-left**, appears ~9 s after load: eyebrow "NEWSLETTER", display heading, one line of copy, an email field with a round submit button, and a tiny unsubscribe line. It **overlaps the stage** and stays through navigation until dismissed.
[A] Adopt the *form* (small, bottom-left, hairline card) but **not the timing or overlap**: show after real engagement (after a design is saved), never over the picker or the room, dismissible with persistent memory (§6.8).

**F02-F06 · next collection (0:08.5-0:13).** The user presses **→**. Sampled at 0.4 s:

| Time | Frame | Observed | Inferred mechanism |
|------|-------|----------|--------------------|
| 8.5 | | Title at full opacity; prints sliding left; nav button pressed | Click starts a camera tween along the wall |
| 8.9-9.7 | F02 | Foreground print slides off left; the **title cross-fades** to the next collection's name mid-move (full opacity by 9.7) | Title swaps early (≈ 0.8 s after click), not at the end |
| 10.1 | | New collection's first print enters left; title at full strength | |
| **10.5** | **F03** | **A translucent glass-like panel sweeps across the left third**, showing a *blurred, desaturated colour image* (the incoming art) with the title dimmed to ≈ 30% | A **wipe layer** (blur + low opacity) crosses the viewport as the pivot moment |
| **10.9** | **F04** | Camera is **pulled far back**: the whole corridor visible, prints tiny; new title already in place | **Pull-back → pan → push-in** choreography |
| 11.3 | F05 | A second wipe panel crosses the right; foreground print growing | |
| 11.7-12.9 | F06 | Camera **pushes in** to the new collection's start; foreground print large at left; title settled | Ease-out settle (~1.2 s) |
| 12.3-13.9 | | Prints drift a few % left-right **without a click** | **Idle parallax** (pointer or slow sway) |

[observed] Total click → settled ≈ **3.0-3.4 s**; the **pull-back peaks at ≈ 2.0 s**; the title swaps at ≈ 0.8 s. The arrows stay active during the move (the user can queue another).
[A] Use the same three-beat choreography for **theme-to-theme** moves; shorten to **1.6-2.0 s** on mobile/T2; the pull-back is a *camera dolly*; wipe layers use the **panorama of the incoming theme**, pre-blurred.

**F07 · `07-title-ghost-in` (15.1).** [observed] When the camera approaches the first collection again, the **bottom title is a ghost (≈ 25% opacity, blurred)** while the wall plate is already sharp; at 15.5 it is full. [inferred] title opacity is tied to camera settle, not a fixed timer.

**F08 · `08-hover-look-closer-chip` (23.8).** [observed] Hovering a print shows a **small black pill labelled "LOOK CLOSER"** attached to the pointer, with slight lag. The print gets a **brighter spot**; no outline.
[A] A "**Change**" chip over any selectable object; touch: first tap = ring + chip, second action = picker.

**F09-F10 · click a print (24.3-26.8).**
- 24.3 **F09** [observed] the print **fills ~55% of the viewport**; the camera has flown in with a slight yaw; neighbours at the edges are strongly foreshortened (wide FOV).
- 24.8 → 26.8 **F10** [observed] camera **eases to rest** (~0.8-1.0 s to the final framing); a **handwritten-style placard** fades in at the lower-left of the print (artist name, title). Title and CTA below remain.
[A] Selecting an item in the room = **dolly + yaw to frame it**, ring + label, then the picker; keep the surrounding room visible.

**F11-F13 · enter the collection (27.0-30.5).**
- 27.0 [observed] user clicks **ENTER THE COLLECTION →**; gallery still visible.
- **27.5 F11** [observed] the view is **cut to black within ≈ 0.5 s**; only the **new title** (top centre) and a one-line description with "Read more" appear; a **tiny white dot** sits bottom-centre (progress indicator); the newsletter card persists.
- 27.8-28.5 **F12** [observed] **prints hang in** from the right: each pinned to a **thin curved string** with a clothespin, rotated a few degrees, **fading from ≈ 20% to 100% over ≈ 0.6 s** while sliding left (stagger ≈ 0.1 s).
- 29.0-30.5 **F13** [observed] the line **scrolls left**; prints **tilt with velocity (±8°)**, like swinging on the string; the print nearest centre is brightest and larger; at 30.5 the others dim.
[A] The **Design Line** (saved designs, portfolio, compare) uses this pattern (D-11).

### Scene B: Product page (0:30-0:38; 2:50-3:30; 4:57-5:00)

**F14 · `14-product-page` (32.8).** [observed] **Two columns.** Left: the print at modest size with a counter (`1/3`), a round **"View in Room"** button and a bookmark icon. Right: a **huge condensed title**, subtitle, price, a pill badge ("Limited Edition of 5"), a paragraph with **Read more**, then **option groups** in hairline chips: **Paper**, **Size**, **Signature**, **Frame** (a *second row appears when Framed is selected: frame colour*). A white full-width **ADD TO BAG** button with quantity stepper, then three **accordions** (Paper & Sizes, Delivery Info, Returns Policy). Below: "GET THE COLLECTION".
- [observed] **The left image is sticky** while the right column scrolls (33.4, 36.4, 37.0), then scrolls away at the section end (34.0).
- [observed] Selecting **Frame** options updates the preview (3:18-3:24).
[A] Item picker (desktop): sticky preview + option chips (finish, size, material) + accordions ("What you can change", "Dimensions", "Care") + "Add to design".

**F15 · `15-you-may-also-like` (35.8).** [observed] Four **tall portrait cards** in a row, caption under each (title in display, category in grey); hover brightens. Scroll is **smoothed** (the page glides).

**F29 · `29-ar-modal-qr` (240.6, held to 4:54).** [observed] **View in Room** opens a **centred modal over a blurred, dimmed page** (≈ 12-16 px blur + ≈ 70% black): "SEE IT IN YOUR WALL", copy "Scan this with your phone's camera. The print opens at its real size, ready to place.", a **QR code**, a small note about iPhone / Android ARCore, a white **CLOSE** button. Fade/scale-in ≈ 0.25 s. [inferred] WebXR/Quick Look hand-off at **real size**.
[A] Phase 3 "**See it in your home**" for catalogue items; also a **QR hand-off from desktop to phone** ("Continue on your phone").

### Scene C: Collections, search, list view (1:18-1:40; 3:44-3:57)

**F17 · `17-search-collections-dropdown` (83.6).** [observed] Clicking Search opens a **dropdown panel** under the input: eyebrow "BROWSE COLLECTIONS" and **hairline chips**; ≈ 0.15 s fade/slide; the page behind stays visible.
[A] **Command palette (`Ctrl/Cmd K`)** across slots, items, materials and themes ("Velvet curtains", "Walnut", "Japandi").

**F18 · `18-clothesline-collection` (85.5-86.0).** [observed] Collection page: title top-centre, description, **Read more**, **GALLERY | LIST** pill; prints on the string slide in from the right with **±10° tilt**; an **index and progress line** bottom-left ("CASE 022 — price") with a thin underline progress bar; mono hint bottom-right.

**F19 · `19-list-view-glitch-reveal` (86.5-88.5).** [observed] Toggling **LIST** swaps layouts: title/description move **left-aligned and large**; each item is a **row**: thumbnail left, name centre, price right, hairline separators. As rows enter/scroll, the **image shows an RGB-split / scan-line distortion at the clipped edge** (88.0) and **resolves clean** when it settles. [inferred] a scroll-velocity-driven displacement/chromatic-aberration effect on the image planes.
[A] Use sparingly: **1-2 px chromatic shift, ≤ 250 ms**, on **list and portfolio image reveals only**; never on the room or swatches; off for reduced motion and T2.

### Scene D: Page transitions and the about page (1:40-2:40)

**F20-F22 · `20-page-transition-black`, `21-about-blur-in`, `22-about-sharp` (100.6-103.3).** [observed]
- 100.0-100.6 the old page **dims to ≈ 40% with a tint of the active image's colour**.
- 100.9-102.1 **pure black, ≈ 1.2-1.5 s** (route load); a **thin white curved line** (pointer trail) appears from 102.1.
- **102.4 F21** the new page appears with **headline words blurred (≈ 12 px) and ≈ 40% opacity**; the **duotone portrait** is already visible.
- **102.7-103.3 F22** the text **resolves to sharp** over ≈ 0.6 s; split name left and right of the face, a nickname in quotation marks above, body copy below at small size.
[A] Route transition = **dim-to-black (≈ 0.35 s) → blur-to-sharp reveal (≈ 0.6 s)**; our pages are static so the black can be near-zero.

**F23 · `23-logo-orbit-ring` (2:36-2:45).** [observed] "COMMISSIONED BY" followed by **a ring of client logos in an ellipse around the portrait**, rotating slowly (positions differ between 2:33 and 2:42); small arrowheads at the extremes. [A] "As featured / press" ring (**hidden until real**, AGENTS rule 2).

**F24-F25 · `24-coverflow-3d-carousel`, `25-coverflow-rotated` (111.0-115.0).** [observed] "SELECTED PROJECTS": a **3D coverflow**: the centre card faces the viewer; neighbours are **rotated ≈ 55-70° about the vertical axis, receding and overlapping**; a swap **swings a card from edge to centre with rotation + scale + slide (~0.5 s)**; prev/next circle buttons and "SEE MORE ↗" below. At 111-112 a card appears **mid-rotation, edge-on**.
[A] Portfolio highlights and the **interest/theme chooser** (Music / Travel / Film / Art) as a coverflow of arch cards.

**F26 · `26-mobile-layout` (2:09-2:30).** [observed] Mobile viewport in DevTools: **top bar reduced to logo mark left; search, bag with count, hamburger right**; the name **stacks vertically** over the portrait; body text drops below; the page remains **black, type-led, single column**; logos in a **2-row strip** instead of a ring. [A] Our mobile theme picker: stacked hero then a horizontal snap list of arch cards.

### Scene E: Cart, empty states, help, checkout (2:57-3:42; 5:36-5:51)

**F27-F28 · `27-cart-drawer-sliding`, `28-cart-drawer-populated` (179.3-180.9).**
- 179.3 pressing **ADD TO BAG**: the button **flashes light grey** (pressed state ≈ 150 ms).
- 179.7 **F27** a **right-hand drawer slides in** (≈ 0.35 s ease-out); the **page behind blurs (≈ 10 px) and dims**; the drawer shows **"YOUR BAG IS EMPTY"** for ≈ 0.3 s.
- 180.1-180.5 **F28** the **item row appears** with a brief **row highlight**; subtotal, a white **GO TO CHECKOUT** button, a support line; **close ×**.
- [inferred] optimistic UI: open first, populate when the cart responds.
[A] **"Your design" drawer**: items/materials summary, palette chips, **Request a consultation**, WhatsApp, share; the stage behind is blurred but still faintly visible.

**F30 · `30-empty-state-auctions` (3:27-3:42; 224.0).** [observed] A **hairline wireframe of an empty gallery wall** (four frames), eyebrow "CHECK BACK", display "NOTHING IS UP JUST NOW", one explanatory line, and a "HAVE A LOOK ROUND THE SHOP →" link. Slow fade (≈ 0.8 s).

**3:30 Help menu.** [observed] **Dropdown** from "Help": contact email, then rows "ORDERS & DELIVERY", "RETURNS & DAMAGE", "PRINTS & PRODUCTS", "ARTIST INQUIRIES", each with a one-line description; hairline separators; ≈ 0.15 s fade.

**F31 · `31-checkout-nearly-there` (5:39-5:51).** [observed] **"NEARLY THERE"** heading; numbered sections **01 CONTACT** (Sign in / Continue as guest cards), **02 DELIVERY**, **03 PAYMENT**; sticky **YOUR ORDER** summary card on the right; underline-style fields; a large grey **PAY** button that activates when valid.
[A] The consultation form uses **numbered sections + a sticky summary (the design card)**.

### Scene F: Legal pages (0:36-1:06)

**F16 · `16-legal-terms-toc` (45.0).** [observed] A huge condensed **title** ("TERMS OF SERVICE") and intro; below, **two columns: a sticky numbered table of contents (01…17) on the left**, long-form sections on the right with **display subheads**; a hairline **callout card** for "Contact us". The TOC **highlights the current section** while scrolling (0:48-1:03).
[A] Privacy/Terms/Shipping use this layout.

### Scene G: Appearance toggle (5:30-5:36)

**F32 · `32-light-mode` (5:33).** [observed] The moon icon switches the shop to **white background, black text** ("YOU MAY ALSO LIKE" on white); same layout, same cards.
[A] Not a site theme: an **appearance toggle for the stage surround only** (Ivory ↔ Burgundy night) so a client can judge colours against a neutral light or dark ground.

### Scene H: Back in the gallery (5:18-5:30)

**F33 · `33-gallery-zoom-multi` (5:23-5:25).** [observed] After switching collection, the camera **pushes in so three prints fill the view**, strongly foreshortened; the hover chip text **changes per target** ("LOOK CLOSER" over a print, a different label over another); the title ghosts out while moving and returns when settled (323.0 → 324.0). The top-right Gallery/List pill and the bottom hint text remain.

---

## 4. Patterns extracted (the pattern library)

| ID | Pattern | Source frames | Used for Auréve |
|----|---------|---------------|-----------------|
| **R1** | **Curved gallery corridor**, arched spot-lit alcoves, camera on a rail; prev/next + scroll/drag | F01-F07, F33 | **Gallery of Rooms** (theme picker); portfolio room |
| **R2** | **Pull-back → pan → push-in** camera choreography with title cross-fade and glass wipe | F02-F06 | Theme-to-theme and viewpoint moves |
| **R3** | **Pointer chip** that names the action ("LOOK CLOSER") | F08, F33 | "Change" chip on selectable objects |
| **R4** | **Fly-in to frame** a selected object + **placard** | F09-F10 | Selecting an item in the room |
| **R5** | **Fade-to-black with a tiny progress dot**, then staggered reveal | F11-F12 | Enter-the-room portal, Design Line entry |
| **R6** | **Clothesline** rail: pinned prints on a curved string, velocity tilt, centre emphasis, index/progress line | F12-F13, F18 | **Design Line**: saved designs, compare, before/after |
| **R7** | **Gallery \| List** view toggle | F01, F18-F19 | Portfolio, saved designs, catalogue |
| **R8** | **Scroll-velocity image distortion** (RGB split) | F19 | Portfolio/list reveals only, subtle |
| **R9** | **Sticky-media product layout** with option chips + accordions | F14 | Item picker, shop (P3) |
| **R10** | **Blur-and-dim backdrop** drawer and modal | F27, F29 | "Your design" drawer, consult sheet, QR hand-off |
| **R11** | **Optimistic drawer** (open then populate) | F27-F28 | Save/consult |
| **R12** | **Command palette** (`Ctrl K`) with collection chips | F17 | Catalogue and theme search |
| **R13** | **Dim → black → blur-to-sharp** route transition; **pointer trail** | F20-F22 | Marketing page transitions (desktop) |
| **R14** | **Split-name hero** with duotone portrait; **logo ring** | F21-F23 | About, press (hidden until real) |
| **R15** | **3D coverflow** carousel | F24-F25 | Portfolio highlights, interest chooser |
| **R16** | **AR/QR hand-off** at real size | F29 | Phase 3 "See it in your home"; desktop → phone continue |
| **R17** | **Numbered, sticky-summary forms**; **numbered sticky TOC** | F31, F16 | Consultation form; legal pages |
| **R18** | **In-character empty states** | F27, F30 | All empty states |
| **R19** | **Utility bar**: search (with shortcut), currency, appearance, saved, account, bag | F35 | Header (P2+); configurator toolbar |
| **R20** | **Mono micro-labels** for hints | F36 | Hints and eyebrows (Jost tracked caps) |
| **R21** | **Idle parallax** on the gallery | F01, F06 | Panorama and gallery (never while judging, MOTION §1.8) |

---

## 5. Motion measurements (estimates ±0.4 s)

| Interaction | Total | Key beats |
|-------------|------:|-----------|
| Gallery next/prev | **≈ 3.0-3.4 s** | title swap ≈ 0.8 s; glass wipe ≈ 1.6-2.4 s; **peak pull-back ≈ 2.0 s**; settled ≈ 3.2 s |
| Click print → framed | **≈ 0.8-1.0 s** | ease-out; placard fades in after ≈ 0.6 s |
| Enter collection | **≈ 0.5 s** to black, then **≈ 0.6 s** staggered reveal | dot at black; prints stagger ≈ 0.1 s |
| Clothesline scroll | continuous | tilt ∝ velocity, ±8-10°; centre item emphasised |
| Route change | black ≈ 1.2-1.5 s (load) + **≈ 0.6 s blur-to-sharp** | blur ≈ 12 px → 0, opacity 40% → 100% |
| Drawer open | **≈ 0.35 s** | backdrop blur ≈ 10 px + dim; content populates +0.3-0.4 s |
| Modal open | **≈ 0.25 s** | fade + slight scale |
| Dropdowns | **≈ 0.15 s** | fade + 4-8 px slide |
| Coverflow swap | **≈ 0.5 s** | rotateY + scale + slide |
| Empty-state reveal | **≈ 0.8 s** | slow fade |
| List image reveal | **≈ 0.25-0.4 s** | RGB split → clean |

---

## 6. Design direction for Auréve (what to take, how to adapt)

### 6.1 The headline decision: a **Gallery of Rooms** (DECISIONS D-11)
Auréve's front door is a curved, ivory-walled gallery whose **arched alcoves frame the theme rooms** (Japandi, Contemporary Luxury, Music, Travel, Film, Art, Neutral).

| Reference | Auréve |
|-----------|--------|
| Cream gallery walls | **Ivory walls** (`#FAF7F2`-`#F2ECE2`): neutral enough to show room colour accurately |
| Near-black void above | **Burgundy-950** (`#2A000A`) night "sky" with faint flowing gold lines |
| Dark glossy floor | **Deep burgundy-black polished floor** with soft reflections and a pool of light under the title |
| White spot pools | **Warm gold-tinted light pools** (`#FFE3B8` at low opacity) |
| Plain alcove edge | **Gold hairline double arch** around each alcove (the brand arch) |
| Art prints | **Room renders / panoramas** of each theme |
| Collection plate | **Theme plate**: theme name (display serif caps), "3 rooms", one-liner |
| "ENTER THE COLLECTION →" | **"Enter the room →"** (gold underline) |
| Round ← → | Round ivory buttons with gold hairline |

**Where it lives (performance rule):**
- **Home hero:** a **pre-rendered loop/panorama of the gallery** (no three.js, AGENTS rule 11), CSS parallax, clickable arch window.
- **Theme step in `/visualise`:** the **live WebGL gallery** loads after intent (T1/T2); T3 gets a **2D arch-card coverflow** (R15). Alcove images are the theme panoramas needed elsewhere anyway.

### 6.2 Entering the room (R5 + the arch portal)
Selecting a theme: the camera **flies in to the alcove (R4)**, ivory/burgundy fade (≈ 0.5 s) with the **star glyph as the progress dot**, then the **arch portal** opens onto the panorama, then the live room (MOTION §4.3).

### 6.3 In the room: transfer R2-R4 directly
- **Viewpoint moves** use **pull-back → pan → push-in** (0.8-1.2 s) with the pointer-chip label changing per target.
- **Selection** = pointer chip **("Change")** + ring; **fly-in to frame** the object and show a **placard** (name, current finish) while the picker opens.
- **Never move the thing being judged**: idle parallax stops while a picker is open.

### 6.4 The **Design Line** (R6/R7) replaces "a list of saved designs"
Saved designs, **compare (up to 5 side by side)**, portfolio before/after and journal highlights **hang as snapshots on a gold-hairline string with brass clips**; **GALLERY | LIST** toggle; index "DESIGN 03 / 05"; centre-weighted emphasis; tilt ≤ 6° (calmer than the reference). List view = editorial rows (thumbnail, theme, date, item count, "Open").

### 6.5 Item pages (R9) and the drawer (R10-R11)
Item picker (desktop): sticky preview + option chips + accordions; mobile: sheet. The **"Your design" drawer** blurs the stage, populates optimistically, and ends in **Request a consultation**.

### 6.6 Utility bar and command palette (R12, R19)
Header (P2+): **Search `Ctrl K`**, **Appearance** (Ivory/Burgundy stage), **Saved designs** (bookmark), **Account**, **"My design" chip** (replaces the bag). Inside the configurator the bar collapses to the Toolbar.

### 6.7 Editorial pages (R13, R14, R17, R20)
Adopt: **type-led pages**, huge display headings, **numbered sticky TOC** for legal, mono-style micro-labels (Jost tracked caps), split-name founder hero (when supplied), logo ring (hidden until real).
Adapt: an **ivory canvas** with burgundy type for About/Services/Journal; **dark burgundy** for hero/footer/CTA bands. The reference is black-and-white; Auréve is burgundy/ivory/gold.

### 6.8 What to **reject or restrict**
| Reference behaviour | Why | Auréve rule |
|--------------------|-----|-------------|
| Newsletter card pops at ~9 s over the stage | Interrupts and overlaps the 3D stage; poor focus management | Show after a save/share or on the Journal; never over the stage; remember dismissal |
| 1.2-1.5 s of pure black between routes | Slow on real networks | Black ≤ 0.35 s; static pages need none |
| RGB-split distortion everywhere | Judged colours must be true | Only portfolio/list reveals; never on the room, swatches or snapshots |
| Cursor trail as a core cue | Decorative; costs frames | Desktop only, optional, off for reduced motion |
| Continuous scene sway | Fights colour judgement | Idle sway only on Home/gallery, off in the room |
| Very dark low-contrast mono hints (≈ 3:1) | Fails AA | Hints ≥ 4.5:1 |
| Heavy real-time WebGL on first paint | Unusable on 1.5 Mbps Android | Pre-rendered hero; live gallery only after intent, tiered |

### 6.9 Mobile (F26)
Top bar: logo mark, search, "My design" chip, menu. Theme picker = **stacked hero then a horizontal snap list of arch cards**; the gallery on phones is a **simplified rail** (3-4 alcoves visible, drag to move, buttons ≥ 44 px). Display names stack vertically. No pointer chips; first tap = ring + label.

---

## 7. Feasibility and performance notes

- The reference gallery is a real-time 3D scene with **roughly 10-20 textured planes**, a curved wall and baked-looking light: a **modest scene**; the cost is mostly **texture bytes** and fill rate.
- Auréve's gallery uses the room budget approach (ARCHITECTURE §6): **baked light, one curved mesh, alcove masks, KTX2 panoramas at 512-1k (≈ 40-80 KB each)**, `frameloop="demand"`, DPR ≤ 1.5.
- **Glass-wipe layers** are DOM/CSS (a pre-blurred panorama image), not shaders; `backdrop-filter` is expensive on low-end Android: **use pre-blurred images on T2**.
- The **clothesline** is **DOM/CSS transforms** (translate + rotate + one SVG string) with velocity from scroll position: no WebGL needed.
- **Coverflow** is CSS `perspective` + `rotateY`; ≤ 7 cards visible.
- **AR hand-off** (P3): glTF/USDZ via WebXR/Quick Look; items need real-size GLB (already required, ASSET-PIPELINE §3.1).
- **Accessibility:** every gallery/line/coverflow has a **list equivalent** (the Gallery | List toggle is itself the fallback), keyboard arrows, visible focus rings and reduced-motion cuts.

---

## 8. Hypotheses H1-H10 (from MOTION.md) resolved against this video

| ID | Hypothesis | Verdict | Evidence |
|----|-----------|---------|----------|
| H1 | Selection = soft glow/outline + floating label | **Partly**: pointer chip + brighter spot, no outline | F08 |
| H2 | Picker = bottom sheet (mobile), side panel (desktop) | **Not shown** (the reference opens a page); our choice stands | F14 |
| H3 | Material/colour change cross-fades ~200-300 ms | **Not shown** | 3:18-3:24 |
| H4 | Item swap = quick scale/opacity swap | **Not shown** | n/a |
| H5 | Lighting presets change over ~0.5-1 s | **Not shown**; the gallery light is constant | n/a |
| H6 | Camera jumps are eased dolly moves, not teleports | **Confirmed**, with **pull-back → pan → push-in** at ≈ 0.8-3 s | F02-F06, F09-F10 |
| H7 | Blur-to-sharp entry | **Confirmed** (route transition) | F21-F22 |
| H8 | UI chrome minimal, stays out of the way | **Confirmed**: slim hairline bar; grey mono hints | F35-F36 |
| H9 | Before/after is a draggable wipe | **Not shown**; the **Design Line + Gallery/List** fits better | F18-F19 |
| H10 | Saving ends in a designed summary card | **Adapted**: drawer with optimistic population | F27-F28 |

New findings with no prior hypothesis: R1 (gallery corridor), R3 (pointer chip), R5 (fade-to-dot), R6 (clothesline), R8 (scroll distortion), R12 (command palette), R16 (QR/AR), R21 (idle parallax).

---

## 9. Verification protocol for the agent

1. Rebuild each motion from §5 in the browser; record 60 fps captures; compare **side by side** with the reference frames at the same timestamps; tune durations and easing by eye.
2. Measure on the **reference Android** (ACCESSIBILITY-PERFORMANCE §1.2): any effect under 30 fps p50 is simplified per MOTION §3.
3. Confirm each reference-inspired effect has reduced-motion behaviour, touch behaviour, a T2/T3 fallback and a keyboard/list equivalent.
4. Never use the reference's artwork, names, copy or layout verbatim; log any doubt in OPEN-QUESTIONS.md.
5. Ask the client (OPEN-QUESTIONS Q30, Q33) which moments in this video she most wants matched.
