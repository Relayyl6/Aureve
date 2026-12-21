# MATERIALS-LIBRARY.md: The 141 Materials & Finishes

From the client's workbook sheet **Materials & Finishes** (141 rows, 10 groups). The physically based starting values,
real-world repeat sizes and swatch hexes below are **developer proposals** (`[PROPOSED]`) to be tuned by eye in the spike, using
scanned or photographed reference samples. The machine-readable twin is `data/materials.seed.json`.

Related: [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) · [THEMES.md](./THEMES.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) §4.3, §6 · [ASSET-PIPELINE.md](./ASSET-PIPELINE.md)

## 1. How materials work in the engine

- A **material** is a PBR set (`albedo`, `normal`, `ORM` packed: occlusion/roughness/metalness), KTX2-compressed. Budget **≤ 150 KB per set at 1k**, 512 default on T2.
- **Colour families are not textures.** They are palettes of tints multiplied onto a neutral albedo (paint, fabric, finish), so one tint-capable base serves hundreds of colours.
- **Scale is real-world.** Each material has `realSizeM` (the metre length of one texture repeat): a 60 cm tile is 60 cm.
- **Where a material may be used** is limited by group → allowed parts/surfaces (§2). The server rejects invalid combinations.
- **Reversibility of a material** follows the item or surface it is applied to (ITEM-LIBRARY §3), not the material itself.
- **Colour fidelity:** screens vary; every saved design carries the note "Colours on screen vary; physical samples available at your consultation".

## 2. Group → where it can be applied `[PROPOSED]`

| Group | Rows | Client's "best used on" | Allowed in engine |
|-------|-----:|------------------------|-------------------|
| Wood finishes | 19 | furniture, flooring, panelling, shelving | furniture frames/legs/tops, flooring, panelling, shelving, doors |
| Metal finishes | 14 | handles, taps, lighting, frames, legs | handles, legs, frames, taps, lamp bodies, curtain rods, mirror frames |
| Stone and tile | 19 | floors, walls, worktops, tables, bathrooms | floors, wall cladding/feature walls, table tops, worktops, bathroom surfaces |
| Upholstery fabrics | 20 | sofas, chairs, headboards, cushions, curtains | sofas, chairs, headboards, cushions, curtains, throws |
| Leather and hides | 7 | sofas, chairs, panels, rugs, accessories | sofas, chairs, panels, rugs, accessories |
| African and heritage textiles | 9 | cushions, throws, framed art, table linens, wall hangings | cushions, throws, framed textile art, table linens, wall hangings (commissioned/licensed scans only) |
| Glass and mirror | 8 | tabletops, partitions, vases, mirrors, lighting | table tops, partitions, vases, mirrors, lighting shades |
| Paint and wall finish looks | 10 | walls, ceilings, furniture, doors | walls, ceilings, doors, painted furniture |
| Colour families | 17 | walls, soft furnishings, accents, accessories | tint on paint, fabrics, accents, accessories (not a texture) |
| Ceramics and other materials | 18 | vases, lighting, planters, accessories, furniture | vases, planters, lamp bases, accessories, small furniture |

## 3. Theme fit (client's data)

Any 107 · Contemporary Luxury 15 · Japandi / Wabi-Sabi 10 · Personalised Lifestyle 9. **'Any' is the majority (107)**, so themes mostly differ by *which materials are surfaced first and which defaults are chosen*, not by which materials exist.

## 4. The 141 materials

**Columns:** R = roughness, M = metalness, extras = sheen/clearcoat/transmission, Repeat = real-world texture repeat in metres (blank for colour tints), Theme = client's theme fit.

