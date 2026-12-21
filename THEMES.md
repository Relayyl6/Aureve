# THEMES.md: Theme Packs

A **theme** is a starting point, not a cage (CLIENT-SPEC §8): it sets palette, materials, décor, lighting and mood; the visitor changes any of it. Themes are **data** (ARCHITECTURE T-09, DATA-MODEL `themes` + `theme_items`) and load lazily.
Related: [DECISIONS.md](./DECISIONS.md) D-07, D-08 · [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) · [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) · [ROOM-SPEC-LIVING-01.md](./ROOM-SPEC-LIVING-01.md) · [DESIGN.md](./DESIGN.md) §2

> All palettes, defaults and copy are `[PROPOSED]`. Material and item names are the client's, verbatim. Heritage textiles and religious/IP-sensitive items follow AGENTS rules 17-18.

---

## 1. The four themes (Phase 1) and what the workbook says about them

| Theme | Workbook support | Our reading |
|-------|-----------------|-------------|
| **Japandi / Wabi-Sabi** | 10 materials tagged *Japandi* (Light oak, Whitewashed wood, Bleached wood, Bamboo, Linen, Limewash, Earth tones, Stoneware, Raku, Paper (washi)); **53 items** keyword-tagged | Well supported by materials; items are mostly the neutral library restyled |
| **Contemporary Luxury** | 15 materials tagged *Contemporary Luxury* (Polished brass, Champagne gold, Gunmetal, four marbles incl. Nero Marquina, plus Onyx, Velvet, Silk, Smoked glass, Lacquer, Burgundy/Purple/Gold families); **73 items** | Best aligned with the brand palette |
| **Personalised Lifestyle** | **9 materials**, all *African and heritage textiles*; interests (music, travel, film, art) have **no materials** of their own; items keyword-tagged: Music 35, Travel 25, Film 23, Art 77 | Interests are **item and palette packs**, not material sets (D-07) |
| **Neutral** | n/a (brief: a theme-free start) | Clean baseline; also the comparison reference |

