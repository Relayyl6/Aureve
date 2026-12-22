import { SCENE_CATALOG, getCategoryLabel } from "@/lib/scene/catalog";

let cachedCatalogSummary: string | null = null;

/**
 * Generates a compact, authoritative summary of Auréve Studio's live 3D catalogue
 * so the AI always knows exact silhouettes, typical dimensions (in metres), and categories
 * already installed on the platform before deciding between `search_catalog` vs `build_custom_object`.
 */
export function buildSiteCatalogContextSummary(): string {
  if (cachedCatalogSummary) return cachedCatalogSummary;

  const byCategory = new Map<string, string[]>();
  for (const item of SCENE_CATALOG) {
    const dims = `${item.dimsM.w.toFixed(2)}×${item.dimsM.d.toFixed(2)}×${item.dimsM.h.toFixed(2)}m`;
    const line = `${item.id} (${item.name}, ${dims}, ${item.anchor}, parts:[${item.parts.map((p) => p.id).join(",")}])`;
    const list = byCategory.get(item.category) ?? [];
    list.push(line);
    byCategory.set(item.category, list);
  }

  const lines: string[] = [];
  for (const [category, entries] of byCategory.entries()) {
    lines.push(`  • ${getCategoryLabel(category)} (${category}): ${entries.slice(0, 4).join(" | ")}`);
  }
  lines.push(
    "  • SQLite Archive Vault: 130 additional theme-adapted pieces (sofas, swivel armchairs, benches, drum coffee tables, hollow credenzas, architectural bookcases, writing desks, dining tables, beds, hollow nightstands, floor lamps, orbit chandeliers, olive planters) accessible seamlessly via `search_catalog`!",
  );

  cachedCatalogSummary = lines.join("\n");
  return cachedCatalogSummary;
}

/**
 * Comprehensive 20-typology 3D anatomical construction rules & PBR material triggers
 * for `build_custom_object`, ensuring lifelike bevelled proportions and zero floating parts.
 */
