# BRAND-ASSETS.md: What Was Extracted, What It Is, What It May Be Used For

Every brand asset the client supplied (the logo and three chat screenshots of an AI design tool's brand direction) was
cropped out and filed in `/brand`. This document says what each file is, how good it is, and what the build may do with it.
Related: [DESIGN.md](./DESIGN.md) §3-4 · [CLIENT-SPEC.md](./CLIENT-SPEC.md) §5 · [AGENTS.md](./AGENTS.md) §9 · [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md)

> **Quality warning.** Everything here is a **raster extracted from a phone screenshot or a generated image**.
> The pattern and mock-up crops are ~270-490 px wide. They are **reference and direction, not production artwork.**
> Production needs a vector logo master and redrawn patterns (see §5).

---

## 1. Inventory

| File | Source | Size | What it is | Use |
|------|--------|------|-----------|-----|
| `logo-aureve-interiors-original.jpg` | Client's logo image | 1280×853 | Gold 3D-bevelled monogram **A** (arch doorway + four-point star + swash), wordmark **AURÉVE**, descriptor **INTERIORS**, tagline *The Art of Living Beautifully.*, with a **™**, on burgundy with silk drapes and gold hairlines | **Reference only.** Placeholder until a vector master arrives |
| `logo-lockup-crop.jpg` | crop of the above | 940×630 | Lockup without the silk corners | Reference, mock-ups |
| `logo-monogram-crop.jpg` | crop | 430×330 | Monogram only | Reference for the redraw; favicon concept |
| `logo-wordmark-descriptor-crop.jpg` | crop | 940×210 | AURÉVE + rule + INTERIORS | Typography reference (high-contrast display serif, wide-tracked descriptor) |
| `logo-tagline-crop.jpg` | crop | 690×80 | Tagline in italic serif | Tagline style reference |
| `ref-pattern-flowing-gold-lines.jpg` | Screenshot "2. Signature brand elements" | ~272 px | "The Auréve signature pattern": fine flowing gold lines on dark burgundy, evoking architectural curves, arches and fabric | Direction for hero/section backgrounds |
| `pattern-flowing-gold-lines.svg` | **Rebuilt by us** | vector | Procedural approximation of the above (46 fine curves, burgundy `#2A000A`, gold `#D9A566`). Vector, scalable, tiny | **Usable now** as a placeholder background; tune with the designer |
| `ref-pattern-arch-motif.jpg` | same screenshot | ~272 px | "The architectural arch motif": nested pill-shaped gold arches on burgundy, rows interlocking ("the doorway into a dream space") | Direction. **Needs hand redraw as SVG** (an automatic rebuild was attempted and rejected) |
| `ref-editorial-layout.jpg` | same screenshot | ~272 px | "Editorial layouts" example: white ground, burgundy serif wordmark with emblem, small caps captions, architectural photo bleeding off the right edge. Contains the third-party name *Manolli Studio* | Layout direction only |
| `ref-mockup-business-cards.jpg` | Screenshot "3. Business and marketing assets" | ~490 px | Gold-foil on burgundy business cards; contains *Luxury Edition / Clepine Penty* | Direction only |
| `ref-mockup-letterhead-envelope.jpg` | same | ~490 px | Letterhead, envelope, gold-line arch pattern on burgundy; contains *Beyoot Types* | Direction only |
| `ref-mockup-client-proposal.jpg` | same | ~490 px | Client proposal and cards on beige; contains *Bex Interiors / Haley Beckham Shetty* | Direction for the **design sheet / proposal export** |
| `ref-mockup-packaging-gift-box.jpg` | same | ~490 px | Burgundy gift box with gold ribbon; contains *Vante* | Direction for future packaging |
| `ref-mockup-instagram-templates.jpg` | same | ~490 px | Instagram post template grid, burgundy and ivory | Direction for social templates |
| `ref-mockup-moodboard-3d-renderings.jpg` | same | ~490 px | Mood board and "3D renderings" presentation boards | **Direct input** for the shareable design sheet (C18, C23) |
| `brand-tokens.json` | Sampled | n/a | Colour tokens and sampled values (see §3) | Seed for `design-tokens.ts` |

The client's **creative direction text** (screenshot 3) is transcribed into §2 and CONTENT §1.

## 2. The creative direction, verbatim (client-supplied from a design assistant)

> **My creative direction for Auréve.** I want three things to remain consistent:
> 1. **Regal:** Burgundy, royal purple and gold should give the brand its distinctive personality.
> 2. **Architectural:** Arches, elegant lines and spatial details should connect the identity to interior design.
> 3. **Editorial:** The typography, layouts and photography should feel like a luxury interiors publication.
>
> One important branding decision: I recommend **AURÉVE STUDIO** as the parent brand name, with **AURÉVE INTERIORS** as its interior design identity. This gives you room to expand into art, décor, furniture and your future digital design platform.
>
> My next priority would be creating a complete visual brand board showing the logo variations, typography, patterns, business cards, social media templates and stationery together, so you can give one consistent reference to your graphic designer and website developer.

The same design assistant's asset list names: **logo variations, brand seal (circular emblem for certificates, packaging and stamps), typography system (elegant serif headings paired with a clean modern sans-serif)**, the two patterns above, editorial layouts, and **business cards, letterheads and envelopes, client proposal templates, packaging and gift boxes, Instagram templates, mood boards and project presentations.** These are the brand-collateral deliverables a designer should produce; the website consumes only a subset (§4).

Implications taken into the suite: the **Regal / Architectural / Editorial** trio is the design rubric (DESIGN §1); the **STUDIO-parent, INTERIORS-identity** structure is recorded in DECISIONS D-10; the platform is explicitly "your future digital design platform", which is this build.

## 3. Colour evidence (measured, not guessed)

| Where | Measured | Token it informs |
|-------|----------|------------------|
| Logo background | `#2E000A` (range `#2A000A`-`#34000C`) | `--burgundy-950` |
| Business-card burgundy | `#58222D` (20th pct `#4E1822`, 80th `#682E38`) | `--burgundy-800/700` |
| Flowing pattern background | `#2D0506` | `--burgundy-950` |
| Logo gold | midtone `#DDA86F`, highlights `#F4C285`, shadows `#C28B54` | `--gold-400/300` |
| Pattern hairline gold (thin lines blend with background) | `#AE9172` | do **not** use as a solid token |
| Royal purple | **not present** in any supplied image | `--purple-700 #5B2A86` is a proposal (the screenshots show a deep plum folder/cover only) |

Gold in the logo is **warm champagne with copper shadows**, not yellow. In flat UI use `--gold-400 #D9A566` for ornament and
`--gold-300 #E3C27A` for small text on burgundy.

## 4. What the website may use, and how

| Need | Use | Condition |
|------|-----|-----------|
| Header/footer logo | Wordmark **AURÉVE** set live in the display serif as a placeholder SVG; **swap in the vector master when received** | Do not embed the JPEG logo; it has a baked bevel, shadows and ™ |
| Favicon / app icon | Monogram redraw (arch-A) in flat gold on burgundy | Redraw by designer; JPEG crop is reference |
| Hero/section background | `pattern-flowing-gold-lines.svg` at low opacity behind ivory/burgundy sections | Placeholder; designer may refine |
| Arch motif | CSS/SVG arch **shape language** (stadium-top arches) for frames, hotspots, section dividers, the *room entrance* transition | Redraw; arch is also the product metaphor ("doorway into a dream space") |
| Editorial pages | Layout direction from `ref-editorial-layout.jpg`: ivory ground, burgundy serif, gold hairlines, bleed photography | Never copy content or the *Manolli* mark |
| Design sheet / proposal export | Layout direction from the proposal and mood-board mock-ups | Never reuse their sample text or brand names |
| OG/share images | Burgundy field + flowing lines + wordmark + the visitor's design snapshot | Generated server-side |

**Never ship** any `ref-*` file in the public site. They contain other companies' names (*Luxury Edition, Clepine Penty, Beyoot Types, Bex Interiors, Haley Beckham Shetty, Vante, Manolli Studio*), were generated by an AI tool, and are low resolution.

## 5. Production asset requests (add to CLIENT-QUESTIONNAIRE)

1. **Vector logo master**: SVG + PDF + AI; primary lockup, monogram, wordmark only; descriptor variants INTERIORS / STUDIO; versions in full-colour gold, flat gold, one-colour burgundy, one-colour white, and reversed on burgundy and ivory. **No ™ unless the mark is registered.**
2. **Brand seal** (circular emblem) for certificates, stamps, packaging.
3. **Pattern pack**: arch motif and flowing-line pattern as seamless SVG tiles, plus a single-line arch frame.
4. **Typography**: licensed display serif + sans-serif pair with Latin-Extended coverage (É required), web-font licence for self-hosting.
5. **Brand board** (the design assistant's own "next priority"): palette, type, pattern, logo clear-space and minimum sizes, one-page usage rules.
6. **Social, stationery and proposal templates** as editable files.
7. Written confirmation of **trademark status** and who owns the logo copyright (an AI-generated image may carry unclear authorship; ask the designer to confirm the logo is original or properly licensed).

## 6. Risks specific to the supplied assets

| Risk | Note |
|------|------|
| **Authorship/licence of AI-generated logo** | Ownership and trademarkability of AI-generated imagery is uncertain and varies by jurisdiction. Not legal advice: have the client's lawyer review before filing or printing |
| **Logo built for a render, not a system** | 3D bevel, gradients and shadows break at small sizes and in one colour; needs flat versions |
| **Resolution** | Pattern crops ≈ 270 px: cannot be upscaled for 1080p+ backgrounds |
| **Third-party names in mock-ups** | See §4 |
| **No purple** | Palette has three of its four named colours present; purple needs designer judgement |