**Open observation (OPEN-QUESTIONS Q27):** the workbook files the 9 heritage textiles under *Personalised Lifestyle*, and no theme celebrates Nigerian/African interiors directly. For an Abuja studio with a diaspora audience that is likely the most resonant theme of all. Recommendation: offer **"Heritage / Afro-contemporary"** as a fifth theme in Phase 2 (client decision), built on the commissioned textiles and makers (CLIENT-QUESTIONNAIRE #20).

## 2. Theme tokens (stage accent zone only)

`--theme-accent` is used for chips, the selection-ring tint, thin mood bands and swatch ordering **inside the stage frame**; it never replaces brand burgundy/gold in nav, CTAs or logo. All accents must reach **≥ 3:1 on ivory** (`#FAF7F2`) for UI and **≥ 4.5:1** if used for text.

| Theme | Accent | Ratio on ivory | Wash (stage band) |
|-------|--------|---------------:|-------------------|
| Japandi / Wabi-Sabi | `#6B7455` | 4.62 : 1 | `#EFEBE0` |
| Contemporary Luxury | `#7A1F36` | 9.46 : 1 | `#F1E6E8` |
| Lifestyle: Music | `#9A6A12` | 4.42 : 1 | `#F2EAD9` |
| Lifestyle: Travel | `#8A4B2D` | 6.29 : 1 | `#F2E7DD` |
| Lifestyle: Film | `#1B2A49` | 13.33 : 1 | `#E6E8EE` |
| Lifestyle: Art | `#5B2A86` | 9.27 : 1 | `#EDE7F2` |
| Neutral | `#8A6A2A` | 4.71 : 1 | `#F2ECE2` |

## 3. Theme packs: default fills for the Phase 1 living room

Slots/surfaces per ROOM-SPEC-LIVING-01. "Owner" and "Renter" columns differ only where a `permanent` item is replaced by a `removable`/`landlord-approval` equivalent so the **renter default is still beautiful**.

### 3.1 Japandi / Wabi-Sabi: *Quiet warmth, natural texture, imperfect beauty.*

| Element | Owner default | Renter default |
|---------|---------------|----------------|
| Palette | Warm white and ivory, Cream and beige, Earth tones (terracotta, clay, sand), Natural neutrals, Taupe and greige | same |
| Walls | `wall_main` Limewash (warm white) | same (Limewash is L) |
| Feature wall | Fluted wood panelling (Light oak) *(P)* | Limewash accent in Earth tones *(L)* |
| Floor | Hardwood: Light oak *(P)* | Hardwood shown as the room's fixed floor (picker hidden) |
| Ceiling | plain, Warm white | same |
| Sofa | Three-seater, **Linen** upholstery, Light oak legs | same |
| Chairs | Accent chair, Bouclé or Linen | same |
| Coffee table | Round, Light oak or Travertine top | same |
| Rug | Large area rug, **Jute** | same |
| Curtains | Sheer curtains, Linen | same (no drapes) |
| Lighting default | Daylight → Golden hour; floor lamp with Paper (washi) shade; no cove | same |
| Décor | Stoneware table vase, Pampas grass, Ceramic planter (Stoneware/Raku) with Fiddle leaf fig, Abstract sculpture (Stoneware), Decorative bowl (Wood), books in neutral spines | same |
| Art | Abstract painting or Framed art print (low-contrast, earthy) | same |
| Metal | Matte black or Bronze, sparingly | same |
| Preferred materials | Light oak, Whitewashed wood, Bleached wood, Bamboo, Linen, Jute, Seagrass weave, Limewash, Microcement, Travertine, Stoneware, Raku, Paper (washi), Cork | |

### 3.2 Contemporary Luxury: *Deep colour, rich fabric, polished detail.*

| Element | Owner default | Renter default |
|---------|---------------|----------------|
| Palette | Burgundy and wine, Gold and champagne, Charcoal and black, Warm white and ivory, Royal purple and plum (accent) | same |
| Walls | `wall_main` Warm white, Matte emulsion | same |
| Feature wall | Accent feature wall in **Venetian plaster, Burgundy and wine** *(L)*, or Fluted panelling in Dark walnut *(P)* | Accent feature wall in Burgundy matte *(L)* |
| Floor | Hardwood: Dark walnut, or Porcelain (stone-look) *(P)* | fixed |
| Ceiling | **POP tray + cove** *(P)* | plain with downlights |
| Sofa | **L-shaped sectional, Velvet** (Burgundy or Charcoal), brass legs | Three-seater, Velvet |
| Chairs | Accent chair, Bouclé or Velvet | same |
| Coffee table | Round, **Nero Marquina marble** top, Brushed/Champagne brass frame | same |
| Rug | Large area rug, Wool, Ivory with gold-tone pattern | same |
| Curtains | **Sheer + Velvet drapes** layered, Polished brass rod *(L)* | same |
| Lighting default | **Warm evening**; pendant in Polished brass or Smoked glass; cove on | pendant + lamps |
| Décor | Decorative bowl (Onyx/Brass), Abstract sculpture (Brass/Marble), Table vase (Smoked glass), Round mirror (Antique brass) | same |
| Art | Abstract painting in deep tones | same |
| Preferred materials | Velvet, Silk, Carrara/Calacatta/Nero Marquina/Emperador marble, Onyx, Polished brass, Champagne gold, Gunmetal, Smoked glass, Lacquer, Venetian plaster | |

### 3.3 Personalised Lifestyle (parent): choose 1-2 interests, or *Describe your own*

Common rules: **generic objects only, no third-party IP**; neutral base (Neutral fills) restyled by the interest pack; interests are `theme_items` over the same slots; free text is stored on the enquiry and read by the studio (no auto-generation in P1).

| Interest | Intent | Palette | P1 default fill | Items that complete the pack (later waves) |
|----------|--------|---------|-----------------|--------------------------------------------|
| **Music**: *A home that sounds like you.* | Warm, textured, a little amber | Charcoal and black, Mustard and ochre, Burgundy and wine, Warm greys | Media console + Soundbar as hero; Walnut/Cork accents; Corduroy cushions; Abstract painting (sound-wave style, original); Floor lamp (brass); Warm evening | Vinyl record collection, Turntable, Hi-fi speakers, Acoustic panels, Guitar/Piano/Drum décor, Record shelf, Headphone stand |
| **Travel**: *Collected places, carried home.* | Layered, earthy, global | Earth tones, Sage and olive green, Natural neutrals, Teal and petrol | Gallery wall set (map-style generic art); Rug in Mudcloth/Kilim-style pattern; Rattan weave/Jute; Monstera + Ceramic planter; Warm Golden hour | Globe, World map art, Display luggage, Vintage camera, Compass, Kilim/Moroccan/Persian rugs, Travel memorabilia shelf |
| **Film**: *Warm light, deep velvet, a little drama.* | Cinematic, enveloping | Navy and midnight blue, Charcoal and black, Burgundy and wine, Gold and champagne | **Velvet curtains** (deep), Wall-mounted TV + Soundbar, dark `wall_main` (Matte), Accent feature wall; Night/Warm evening | Projector + screen, Recliner, Wall sconces, Star projector, Popcorn-corner props, Blackout curtains, Generic framed stills (original) |
| **Art**: *A gallery you can live in.* | Calm walls, strong objects | Warm white and ivory, Charcoal and black, Royal purple (accent), Gold and champagne | Gallery wall set, Abstract painting, Framed art print, Abstract sculpture, Decorative bowl; Daylight; floor lamp as a picture light | Plinths, Easel, Track lighting/spotlights, Picture lights, Oversized statement art, Triptych/diptych art |

P1 library rows already keyword-tagged to each interest: **japandi**: Limewash finish, Fluted wood panelling, Pampas grass, Ceramic planter; **luxury**: Velvet curtains; **music**: none; **travel**: none; **film**: Velvet curtains; **art**: Framed art print, Abstract painting, Gallery wall set, Abstract sculpture.
Interests that name real brands, teams, franchises or artists (football club, anime, a specific band) are **out of scope** for the configurator (IP-HIGH, ITEM-LIBRARY §6); they require a separate per-licence arrangement.

### 3.4 Neutral: *Start from a clean slate.*

Warm white walls (Matte emulsion), light-oak hardwood, three-seater sofa in a mid-grey Performance fabric, jute rug, sheer curtains, daylight. No theme accent (uses gold-700). It is the **comparison baseline** for "Compare with start".

## 4. Theme behaviour rules

1. Picking a theme **sets a full valid design** for the room (defaults above) and reorders pickers so theme materials/items appear first; **nothing else is hidden** (a Japandi visitor can still pick velvet).
2. Switching theme **mid-design** asks: *Keep my choices* (only re-orders pickers and retints the accent) or *Restyle the room* (applies the new defaults; undoable).
3. Renter mode never shows a `permanent` option, in any theme (D-06).
4. A theme **cannot publish** unless: every referenced item/material is published; defaults pass server validation in all four lighting presets; accent ≥ 3:1 (and ≥ 4.5:1 where text); copy present; mood image ≤ 80 KB.
5. Themes ship **independently** of code (data + assets). Adding a theme needs no release (D-09).
6. **Colour fidelity:** theme swatches carry the standard disclaimer.

## 5. Per-theme analytics (privacy-safe)

`theme_selected`, `theme_switched`, `theme_restyle_confirmed`, `design_saved{theme}`, `consult_requested{theme}`: feeds the admin "top themes" strip and tells the studio which interests to build next.

## 6. Appendix: library rows keyword-tagged to each theme (all waves)

*Generated by the classifier (ITEM-LIBRARY §1). Heuristic, multi-label, editable in admin; rows not listed are theme-neutral.*

### Japandi / Wabi-Sabi (53 rows)

**P1** (4): Limewash finish #464; Fluted wood panelling #494; Pampas grass #744; Ceramic planter #807

**P2a** (3): Decorative pillow sham #154; Linen bedding set #166; Bud vase #715

**P2b** (2): Pinboard or cork board #273; Cork wall #507

**P2c** (43): Cane or rattan chair #22; Floor cushion seat #29; Japanese floor chair (zaisu) #30; Daybed #35; Nesting coffee tables #46; Low Japanese table (chabudai) #62; Linen cushion #175; Wicker basket #223; Seagrass basket #224; Washing machine #334; Rattan pendant #347; Paper lantern pendant #348; Linen curtains #388; Bamboo blinds #407; Shoji screen #410; Jute rug #421; Polished concrete floor #446; Bamboo flooring #449; Cork flooring #450; Textured sand paint #466; Stucco finish #467; Microcement #468; Concrete finish #469; Slatted wood wall #495; Bamboo panelling #508; Plaster ribbed wall #510; Nok terracotta figure #642; Stone cairn #676; Driftwood piece #677; Ceramic jar #684; Rattan tray #694; Wooden bowls #711; Ceramic vase #717; Rattan-wrapped vase #724; Dried flower bouquet #745; Dried palm leaves #747; Dried hydrangea #758; Bonsai tree #775; Bamboo plant #781; Lucky bamboo #782; Air plants #784; Terracotta pot #808; Concrete planter #810

**P3b** (1): Slow cooker #902

### Contemporary Luxury (73 rows)

**P1** (1): Velvet curtains #387

**P2a** (17): Tufted bench #41; Marble dining table #77; China cabinet #92; Wine cabinet #95; Four-poster bed #109; Canopy bed #110; Tufted headboard #117; Canopy drapes #161; Velvet bedspread #165; Silk pillowcase #167; Modern linear chandelier #344; Candle chandelier #375; Champagne flute #832; Whisky tumbler #833; Decanter #837; Gold cutlery #842; Champagne bucket #872

**P2b** (2): Notebook and journal #270; Venetian blinds #405

**P2c** (53): Curved sofa #7; Chesterfield sofa #8; Wingback chair #15; Bergère chair #25; Fainting couch #27; Glass-top coffee table #48; Marble coffee table #49; Velvet cushion #173; Tasselled cushion #177; Velvet throw #188; Cashmere-style throw #189; Tasselled throw #190; Turntable #306; Chandelier #342; Crystal chandelier #343; Herringbone parquet #439; Chevron parquet #440; Marble flooring #444; Travertine floor #448; Venetian plaster #465; Damask wallpaper #476; Metallic wallpaper #479; Velvet flock wallpaper #480; Marble wall cladding #489; Leather wall panels #500; Mirrored wall panels #502; Tray ceiling #512; Coffered ceiling #513; Mirrored ceiling panel #517; Ceiling medallion #518; Crown moulding #519; Cornice #520; Arched doorway #539; Arched window #548; Oversized statement art #590; Arched mirror #619; Sunburst mirror #621; Ornate gilded mirror #622; Human bust #638; Candelabra #673; Marble object #675; Geode or crystal #678; Antique brass items #683; Ginger jar #685; Decorative urn #686; Brass bell #707; Crystal vase #721; Gold-rimmed vase #722; Marble vase #725; Cut orchids #730; Peonies #732; Potted orchid #776; Oil burner #986

### Music (35 rows)

**P2b** (4): Keyboard #261; Headphone stand #282; Microphone and boom arm #284; Acoustic panels #501

**P2c** (31): Drum table #54; Record shelf #211; Bookshelf speakers #295; Floor-standing speakers #296; Smart speaker #297; Turntable #306; Radio #307; Hi-fi system #308; Vinyl plank flooring #442; Framed album cover #599; Framed vinyl record #600; Music box #671; Retro telephone #698; Gramophone #699; Decorative drum (djembe) #708; Talking drum #709; Acoustic guitar #999; Electric guitar #1000; Bass guitar #1001; Ukulele #1002; Upright piano #1003; Grand piano #1004; Digital keyboard #1005; Violin #1006; Saxophone #1007; Trumpet #1008; Drum kit #1009; Microphone stand #1010; DJ console #1011; Vinyl record collection #1012; Headphones #1013

### Travel (25 rows)

**P2a** (2): Luggage rack #132; Glass globe pendant #349

**P2c** (21): Persian rug #419; Kilim rug #420; Moroccan rug #429; Landscape wallpaper mural #483; Map art #596; Travel photography print #603; City skyline print #604; Hourglass #664; Globe #665; Antique telescope #666; Compass #667; Antique brass items #683; Vintage suitcase #695; Typewriter #696; Vintage camera #697; Surfboard #1034; Camera on tripod #1035; Binoculars #1036; Display luggage #1037; Travel memorabilia #1038; World map #1039

**P3a** (1): Luggage bench #1119

**P3b** (1): Hammock #1075

### Film (23 rows)

**P1** (1): Velvet curtains #387

**P2a** (2): Blackout curtains #386; Blackout roller blinds #404

**P2b** (1): Acoustic panels #501

**P2c** (18): Recliner sofa #12; Recliner chair #20; Home theatre system #298; AV receiver #299; Projector #300; Projector screen #301; Streaming box #309; Wall sconce #358; Neon sign #371; Star projector light #379; Framed quote or typography art #592; Vintage poster #597; Movie poster #598; Neon art #635; Typewriter #696; Vintage camera #697; Gramophone #699; Acoustic guitar #999

**P3a** (1): Neon logo #1131

### Art (77 rows)

**P1** (4): Framed art print #576; Abstract painting #580; Gallery wall set #587; Abstract sculpture #636

**P2a** (2): Bar cart #88; Essential oil bottles #990

**P2b** (4): Printer #276; Track lighting #354; Glass partition #569; Framed certificates #997

**P2c** (53): Ankara-print cushion #180; Smart speaker #297; Smartphone on stand #313; Smart display #315; Spotlights #353; Picture light #359; Smart bulbs #373; Abstract rug #427; Sliding partition #571; Canvas print #577; Oil painting #578; Watercolour painting #579; Landscape painting #581; Portrait painting #582; Still-life painting #583; Pop art print #584; Black-and-white photography print #585; Architectural photography print #586; Triptych (3-panel art) #588; Diptych (2-panel art) #589; Oversized statement art #590; Framed quote or typography art #592; Calligraphy art #593; Line art #594; Botanical print #595; Map art #596; Framed album cover #599; Framed vinyl record #600; Framed football jersey #601; Travel photography print #603; City skyline print #604; Framed Adire or Ankara textile #605; Metal wall art #611; Wall sculpture (3D) #612; Carved wood wall art #613; Resin or epoxy art #614; Acrylic art #615; Picture ledge #629; Neon art #635; Figurine #637; Human bust #638; Head sculpture #639; Horse sculpture #646; Bird sculpture #647; Cat figurine #648; Geometric sculpture #654; Artificial flower arrangement #752; Artificial plant #800; Artificial tree #801; Oil burner #986; Framed puzzle #1018; Art easel #1019; Painting supplies #1020

**P3a** (3): Cubicle partition #1116; Smart lock #1144; Toiletries tray #1147

**P3b** (11): Oil dispenser #913; Toilet (close-coupled) #928; Wall-hung toilet #929; Toilet roll holder #953; Toilet brush and holder #954; Toilet seat #955; Alphabet wall art #1065; Growth chart #1066; Smart thermostat #1154; Smart doorbell #1155; Smart plug #1160