### Wood finishes (19)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 1 | Light oak | 0.55 | 0.0 |  | 1.0 | Japandi / Wabi-Sabi |
| 2 | Natural oak | 0.55 | 0.0 |  | 1.0 | Any |
| 3 | Smoked oak | 0.55 | 0.0 |  | 1.0 | Any |
| 4 | Walnut | 0.55 | 0.0 |  | 1.0 | Any |
| 5 | Dark walnut | 0.55 | 0.0 |  | 1.0 | Any |
| 6 | Mahogany | 0.55 | 0.0 |  | 1.0 | Any |
| 7 | Teak | 0.55 | 0.0 |  | 1.0 | Any |
| 8 | Ash | 0.55 | 0.0 |  | 1.0 | Any |
| 9 | Beech | 0.55 | 0.0 |  | 1.0 | Any |
| 10 | Pine | 0.55 | 0.0 |  | 1.0 | Any |
| 11 | Birch | 0.55 | 0.0 |  | 1.0 | Any |
| 12 | Maple | 0.55 | 0.0 |  | 1.0 | Any |
| 13 | Cherry wood | 0.55 | 0.0 |  | 1.0 | Any |
| 14 | Iroko | 0.55 | 0.0 |  | 1.0 | Any |
| 15 | Ebony stain | 0.55 | 0.0 |  | 1.0 | Any |
| 16 | Whitewashed wood | 0.70 | 0.0 |  | 1.0 | Japandi / Wabi-Sabi |
| 17 | Bleached wood | 0.70 | 0.0 |  | 1.0 | Japandi / Wabi-Sabi |
| 18 | Reclaimed wood | 0.55 | 0.0 |  | 1.0 | Any |
| 19 | Bamboo | 0.55 | 0.0 |  | 1.0 | Japandi / Wabi-Sabi |

### Metal finishes (14)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 20 | Polished brass | 0.15 | 1.0 |  | 0.5 | Contemporary Luxury |
| 21 | Brushed brass | 0.35 | 1.0 |  | 0.5 | Any |
| 22 | Antique brass | 0.55 | 1.0 |  | 0.5 | Any |
| 23 | Polished gold | 0.15 | 1.0 |  | 0.5 | Any |
| 24 | Champagne gold | 0.30 | 1.0 |  | 0.5 | Contemporary Luxury |
| 25 | Rose gold | 0.30 | 1.0 |  | 0.5 | Any |
| 26 | Chrome | 0.15 | 1.0 |  | 0.5 | Any |
| 27 | Brushed nickel | 0.35 | 1.0 |  | 0.5 | Any |
| 28 | Matte black | 0.60 | 1.0 |  | 0.5 | Any |
| 29 | Bronze | 0.55 | 1.0 |  | 0.5 | Any |
| 30 | Copper | 0.30 | 1.0 |  | 0.5 | Any |
| 31 | Gunmetal | 0.55 | 1.0 |  | 0.5 | Contemporary Luxury |
| 32 | Stainless steel | 0.30 | 1.0 |  | 0.5 | Any |
| 33 | Wrought iron | 0.55 | 1.0 |  | 0.5 | Any |

### Stone and tile (19)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 34 | Carrara marble | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Contemporary Luxury |
| 35 | Calacatta marble | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Contemporary Luxury |
| 36 | Nero Marquina marble | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Contemporary Luxury |
| 37 | Emperador marble | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Contemporary Luxury |
| 38 | Onyx | 0.15 | 0.0 | clearcoat=0.3 | 0.9 | Contemporary Luxury |
| 39 | Travertine | 0.70 | 0.0 |  | 0.6 | Any |
| 40 | Granite | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Any |
| 41 | Quartz | 0.15 | 0.0 | clearcoat=0.3 | 0.6 | Any |
| 42 | Terrazzo | 0.40 | 0.0 |  | 0.8 | Any |
| 43 | Slate | 0.70 | 0.0 |  | 0.6 | Any |
| 44 | Limestone | 0.70 | 0.0 |  | 0.6 | Any |
| 45 | Sandstone | 0.70 | 0.0 |  | 0.6 | Any |
| 46 | Porcelain (stone-look) | 0.40 | 0.0 | clearcoat=0.3 | 0.8 | Any |
| 47 | Zellige tile | 0.70 | 0.0 | clearcoat=0.3 | 0.6 | Any |
| 48 | Encaustic tile | 0.40 | 0.0 |  | 0.6 | Any |
| 49 | Mosaic tile | 0.40 | 0.0 |  | 0.6 | Any |
| 50 | Subway tile | 0.40 | 0.0 |  | 0.6 | Any |
| 51 | Polished concrete | 0.15 | 0.0 |  | 1.2 | Any |
| 52 | Microcement | 0.70 | 0.0 |  | 1.2 | Any |