export const ARCHITECTURAL_FURNITURE_BLUEPRINTS = `
PARAMETRIC 3D CONSTRUCTION BIBLE (CRITICAL FOR \`build_custom_object\`):
1. COORDINATE & FLOOR CONTACT RULE:
   - Object origin [0, 0, 0] is the BOTTOM-CENTER of the piece. Front faces +Z, back faces -Z, width along X, height along Y.
   - For \`anchor="floor"\`: EVERY floor-touching leg/plinth bottom MUST equal y = 0 (meaning center position[1] = size[1] / 2). Never float above 0 or sink below 0.
   - Keep \`dimsM\` faithful to the sum of part bounds so footprint shadows and wall snapping match visually.
   - Build EVERY piece with at least 6 (ideally 8–28) sculptural parts using \`rounded-box\` (smooth chamfered edges), \`cylinder\`, \`sphere\`, \`cone\`, or \`torus\`. NEVER submit flat 0-thickness planes for solid panels, or 1–5 block boxy toy shapes.
2. REALISTIC TEXTURE & PBR MATERIAL TRIGGERS (renderer maps textures automatically from these values):
   - Bouclé / Velvet / Wool / Linen fabrics: roughness 0.84–0.94, metalness 0.01–0.04.
   - Rich Oiled Timber / Oak / Walnut / Ash: roughness 0.48–0.68, metalness 0.02–0.05.
   - Honed Marble / Roman Travertine / Calacatta: roughness 0.20–0.34, metalness 0.02–0.08.
   - Brushed Brass / Antique Bronze / Champagne Steel: roughness 0.20–0.34, metalness 0.78–0.94.
   - Frosted Opal / Blown Glass: roughness 0.14–0.24, metalness 0.05, warm ivory tint #FFF5E2.
3. ANATOMICAL BLUEPRINTS ACROSS ALL 20 FURNITURE TYPES:
   • Accent / Dining Chair: 4 tapered/splayed legs with brass ferrules (y=0..0.18), under-seat timber apron rails, generous bevelled seat cushion (h=0.12..0.16), angled/sculpted curved backrest (slight backward tilt [-0.14, 0, 0]), shaped left/right armrests (at y ~0.58), and a plush lumbar cushion. Minimum 9 parts.
   • Sofa / Sectional: Base plinth or 4–6 corner ferrule legs, timber frame rail, 2–3 distinct \`rounded-box\` seat cushions (spaced 0.02m apart so seams read cleanly), continuous bevelled back rail + separate angled back cushions + thick side arms + 2–3 scatter throw cushions. Minimum 12 parts.
   • Ottoman / Bench: 4 turned timber/brass legs + brass collars, framed apron bezel, piped thick \`rounded-box\` crown cushion (6–8 parts).
   • Bar / Counter Stool: 4 tall splayed legs (h~0.68), horizontal footrest ring (\`torus\`/rail at y=0.24), contoured saddle seat pan + wrap low back (8–10 parts).
   • Coffee / Side Table: Monolith travertine drums OR 4 flared architectural legs, optional recessed mid-shelf, thick bullnose chamfered top slab (h=0.045..0.075), plus subtle brass collar or styled tray/book (6–9 parts).
   • Dining / Console / Desk Table: Twin fluted pedestals or 4 chamfered legs + recessed apron frame / drawer fronts with brass pulls, thick beveled top slab (h=0.045..0.06), optional inlaid leather pad on desks (8–12 parts).
   • Sideboard / Credenza / Wardrobe / Nightstand (HOLLOW RULE): Raised leg frame with brass shoes, **5-wall hollow carcass** (bottom panel, left gable, right gable, recessed back, interior shelf), chamfered top slab, distinct front doors/drawers with subtle 0.01m reveal seam and brushed brass bar/knob pulls (11–16 parts).
   • Bookcase / Vitrine / Shelf: Plinth, tall vertical stiles, full recessed back panel, 3–4 shelves stacked cleanly from y=0.55 to y=1.85, lower closed door pair + decorative ceramic urn (10–14 parts).
   • Bed (Platform / Winged): Corner feet (y=0..0.10), floating upholstered bed deck, tall winged headboard + rear timber trim, recessed mattress, folded lower duvet throw, 2–3 tilted plump sleeping pillows (9–12 parts).
   • Floor / Table Lamp: Heavy cylindrical stone/marble plinth (y=0..0.05), machined brass collar, slender stem cylinder, optional cantilever neck arm, conical/drum pleated shade (cone/cylinder) + warm luminous frosted diffuser sphere (6–8 parts).
   • Chandelier / Pendant (\`anchor="ceiling"\`): Canopy disc near top, slender vertical downrod downwards, brass halo \`torus\` ring or multi-arm crossbar + 3–6 blown opal glass diffuser globes (7–11 parts).
   • Indoor Plant / Olive Tree: Hand-thrown ceramic vessel (cylinder) + sculpted rim torus + dark bark soil disc + gnarled main/branch stems (angled cylinders) + 3–5 layered botanical canopy spheres (8–10 parts).
   • Mirror / Framed Wall Artwork (\`anchor="wall"\`): Build outer frame with 4 chamfered \`rounded-box\` bars + top \`torus\`/\`cylinder\` brass arch ring + recessed archival \`rounded-box\` mat + textured glass/canvas \`rounded-box\` panel (7–9 parts, chamfered frame).
   • Window Drapery (\`anchor="window"\`): Brass rod, spherical finials, wall brackets, translucent sheer centre + stacked vertical cylinder pleats left & right (10–14 parts).
   • Area Rug / Accent Decor: Multi-layer woven rug pile (\`rounded-box\` h=0.018) with 4 contrast perimeter border edge bands and tassel ends (6–8 parts); OR ceramic vessel stack / sculptural bowl (6–8 parts).
`.trim();