### Upholstery fabrics (20)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 53 | Velvet | 0.60 | 0.0 | sheen=1.0 | 0.3 | Contemporary Luxury |
| 54 | Bouclé | 0.85 | 0.0 |  | 0.3 | Any |
| 55 | Linen | 0.85 | 0.0 |  | 0.3 | Japandi / Wabi-Sabi |
| 56 | Cotton | 0.85 | 0.0 |  | 0.3 | Any |
| 57 | Chenille | 0.85 | 0.0 | sheen=0.6 | 0.3 | Any |
| 58 | Tweed | 0.85 | 0.0 |  | 0.3 | Any |
| 59 | Jacquard | 0.85 | 0.0 |  | 0.3 | Any |
| 60 | Corduroy | 0.85 | 0.0 |  | 0.3 | Any |
| 61 | Wool | 0.85 | 0.0 |  | 0.3 | Any |
| 62 | Mohair | 0.85 | 0.0 | sheen=0.6 | 0.3 | Any |
| 63 | Silk | 0.40 | 0.0 | sheen=1.0 | 0.3 | Contemporary Luxury |
| 64 | Satin | 0.40 | 0.0 | sheen=1.0 | 0.3 | Any |
| 65 | Faux fur | 0.85 | 0.0 | sheen=0.6 | 0.3 | Any |
| 66 | Sheepskin | 0.85 | 0.0 | sheen=0.6 | 0.3 | Any |
| 67 | Performance fabric | 0.85 | 0.0 |  | 0.3 | Any |
| 68 | Cane webbing | 0.80 | 0.0 | note=woven: use normal map, low sheen | 0.3 | Any |
| 69 | Rattan weave | 0.80 | 0.0 | note=woven: use normal map, low sheen | 0.3 | Any |
| 70 | Seagrass weave | 0.80 | 0.0 | note=woven: use normal map, low sheen | 0.3 | Any |
| 71 | Jute | 0.80 | 0.0 | note=woven: use normal map, low sheen | 0.3 | Any |
| 72 | Raffia | 0.80 | 0.0 | note=woven: use normal map, low sheen | 0.3 | Any |

### Leather and hides (7)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 73 | Full-grain leather | 0.35 | 0.0 |  | 0.4 | Any |
| 74 | Aniline leather | 0.35 | 0.0 |  | 0.4 | Any |
| 75 | Faux leather | 0.35 | 0.0 |  | 0.4 | Any |
| 76 | Suede | 0.90 | 0.0 |  | 0.4 | Any |
| 77 | Nubuck | 0.90 | 0.0 |  | 0.4 | Any |
| 78 | Cowhide | 0.90 | 0.0 |  | 0.4 | Any |
| 79 | Embossed leather | 0.35 | 0.0 |  | 0.4 | Any |

### African and heritage textiles (9)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 80 | Ankara print | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 81 | Adire (indigo resist-dyed) | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 82 | Aso-oke | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 83 | Kente | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 84 | Akwete | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 85 | Mudcloth | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 86 | Raffia (woven) | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 87 | Batik | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |
| 88 | Lace (Swiss voile) | 0.90 | 0.0 | note=commissioned/licensed scan; maker credit | 0.5 | Personalised Lifestyle |

### Glass and mirror (8)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 89 | Clear glass | 0.05 | 0.0 | transmission=0.9 | 0.5 | Any |
| 90 | Tinted glass | 0.05 | 0.0 | transmission=0.9 | 0.5 | Any |
| 91 | Smoked glass | 0.05 | 0.0 | transmission=0.9 | 0.5 | Contemporary Luxury |
| 92 | Frosted glass | 0.50 | 0.0 | transmission=0.9 | 0.5 | Any |
| 93 | Fluted glass | 0.50 | 0.0 | transmission=0.9 | 0.5 | Any |
| 94 | Antiqued mirror | 0.05 | 1.0 | transmission=0.0 | 0.5 | Any |
| 95 | Bronze mirror | 0.05 | 1.0 | transmission=0.0 | 0.5 | Any |
| 96 | Stained glass | 0.05 | 0.0 | transmission=0.9 | 0.5 | Any |

### Paint and wall finish looks (10)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 97 | Matte emulsion | 0.70 | 0.0 |  | 1.0 | Any |
| 98 | Satin | 0.40 | 0.0 |  | 1.0 | Any |
| 99 | Gloss | 0.20 | 0.0 |  | 1.0 | Any |
| 100 | Limewash | 0.80 | 0.0 |  | 1.0 | Japandi / Wabi-Sabi |
| 101 | Venetian plaster | 0.80 | 0.0 |  | 1.0 | Any |
| 102 | Stucco | 0.80 | 0.0 |  | 1.0 | Any |
| 103 | Sand-textured | 0.80 | 0.0 |  | 1.0 | Any |
| 104 | Metallic paint | 0.30 | 0.8 |  | 1.0 | Any |
| 105 | Chalk paint | 0.80 | 0.0 |  | 1.0 | Any |
| 106 | Lacquer | 0.15 | 0.0 |  | 1.0 | Contemporary Luxury |

### Colour families (17)

| No. | Colour family | Seed swatch `[PROPOSED]` | Theme | Notes |
|---:|---|---|---|---|
| 107 | Burgundy and wine | `#5A0F24` | Contemporary Luxury | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 108 | Royal purple and plum | `#5B2A86` | Contemporary Luxury | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 109 | Gold and champagne | `#D9A566` | Contemporary Luxury | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 110 | Warm white and ivory | `#F4EEE3` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 111 | Cream and beige | `#E6D8BF` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 112 | Taupe and greige | `#A99C8F` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 113 | Earth tones (terracotta, clay, sand) | `#B9805A` | Japandi / Wabi-Sabi | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 114 | Sage and olive green | `#8D9A74` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 115 | Forest and emerald green | `#1F5B45` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 116 | Navy and midnight blue | `#1B2A49` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 117 | Dusty blue and sky | `#8CA6BF` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 118 | Blush and dusty rose | `#D8AFA6` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 119 | Charcoal and black | `#2B2A2C` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 120 | Warm greys | `#8E8A86` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 121 | Mustard and ochre | `#C79A2B` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 122 | Teal and petrol | `#1F6670` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |
| 123 | Natural neutrals | `#CDBFA8` | Any | Tint ramp of 5 (lighter to darker) built from this seed in DESIGN tooling |

### Ceramics and other materials (18)

| No. | Material | R | M | Extras | Repeat (m) | Theme |
|---:|---|---:|---:|---|---:|---|
| 124 | Glazed ceramic | 0.45 | 0.0 |  | 0.3 | Any |
| 125 | Matte ceramic | 0.45 | 0.0 |  | 0.3 | Any |
| 126 | Stoneware | 0.45 | 0.0 |  | 0.3 | Japandi / Wabi-Sabi |
| 127 | Terracotta | 0.45 | 0.0 |  | 0.3 | Any |
| 128 | Porcelain | 0.45 | 0.0 |  | 0.3 | Any |
| 129 | Raku | 0.45 | 0.0 |  | 0.3 | Japandi / Wabi-Sabi |
| 130 | Resin | 0.45 | 0.0 |  | 0.3 | Any |
| 131 | Acrylic | 0.45 | 0.0 |  | 0.3 | Any |
| 132 | Rattan | 0.45 | 0.0 |  | 0.3 | Any |
| 133 | Wicker | 0.45 | 0.0 |  | 0.3 | Any |
| 134 | Cane | 0.45 | 0.0 |  | 0.3 | Any |
| 135 | Seagrass | 0.45 | 0.0 |  | 0.3 | Any |
| 136 | Rope | 0.45 | 0.0 |  | 0.3 | Any |
| 137 | Paper (washi) | 0.45 | 0.0 |  | 0.3 | Japandi / Wabi-Sabi |
| 138 | Cork | 0.45 | 0.0 |  | 0.3 | Any |
| 139 | Felt | 0.45 | 0.0 |  | 0.3 | Any |
| 140 | Concrete (cast) | 0.45 | 0.0 |  | 0.3 | Any |
| 141 | Plaster | 0.45 | 0.0 |  | 0.3 | Any |

## 5. Sourcing and licensing

- Prefer **CC0 PBR libraries** for generic woods, stones, metals, plasters and concrete; verify each licence and record it in `assets`.
- **Heritage textiles (9 rows)** and **named stones/finishes** that matter to the brand are **commissioned or photographed in-house** (a scanned swatch plus a normal map), never taken from a stock site without a licence that permits commercial use.
- **Metal finishes** are mostly parameter sets (no texture), so they are nearly free; invest the texture budget in **upholstery, wood and stone**, which clients judge hardest.
- Each hero material needs a **physical reference sample** photographed under neutral light beside a grey card, so the on-screen result can be matched by eye.
