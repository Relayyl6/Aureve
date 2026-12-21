"use client";

import * as THREE from "three";

// ==================== DETERMINISTIC PRNG & COLOR UTILITIES ====================

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function normalizeHex(hex: string | undefined, fallback: string): string {
  const trimmed = hex?.trim();
  if (trimmed && HEX_COLOR_RE.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  if (factor >= 0) {
    return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
  }
  const scale = 1 + factor;
  return rgbToHex(r * scale, g * scale, b * scale);
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isRedAccent(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  return r > 105 && r > g * 1.3 && r > b * 1.25;
}

function isSaturatedAccent(hex: string | undefined): boolean {
  if (!hex || !HEX_COLOR_RE.test(hex.trim())) return false;
  const { r, g, b } = hexToRgb(hex.trim());
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max - min > 38;
}

// ==================== TEXTURE CACHE & CANVAS FACTORY ====================

const artworkTextureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateCanvasTexture(
  cacheKey: string,
  width: number,
  height: number,
  wrapMode: THREE.Wrapping,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture | null {
  const cached = artworkTextureCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapMode;
  tex.wrapT = wrapMode;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  artworkTextureCache.set(cacheKey, tex);
  return tex;
}

// ==================== SHARED PROCEDURAL SURFACE HELPERS ====================

function drawLinenMatBoard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rand: () => number,
  baseHex = "#F2ECE0",
): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, shadeHex(baseHex, 0.08));
  grad.addColorStop(0.5, baseHex);
  grad.addColorStop(1, shadeHex(baseHex, -0.06));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine woven linen cross-hatch fibers
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 3) {
    const a = 0.025 + rand() * 0.035;
    ctx.strokeStyle = rand() > 0.5 ? `rgba(110, 96, 78, ${a})` : `rgba(255, 252, 245, ${a})`;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
  }
  for (let x = 0; x < w; x += 4) {
    const a = 0.02 + rand() * 0.03;
    ctx.strokeStyle = `rgba(118, 102, 82, ${a})`;
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
    ctx.stroke();
  }
}

function drawPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rand: () => number,
  count: number,
  darkAlpha = 0.06,
  lightAlpha = 0.05,
): void {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 0.6 + rand() * 1.8;
    ctx.fillStyle =
      rand() > 0.45
        ? `rgba(42, 34, 26, ${rand() * darkAlpha})`
        : `rgba(255, 251, 244, ${rand() * lightAlpha})`;
    ctx.fillRect(x, y, r, r);
  }
}

function drawGlassSheen(ctx: CanvasRenderingContext2D, w: number, h: number, opacity = 0.07): void {
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.75);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(0.38, `rgba(255, 253, 248, ${opacity})`);
  sheen.addColorStop(0.46, `rgba(255, 253, 248, ${opacity * 0.35})`);
  sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ==================== 1. FRAMED SPORTS MATCH JERSEY ====================

function drawJerseySilhouettePath(ctx: CanvasRenderingContext2D, cx: number, topY: number, scale: number): void {
  const s = scale;
  ctx.beginPath();
  // Neckline left shoulder
  ctx.moveTo(cx - 46 * s, topY + 6 * s);
  // Left shoulder slope to sleeve top
  ctx.quadraticCurveTo(cx - 96 * s, topY + 14 * s, cx - 134 * s, topY + 34 * s);
  // Left sleeve outer edge
  ctx.lineTo(cx - 186 * s, topY + 124 * s);
  // Left sleeve cuff
  ctx.lineTo(cx - 128 * s, topY + 164 * s);
  // Left sleeve underside to underarm
  ctx.lineTo(cx - 98 * s, topY + 114 * s);
  // Left torso curve (subtle athletic taper)
  ctx.quadraticCurveTo(cx - 92 * s, topY + 230 * s, cx - 98 * s, topY + 362 * s);
  // Gently curved jersey hem
  ctx.quadraticCurveTo(cx, topY + 378 * s, cx + 98 * s, topY + 362 * s);
  // Right torso curve
  ctx.quadraticCurveTo(cx + 92 * s, topY + 230 * s, cx + 98 * s, topY + 114 * s);
  // Right sleeve underside
  ctx.lineTo(cx + 128 * s, topY + 164 * s);
  // Right sleeve cuff
  ctx.lineTo(cx + 186 * s, topY + 124 * s);
  // Right sleeve outer edge
  ctx.lineTo(cx + 134 * s, topY + 34 * s);
  // Right shoulder slope to neckline
  ctx.quadraticCurveTo(cx + 96 * s, topY + 14 * s, cx + 46 * s, topY + 6 * s);
  // Crew/V-neck back collar sweep
  ctx.quadraticCurveTo(cx, topY + 28 * s, cx - 46 * s, topY + 6 * s);
  ctx.closePath();
}

export function getSportsJerseyTexture(accentHex?: string): THREE.CanvasTexture | null {
  const jerseyHex = isSaturatedAccent(accentHex)
    ? normalizeHex(accentHex, "#9E1B24")
    : "#9E1B24";
  const cacheKey = `sports-jersey:${jerseyHex}`;

  return getOrCreateCanvasTexture(cacheKey, 512, 640, THREE.ClampToEdgeWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(hashString(cacheKey));

    // Warm archival ivory linen mat board
    drawLinenMatBoard(ctx, w, h, rand, "#F1EBE0");

    // Recessed shadow-box inner border & gold archival fillet
    const pad = 26;
    ctx.strokeStyle = "rgba(44, 34, 24, 0.24)";
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

    ctx.strokeStyle = "#C5A059";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 6, pad + 6, w - (pad + 6) * 2, h - (pad + 6) * 2);

    // Inner recessed backing card slightly warmer
    ctx.fillStyle = "#EAE2D3";
    ctx.fillRect(pad + 8, pad + 8, w - (pad + 8) * 2, h - (pad + 8) * 2);

    // Subtle fabric texture inside recessed mount
    for (let y = pad + 8; y < h - pad - 8; y += 3) {
      ctx.fillStyle = `rgba(98, 84, 68, ${0.02 + rand() * 0.025})`;
      ctx.fillRect(pad + 8, y, w - (pad + 8) * 2, 1);
    }

    const cx = w * 0.5;
    const topY = 122;
    const scale = 1.06;

    // Soft mount shadow behind the framed jersey
    ctx.save();
    ctx.shadowColor = "rgba(24, 18, 14, 0.34)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 10;
    drawJerseySilhouettePath(ctx, cx, topY, scale);
    ctx.fillStyle = jerseyHex;
    ctx.fill();
    ctx.restore();

    // Clip to jersey body for fabric shading, jacquard, seams, and stripes
    ctx.save();
    drawJerseySilhouettePath(ctx, cx, topY, scale);
    ctx.clip();

    // Rich 3D fabric lighting gradient
    const bodyGrad = ctx.createLinearGradient(cx - 170, topY, cx + 170, topY + 390);
    bodyGrad.addColorStop(0, shadeHex(jerseyHex, -0.22));
    bodyGrad.addColorStop(0.28, shadeHex(jerseyHex, 0.1));
    bodyGrad.addColorStop(0.55, jerseyHex);
    bodyGrad.addColorStop(0.82, shadeHex(jerseyHex, -0.14));
    bodyGrad.addColorStop(1, shadeHex(jerseyHex, -0.28));
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(0, 0, w, h);

    // Tonal diagonal stadium jacquard pattern
    ctx.save();
    ctx.translate(cx, topY + 190);
    ctx.rotate(-0.46);
    for (let x = -360; x < 360; x += 26) {
      ctx.fillStyle = x % 52 === 0 ? "rgba(255, 255, 255, 0.055)" : "rgba(0, 0, 0, 0.055)";
      ctx.fillRect(x, -360, 12, 720);
    }
    ctx.restore();

    // Fine performance-knit micro-mesh weave
    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    for (let y = topY; y < topY + 410; y += 5) {
      for (let x = 60; x < w - 60; x += 6) {
        if ((x + y) % 2 === 0) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }
    }

    // Natural cloth drape creases around underarms & lower torso
    const creases: ReadonlyArray<readonly [number, number, number, number, number, number, string]> = [
      [cx - 102, topY + 122, cx - 64, topY + 186, cx - 84, topY + 266, "rgba(0,0,0,0.16)"],
      [cx + 102, topY + 122, cx + 64, topY + 186, cx + 84, topY + 266, "rgba(0,0,0,0.16)"],
      [cx - 48, topY + 42, cx - 22, topY + 150, cx - 34, topY + 340, "rgba(255,255,255,0.08)"],
      [cx + 38, topY + 56, cx + 18, topY + 180, cx + 30, topY + 345, "rgba(0,0,0,0.1)"],
    ];
    for (const [x0, y0, x1, y1, x2, y2, stroke] of creases) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.stroke();
    }

    // Raglan / tailored shoulder seam stitching
    ctx.strokeStyle = rgba("#FFFFFF", 0.24);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx - 58, topY + 14);
    ctx.quadraticCurveTo(cx - 92, topY + 62, cx - 104, topY + 122);
    ctx.moveTo(cx + 58, topY + 14);
    ctx.quadraticCurveTo(cx + 92, topY + 62, cx + 104, topY + 122);
    ctx.stroke();
    ctx.setLineDash([]);

    // Contrasting white + brushed-gold sleeve cuff stripes
    const drawCuffBand = (side: -1 | 1) => {
      ctx.save();
      ctx.translate(cx + side * 162 * scale, topY + 142 * scale);
      ctx.rotate(side * -0.58);
      ctx.fillStyle = "#F8F4EC";
      ctx.fillRect(-46, -12, 92, 16);
      ctx.fillStyle = "#C9A255";
      ctx.fillRect(-46, -17, 92, 5);
      ctx.restore();
    };
    drawCuffBand(-1);
    drawCuffBand(1);

    // Bottom hem twin-needle trim
    ctx.strokeStyle = "#C9A255";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 110, topY + 372);
    ctx.quadraticCurveTo(cx, topY + 389, cx + 110, topY + 372);
    ctx.stroke();

    // Subtle dark interior collar back opening
    ctx.fillStyle = shadeHex(jerseyHex, -0.45);
    ctx.beginPath();
    ctx.ellipse(cx, topY + 15, 48 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp tailored V/crew collar rib trim in ivory white & gold piping
    ctx.strokeStyle = "#F7F3EA";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 48 * scale, topY + 8 * scale);
    ctx.quadraticCurveTo(cx, topY + 46 * scale, cx + 48 * scale, topY + 8 * scale);
    ctx.stroke();

    ctx.strokeStyle = "#C9A255";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 46 * scale, topY + 13 * scale);
    ctx.quadraticCurveTo(cx, topY + 51 * scale, cx + 46 * scale, topY + 13 * scale);
    ctx.stroke();

    // Tailored heritage gold bar above number (no trademarked text or club crests)
    ctx.fillStyle = "#D4B06A";
    ctx.fillRect(cx - 42, topY + 96, 84, 4);
    ctx.fillStyle = rgba("#F8F4EC", 0.72);
    ctx.fillRect(cx - 26, topY + 106, 52, 2);

    // Bold centered player number (7 for crimson/red, 10 for emerald/green/blue)
    const playerNumber = isRedAccent(jerseyHex) ? "7" : "10";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 176px Georgia, 'Times New Roman', serif";

    // Subtle press-vinyl shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.fillText(playerNumber, cx + 3, topY + 236);

    // Gold keyline stroke + crisp archival white fill
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#C9A255";
    ctx.lineJoin = "round";
    ctx.strokeText(playerNumber, cx, topY + 232);

    ctx.fillStyle = "#FAF7F0";
    ctx.fillText(playerNumber, cx, topY + 232);

    // Subtle fabric fold shading overlay across number
    const numFold = ctx.createLinearGradient(cx - 60, topY + 150, cx + 60, topY + 300);
    numFold.addColorStop(0, "rgba(255,255,255,0.06)");
    numFold.addColorStop(0.5, "rgba(0,0,0,0.06)");
    numFold.addColorStop(1, "rgba(255,255,255,0.04)");
    ctx.fillStyle = numFold;
    ctx.fillRect(cx - 100, topY + 130, 200, 190);

    ctx.restore();

    // Archival gold museum plaque centered at bottom of linen mat
    ctx.fillStyle = "#C5A059";
    ctx.fillRect(cx - 66, h - 76, 132, 26);
    ctx.fillStyle = "#3E2F1B";
    ctx.fillRect(cx - 62, h - 72, 124, 18);
    ctx.fillStyle = "#E8D2A0";
    ctx.fillRect(cx - 42, h - 65, 84, 2);
    ctx.fillRect(cx - 28, h - 59, 56, 1.5);

    drawGlassSheen(ctx, w, h, 0.08);
  });
}

// ==================== 2. THEME-SPECIFIC MUSEUM WALL ARTWORK ====================

function drawSportsWallArt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  rand: () => number,
  accentHex?: string,
): void {
  const accent = isSaturatedAccent(accentHex) ? normalizeHex(accentHex, "#9E1B24") : "#9E1B24";

  // Archival ivory linen mat
  drawLinenMatBoard(ctx, w, h, rand, "#F2ECE0");

  const pad = 30;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  // Inner museum bevel & gold fillet
  ctx.strokeStyle = "#C5A059";
  ctx.lineWidth = 2;
  ctx.strokeRect(pad - 4, pad - 4, innerW + 8, innerH + 8);

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, innerW, innerH);
  ctx.clip();

  // Deep atmospheric stadium night-sky gradient
  const sky = ctx.createLinearGradient(0, pad, 0, pad + innerH * 0.65);
  sky.addColorStop(0, "#0D131F");
  sky.addColorStop(0.55, "#192538");
  sky.addColorStop(1, shadeHex(accent, -0.52));
  ctx.fillStyle = sky;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Sweeping architectural stadium roof bowl arcs
  ctx.strokeStyle = "rgba(235, 224, 204, 0.35)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(w * 0.5, pad + 128 + i * 16, innerW * 0.54, 62 + i * 10, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }

  // Dramatic floodlight towers & volumetric light beams
  const towers = [pad + 86, w - pad - 86];
  for (const tx of towers) {
    // Volumetric cone
    const cone = ctx.createLinearGradient(tx, pad + 54, w * 0.5, pad + innerH * 0.85);
    cone.addColorStop(0, "rgba(255, 244, 214, 0.36)");
    cone.addColorStop(0.55, "rgba(255, 240, 205, 0.08)");
    cone.addColorStop(1, "rgba(255, 240, 205, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(tx - 16, pad + 56);
    ctx.lineTo(tx + 16, pad + 56);
    ctx.lineTo(w * 0.5 + (tx < w * 0.5 ? 160 : 80), pad + innerH);
    ctx.lineTo(w * 0.5 - (tx < w * 0.5 ? 80 : 160), pad + innerH);
    ctx.closePath();
    ctx.fill();

    // Floodlight bank glow
    const glow = ctx.createRadialGradient(tx, pad + 54, 4, tx, pad + 54, 52);
    glow.addColorStop(0, "rgba(255, 250, 232, 0.95)");
    glow.addColorStop(0.35, "rgba(248, 222, 162, 0.42)");
    glow.addColorStop(1, "rgba(248, 222, 162, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, pad + 54, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stadium tier bokeh lights
  for (let i = 0; i < 65; i++) {
    const bx = pad + 18 + rand() * (innerW - 36);
    const by = pad + 132 + rand() * 76;
    ctx.fillStyle =
      rand() > 0.72
        ? rgba(accent, 0.55)
        : `rgba(255, 238, 198, ${0.18 + rand() * 0.42})`;
    ctx.beginPath();
    ctx.arc(bx, by, 1.4 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floodlit emerald pitch lower band
  const pitchY = pad + innerH * 0.58;
  const pitchGrad = ctx.createLinearGradient(0, pitchY, 0, pad + innerH);
  pitchGrad.addColorStop(0, "#1A5932");
  pitchGrad.addColorStop(1, "#123C22");
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(pad, pitchY, innerW, innerH * 0.42);

  // Subtle perspective pitch mow stripes
  for (let s = 0; s < 10; s++) {
    if (s % 2 === 0) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      const sx0 = pad + (s / 10) * innerW;
      const sx1 = pad + ((s + 1) / 10) * innerW;
      ctx.fillRect(sx0, pitchY, sx1 - sx0, innerH * 0.42);
    }
  }

  // Crisp architectural pitch chalk lines
  ctx.strokeStyle = "rgba(248, 245, 238, 0.72)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad + 20, pitchY + 26);
  ctx.lineTo(w - pad - 20, pitchY + 26);
  ctx.moveTo(w * 0.5, pitchY + 26);
  ctx.lineTo(w * 0.5, pad + innerH);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(w * 0.5, pitchY + 94, 72, 24, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Editorial collector jersey-stripe & number accent band on right third
  const panelX = w - pad - 158;
  ctx.fillStyle = rgba(accent, 0.92);
  ctx.fillRect(panelX, pad + 26, 132, innerH - 52);
  ctx.strokeStyle = "#D4B06A";
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX + 6, pad + 32, 120, innerH - 64);

  // Tonal diagonal jacquard inside collector band
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let j = 0; j < 7; j++) {
    ctx.fillRect(panelX + 12 + j * 16, pad + 36, 6, innerH - 72);
  }

  const num = isRedAccent(accent) ? "7" : "10";
  ctx.fillStyle = "#FAF7F0";
  ctx.font = "900 108px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(num, panelX + 66, pad + innerH * 0.52);

  ctx.fillStyle = "#D4B06A";
  ctx.fillRect(panelX + 32, pad + 78, 68, 3);
  ctx.fillRect(panelX + 32, pad + innerH - 84, 68, 3);

  ctx.restore();
  drawGlassSheen(ctx, w, h, 0.07);
}

function drawAnimeTokyoArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Deep dark gallery border frame mat
  ctx.fillStyle = "#141824";
  ctx.fillRect(0, 0, w, h);

  const pad = 22;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, innerW, innerH);
  ctx.clip();

  // Atmospheric Tokyo cobalt-indigo twilight sky
  const sky = ctx.createLinearGradient(0, pad, 0, pad + innerH * 0.72);
  sky.addColorStop(0, "#0C1329");
  sky.addColorStop(0.38, "#1C2952");
  sky.addColorStop(0.72, "#3E305C");
  sky.addColorStop(0.92, "#94455E");
  sky.addColorStop(1, "#D9756B");
  ctx.fillStyle = sky;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Subtle twilight stars
  for (let i = 0; i < 60; i++) {
    const sx = pad + rand() * innerW;
    const sy = pad + rand() * (innerH * 0.42);
    const sr = 0.6 + rand() * 1.4;
    ctx.fillStyle = `rgba(244, 240, 255, ${0.25 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing crimson-coral moon/sun orb
  const orbX = pad + innerW * 0.71;
  const orbY = pad + innerH * 0.34;
  const orbHalo = ctx.createRadialGradient(orbX, orbY, 22, orbX, orbY, 138);
  orbHalo.addColorStop(0, "rgba(255, 114, 118, 0.65)");
  orbHalo.addColorStop(0.45, "rgba(222, 74, 98, 0.24)");
  orbHalo.addColorStop(1, "rgba(222, 74, 98, 0)");
  ctx.fillStyle = orbHalo;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 138, 0, Math.PI * 2);
  ctx.fill();

  const orbCore = ctx.createRadialGradient(orbX - 12, orbY - 12, 6, orbX, orbY, 54);
  orbCore.addColorStop(0, "#FFD2B8");
  orbCore.addColorStop(0.45, "#F26D6B");
  orbCore.addColorStop(1, "#C93D52");
  ctx.fillStyle = orbCore;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 54, 0, Math.PI * 2);
  ctx.fill();

  // Painterly twilight cloud bands drifting across the orb
  const drawCloudRibbon = (y: number, color: string, heightScale: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    for (let x = pad; x <= w - pad + 40; x += 48) {
      const puff = Math.sin(x * 0.025 + y * 0.1) * heightScale;
      ctx.quadraticCurveTo(x - 24, y - heightScale * 1.3 + puff, x, y + puff * 0.4);
    }
    ctx.lineTo(w - pad, y + 26);
    ctx.lineTo(pad, y + 26);
    ctx.closePath();
    ctx.fill();
  };
  drawCloudRibbon(pad + innerH * 0.43, "rgba(242, 130, 132, 0.22)", 14);
  drawCloudRibbon(pad + innerH * 0.52, "rgba(42, 34, 72, 0.46)", 12);

  // Distant atmospheric mountain & Tokyo tower spire silhouette
  const horizonY = pad + innerH * 0.72;
  ctx.fillStyle = "#1A2040";
  ctx.beginPath();
  ctx.moveTo(pad, horizonY);
  ctx.lineTo(pad + innerW * 0.22, horizonY - 58);
  ctx.lineTo(pad + innerW * 0.42, horizonY - 18);
  ctx.lineTo(pad + innerW * 0.64, horizonY - 46);
  ctx.lineTo(w - pad, horizonY - 12);
  ctx.lineTo(w - pad, horizonY);
  ctx.closePath();
  ctx.fill();

  // Layered dark-indigo skyline buildings with tiny warm lit windows
  const buildings = [
    { x: 18, bw: 44, bh: 112 },
    { x: 58, bw: 52, bh: 148 },
    { x: 106, bw: 36, bh: 92 },
    { x: 148, bw: 62, bh: 168 },
    { x: 214, bw: 40, bh: 108 },
    { x: 266, bw: 48, bh: 132 },
    { x: 382, bw: 54, bh: 142 },
    { x: 440, bw: 42, bh: 106 },
    { x: 488, bw: 64, bh: 158 },
    { x: 546, bw: 46, bh: 120 },
  ];
  for (const b of buildings) {
    const bx = pad + b.x;
    const by = horizonY - b.bh;
    ctx.fillStyle = "#11162B";
    ctx.fillRect(bx, by, b.bw, b.bh);

    // Subtle coral rim-light on right edge facing the orb
    ctx.fillStyle = "rgba(235, 114, 116, 0.24)";
    ctx.fillRect(bx + b.bw - 2, by, 2, b.bh);

    // Tiny warm golden & soft cyan lit windows
    for (let wy = by + 10; wy < horizonY - 12; wy += 11) {
      for (let wx = bx + 6; wx < bx + b.bw - 8; wx += 9) {
        if (rand() > 0.56) {
          ctx.fillStyle =
            rand() > 0.22
              ? `rgba(255, 212, 134, ${0.48 + rand() * 0.45})`
              : `rgba(148, 210, 245, ${0.35 + rand() * 0.4})`;
          ctx.fillRect(wx, wy, 4, 5);
        }
      }
    }
  }

  // Prominent foreground stylized torii / curved temple roofline silhouette
  const toriiCx = pad + innerW * 0.34;
  const toriiBaseY = horizonY + 8;
  ctx.fillStyle = "#0B0E1D";
  // Pillars
  ctx.fillRect(toriiCx - 54, toriiBaseY - 122, 14, 126);
  ctx.fillRect(toriiCx + 40, toriiBaseY - 122, 14, 126);
  // Lower crossbeam (nuki)
  ctx.fillRect(toriiCx - 72, toriiBaseY - 94, 144, 11);
  // Central tablet
  ctx.fillRect(toriiCx - 8, toriiBaseY - 118, 16, 26);
  // Sweeping curved upper kasagi roof
  ctx.beginPath();
  ctx.moveTo(toriiCx - 98, toriiBaseY - 134);
  ctx.quadraticCurveTo(toriiCx, toriiBaseY - 114, toriiCx + 98, toriiBaseY - 134);
  ctx.lineTo(toriiCx + 90, toriiBaseY - 118);
  ctx.quadraticCurveTo(toriiCx, toriiBaseY - 103, toriiCx - 90, toriiBaseY - 118);
  ctx.closePath();
  ctx.fill();

  // Warm vermilion highlight stroke along torii beam
  ctx.strokeStyle = "rgba(232, 93, 102, 0.52)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toriiCx - 88, toriiBaseY - 118);
  ctx.quadraticCurveTo(toriiCx, toriiBaseY - 103, toriiCx + 88, toriiBaseY - 118);
  ctx.stroke();

  // Foreground water / rain-slicked avenue reflections below horizon
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, pad + innerH);
  waterGrad.addColorStop(0, "#1D1B38");
  waterGrad.addColorStop(0.5, "#141830");
  waterGrad.addColorStop(1, "#0B0E1C");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(pad, horizonY, innerW, pad + innerH - horizonY);

  // Shimmering crimson orb & golden lantern reflections on water
  for (let i = 0; i < 42; i++) {
    const ry = horizonY + 5 + rand() * (pad + innerH - horizonY - 10);
    const spread = 1 + (ry - horizonY) * 0.025;
    const isOrbRef = rand() > 0.45;
    const rx = isOrbRef
      ? orbX + (rand() - 0.5) * 86 * spread
      : pad + 30 + rand() * (innerW - 60);
    const rw = (12 + rand() * 36) * (isOrbRef ? 1.1 : 0.7);
    ctx.fillStyle = isOrbRef
      ? `rgba(242, 110, 114, ${0.18 + rand() * 0.36})`
      : `rgba(255, 206, 120, ${0.22 + rand() * 0.45})`;
    ctx.fillRect(rx - rw * 0.5, ry, rw, 2 + rand() * 2.2);
  }

  // Hanging warm paper lanterns at top-left foreground corner
  const lanterns: ReadonlyArray<readonly [number, number]> = [
    [pad + 54, pad + 56],
    [pad + 98, pad + 78],
  ];
  for (const [lx, ly] of lanterns) {
    ctx.strokeStyle = "#0B0E1D";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, pad);
    ctx.lineTo(lx, ly - 16);
    ctx.stroke();

    const lglow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 36);
    lglow.addColorStop(0, "rgba(255, 224, 146, 0.92)");
    lglow.addColorStop(0.45, "rgba(235, 128, 86, 0.42)");
    lglow.addColorStop(1, "rgba(235, 128, 86, 0)");
    ctx.fillStyle = lglow;
    ctx.beginPath();
    ctx.arc(lx, ly, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#F5A862";
    ctx.beginPath();
    ctx.ellipse(lx, ly, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1B1624";
    ctx.fillRect(lx - 7, ly - 17, 14, 4);
    ctx.fillRect(lx - 7, ly + 13, 14, 4);
  }

  ctx.restore();

  // Fine gold gallery inner stroke
  ctx.strokeStyle = "rgba(212, 176, 106, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad, pad, innerW, innerH);
  drawGlassSheen(ctx, w, h, 0.06);
}

function drawOakHeritageAdireArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Warm ivory archival linen mat
  drawLinenMatBoard(ctx, w, h, rand, "#F1EAE0");

  const pad = 42;
  const clothX = pad;
  const clothY = pad;
  const clothW = w - pad * 2;
  const clothH = h - pad * 2;

  // Soft shadow behind mounted woven textile
  ctx.save();
  ctx.shadowColor = "rgba(26, 22, 18, 0.28)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = "#1E304F";
  ctx.fillRect(clothX, clothY, clothW, clothH);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(clothX, clothY, clothW, clothH);
  ctx.clip();

  // Deep hand-dyed natural indigo vat mottling
  const indigoGrad = ctx.createLinearGradient(clothX, clothY, clothX + clothW, clothY + clothH);
  indigoGrad.addColorStop(0, "#1B2C4A");
  indigoGrad.addColorStop(0.5, "#223659");
  indigoGrad.addColorStop(1, "#17253F");
  ctx.fillStyle = indigoGrad;
  ctx.fillRect(clothX, clothY, clothW, clothH);

  // Organic indigo dye variations
  for (let i = 0; i < 36; i++) {
    const cx = clothX + rand() * clothW;
    const cy = clothY + rand() * clothH;
    const rad = 28 + rand() * 76;
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, rand() > 0.5 ? "rgba(44, 70, 114, 0.24)" : "rgba(15, 24, 42, 0.26)");
    g.addColorStop(1, "rgba(24, 38, 66, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Hand-loomed cotton warp & weft threads
  for (let y = clothY; y < clothY + clothH; y += 3) {
    ctx.fillStyle = `rgba(235, 228, 212, ${0.03 + rand() * 0.035})`;
    ctx.fillRect(clothX, y, clothW, 1);
  }
  for (let x = clothX; x < clothX + clothW; x += 4) {
    ctx.fillStyle = `rgba(12, 18, 32, ${0.05 + rand() * 0.05})`;
    ctx.fillRect(x, clothY, 1, clothH);
  }

  // Hand-drawn chalk-cream Adire resist-dyed geometric grid panels
  const chalk = "#ECE3D0";
  const softChalk = "rgba(236, 227, 208, 0.78)";
  ctx.strokeStyle = chalk;
  ctx.fillStyle = chalk;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const jitter = () => (rand() - 0.5) * 1.8;

  // Outer ladder border band
  const bInset = 18;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(clothX + bInset, clothY + bInset, clothW - bInset * 2, clothH - bInset * 2);
  ctx.strokeRect(clothX + bInset + 12, clothY + bInset + 12, clothW - (bInset + 12) * 2, clothH - (bInset + 12) * 2);

  // Border ladder rungs
  ctx.lineWidth = 1.6;
  for (let x = clothX + bInset + 6; x < clothX + clothW - bInset - 6; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x + jitter(), clothY + bInset);
    ctx.lineTo(x + jitter(), clothY + bInset + 12);
    ctx.moveTo(x + jitter(), clothY + clothH - bInset - 12);
    ctx.lineTo(x + jitter(), clothY + clothH - bInset);
    ctx.stroke();
  }
  for (let y = clothY + bInset + 6; y < clothY + clothH - bInset - 6; y += 12) {
    ctx.beginPath();
    ctx.moveTo(clothX + bInset, y + jitter());
    ctx.lineTo(clothX + bInset + 12, y + jitter());
    ctx.moveTo(clothX + clothW - bInset - 12, y + jitter());
    ctx.lineTo(clothX + clothW - bInset, y + jitter());
    ctx.stroke();
  }

  // 4 cols x 3 rows of traditional Adire geometric cells
  const gridX = clothX + bInset + 20;
  const gridY = clothY + bInset + 20;
  const gridW = clothW - (bInset + 20) * 2;
  const gridH = clothH - (bInset + 20) * 2;
  const cols = 4;
  const rows = 3;
  const cellW = gridW / cols;
  const cellH = gridH / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = gridX + c * cellW;
      const y0 = gridY + r * cellH;
      const cx = x0 + cellW * 0.5;
      const cy = y0 + cellH * 0.5;
      const padC = 7;

      // Cell divider hairline
      ctx.strokeStyle = softChalk;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x0 + 3, y0 + 3, cellW - 6, cellH - 6);

      const motif = (r + c) % 3;
      ctx.strokeStyle = chalk;

      if (motif === 0) {
        // Concentric resist-dyed diamonds + stipple dots
        for (const scale of [0.42, 0.28, 0.14]) {
          const rx = cellW * scale;
          const ry = cellH * scale;
          ctx.lineWidth = scale > 0.35 ? 2.4 : 1.8;
          ctx.beginPath();
          ctx.moveTo(cx + jitter(), cy - ry + jitter());
          ctx.lineTo(cx + rx + jitter(), cy + jitter());
          ctx.lineTo(cx + jitter(), cy + ry + jitter());
          ctx.lineTo(cx - rx + jitter(), cy + jitter());
          ctx.closePath();
          ctx.stroke();
        }
        // Corner dotted accents
        for (const [dx, dy] of [
          [-0.32, -0.3],
          [0.32, -0.3],
          [-0.32, 0.3],
          [0.32, 0.3],
          [0, 0],
        ] as const) {
          ctx.beginPath();
          ctx.arc(cx + dx * cellW, cy + dy * cellH, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (motif === 1) {
        // Cross-hatched ladder & chevron weave
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x0 + padC, cy);
        ctx.lineTo(x0 + cellW - padC, cy);
        ctx.moveTo(cx, y0 + padC);
        ctx.lineTo(cx, y0 + cellH - padC);
        ctx.stroke();

        // Diagonal X + tiny dots along axes
        ctx.strokeStyle = softChalk;
        ctx.beginPath();
        ctx.moveTo(x0 + padC, y0 + padC);
        ctx.lineTo(x0 + cellW - padC, y0 + cellH - padC);
        ctx.moveTo(x0 + cellW - padC, y0 + padC);
        ctx.lineTo(x0 + padC, y0 + cellH - padC);
        ctx.stroke();

        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.arc(cx + k * 14, cy - 18, 2.2, 0, Math.PI * 2);
          ctx.arc(cx + k * 14, cy + 18, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Adire star rosette & parallel wave lines
        ctx.lineWidth = 2;
        for (let s = -2; s <= 2; s++) {
          const ly = cy + s * 14;
          ctx.beginPath();
          for (let px = x0 + padC; px <= x0 + cellW - padC; px += 10) {
            const zig = ((px - x0) / 10) % 2 === 0 ? -4 : 4;
            if (px === x0 + padC) ctx.moveTo(px, ly + zig);
            else ctx.lineTo(px, ly + zig);
          }
          ctx.stroke();
        }
        ctx.fillStyle = "#1E304F";
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = chalk;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = chalk;
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
  drawGlassSheen(ctx, w, h, 0.05);
}

function drawMusicVinylArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Warm cream archival ground
  ctx.fillStyle = "#EFE5D4";
  ctx.fillRect(0, 0, w, h);
  drawPaperGrain(ctx, w, h, rand, 1800, 0.05, 0.05);

  const pad = 26;
  // Mid-century architectural walnut color block on left third
  ctx.fillStyle = "#3F2A1E";
  ctx.fillRect(pad, pad, w * 0.34, h - pad * 2);

  // Warm cognac/terracotta accent bar
  ctx.fillStyle = "#9C5B3E";
  ctx.fillRect(pad + w * 0.34, pad, 14, h - pad * 2);

  // Large overlapping concentric vinyl record groove discs
  const drawVinylDisc = (cx: number, cy: number, radius: number, labelHex: string) => {
    ctx.save();
    ctx.fillStyle = "#1C1A1B";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular diagonal sheen cones across vinyl grooves
    const sheen = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    sheen.addColorStop(0, "rgba(255,255,255,0)");
    sheen.addColorStop(0.36, "rgba(255,248,230,0.14)");
    sheen.addColorStop(0.5, "rgba(255,255,255,0)");
    sheen.addColorStop(0.68, "rgba(255,248,230,0.1)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Concentric micro-grooves
    for (let r = radius * 0.38; r < radius - 4; r += 5.5) {
      ctx.strokeStyle = r % 11 === 0 ? "rgba(210, 178, 114, 0.18)" : "rgba(255, 250, 240, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Center gold foil record label
    ctx.fillStyle = labelHex;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#EFE5D4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    // Spindle hole
    ctx.fillStyle = "#1C1A1B";
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, w - pad * 2, h - pad * 2);
  ctx.clip();

  drawVinylDisc(w * 0.42, h * 0.56, 152, "#C8A054");

  // Overlapping translucent gold-foil brass harmonic arcs (saxophone bell abstraction)
  ctx.strokeStyle = "#C8A054";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.36, 42 + i * 24, Math.PI * 0.55, Math.PI * 1.48);
    ctx.stroke();
  }

  // Rhythmic brass sound-wave equalizer bars in upper right
  const barHeights = [34, 68, 102, 54, 126, 86, 48, 94, 62, 36];
  for (let i = 0; i < barHeights.length; i++) {
    const bh = barHeights[i] ?? 50;
    const bx = w * 0.62 + i * 18;
    ctx.fillStyle = i % 3 === 0 ? "#C8A054" : i % 2 === 0 ? "#2A2422" : "#9C5B3E";
    ctx.fillRect(bx, h * 0.76 - bh, 8, bh);
  }

  // Fine mid-century brass geometric chord lines
  ctx.strokeStyle = "#C8A054";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad + 26, h * 0.22);
  ctx.lineTo(w - pad - 26, h * 0.22);
  ctx.stroke();

  ctx.restore();

  ctx.strokeStyle = "#3F2A1E";
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  drawGlassSheen(ctx, w, h, 0.06);
}

function drawFilmCinemaArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Deep midnight obsidian ink background
  ctx.fillStyle = "#0D0F15";
  ctx.fillRect(0, 0, w, h);

  const pad = 26;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, innerW, innerH);
  ctx.clip();

  // Moody chiaroscuro gradient
  const bg = ctx.createLinearGradient(0, pad, 0, pad + innerH);
  bg.addColorStop(0, "#0A0C12");
  bg.addColorStop(0.55, "#191B24");
  bg.addColorStop(0.82, "#3B2922");
  bg.addColorStop(1, "#121014");
  ctx.fillStyle = bg;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Luminous golden horizon glow
  const horizonY = pad + innerH * 0.74;
  const hGlow = ctx.createRadialGradient(w * 0.56, horizonY, 12, w * 0.56, horizonY, 240);
  hGlow.addColorStop(0, "rgba(242, 194, 114, 0.72)");
  hGlow.addColorStop(0.45, "rgba(186, 116, 62, 0.26)");
  hGlow.addColorStop(1, "rgba(18, 16, 20, 0)");
  ctx.fillStyle = hGlow;
  ctx.fillRect(pad, pad, innerW, innerH);

  // Diagonal warm golden cinema projector light beam from top-left
  const beam = ctx.createLinearGradient(pad, pad, w - pad, pad + innerH);
  beam.addColorStop(0, "rgba(255, 224, 152, 0.44)");
  beam.addColorStop(0.42, "rgba(235, 184, 102, 0.18)");
  beam.addColorStop(1, "rgba(235, 184, 102, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 18);
  ctx.lineTo(pad + 46, pad);
  ctx.lineTo(w - pad, pad + innerH * 0.72);
  ctx.lineTo(pad + innerW * 0.34, pad + innerH);
  ctx.closePath();
  ctx.fill();

  // Floating cinema dust motes inside beam
  for (let i = 0; i < 48; i++) {
    const t = rand();
    const mx = pad + t * innerW * 0.85;
    const my = pad + t * innerH * 0.75 + (rand() - 0.5) * 90;
    ctx.fillStyle = `rgba(255, 232, 178, ${0.15 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(mx, my, 0.9 + rand() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Minimalist architectural archway colonnade silhouette
  ctx.fillStyle = "#0B0C10";
  ctx.fillRect(pad, horizonY, innerW, pad + innerH - horizonY);

  // Tall dramatic monolith wall with glowing arched portal
  ctx.beginPath();
  ctx.rect(pad, pad + 32, innerW * 0.46, horizonY - pad - 32);
  ctx.fill();

  // Glowing golden arched portal cut into the left monolith
  const archX = pad + innerW * 0.25;
  const archW = 74;
  const archH = 148;
  const archGrad = ctx.createLinearGradient(archX, horizonY - archH, archX, horizonY);
  archGrad.addColorStop(0, "#EAB86D");
  archGrad.addColorStop(0.65, "#C78346");
  archGrad.addColorStop(1, "#F7D99C");
  ctx.fillStyle = archGrad;
  ctx.beginPath();
  ctx.moveTo(archX - archW * 0.5, horizonY);
  ctx.lineTo(archX - archW * 0.5, horizonY - archH + archW * 0.5);
  ctx.arc(archX, horizonY - archH + archW * 0.5, archW * 0.5, Math.PI, 0, false);
  ctx.lineTo(archX + archW * 0.5, horizonY);
  ctx.closePath();
  ctx.fill();

  // Long golden light spill across dark foreground floor
  const spill = ctx.createLinearGradient(archX, horizonY, archX + 180, pad + innerH);
  spill.addColorStop(0, "rgba(246, 206, 134, 0.58)");
  spill.addColorStop(1, "rgba(246, 206, 134, 0)");
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.moveTo(archX - archW * 0.5, horizonY);
  ctx.lineTo(archX + archW * 0.5, horizonY);
  ctx.lineTo(archX + 220, pad + innerH);
  ctx.lineTo(archX + 46, pad + innerH);
  ctx.closePath();
  ctx.fill();

  // Subtle 35mm film grain
  drawPaperGrain(ctx, w, h, rand, 2000, 0.07, 0.05);

  ctx.restore();

  // Anamorphic champagne-gold hairline frame & corner marks
  ctx.strokeStyle = "#C9A255";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(pad, pad, innerW, innerH);
  ctx.strokeStyle = "rgba(201, 162, 85, 0.45)";
  ctx.beginPath();
  ctx.moveTo(pad, pad + 34);
  ctx.lineTo(w - pad, pad + 34);
  ctx.moveTo(pad, h - pad - 34);
  ctx.lineTo(w - pad, h - pad - 34);
  ctx.stroke();
}

function drawTravelMapArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Aged warm parchment ground
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 40, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, "#EFE5D2");
  bg.addColorStop(0.7, "#E8DAC2");
  bg.addColorStop(1, "#D8C3A4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  drawPaperGrain(ctx, w, h, rand, 2400, 0.06, 0.04);

  const pad = 28;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  // Cartographic double border with degree scale ticks
  ctx.strokeStyle = "#6B4E38";
  ctx.lineWidth = 2.2;
  ctx.strokeRect(pad, pad, innerW, innerH);
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 8, pad + 8, innerW - 16, innerH - 16);

  // Alternating dark/light degree ticks around border
  for (let x = pad + 8; x < w - pad - 8; x += 28) {
    if (Math.floor((x - pad) / 28) % 2 === 0) {
      ctx.fillStyle = "#6B4E38";
      ctx.fillRect(x, pad + 2, Math.min(28, w - pad - 8 - x), 5);
      ctx.fillRect(x, h - pad - 7, Math.min(28, w - pad - 8 - x), 5);
    }
  }

  // Delicate latitude & longitude graticule lines
  ctx.strokeStyle = "rgba(116, 86, 62, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const gx = pad + 8 + ((innerW - 16) * i) / 8;
    ctx.beginPath();
    ctx.moveTo(gx, pad + 8);
    ctx.lineTo(gx, h - pad - 8);
    ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    const gy = pad + 8 + ((innerH - 16) * j) / 6;
    ctx.beginPath();
    if (j === 3) ctx.setLineDash([6, 4]);
    else ctx.setLineDash([]);
    ctx.moveTo(pad + 8, gy);
    ctx.lineTo(w - pad - 8, gy);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Stylized vintage terracotta & sepia continents
  const drawContinent = (points: ReadonlyArray<readonly [number, number]>, fill: string) => {
    ctx.save();
    ctx.beginPath();
    points.forEach(([px, py], idx) => {
      const x = pad + 12 + px * (innerW - 24);
      const y = pad + 12 + py * (innerH - 24);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "#7D4C34";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  };

  // North America
  drawContinent(
    [
      [0.06, 0.16],
      [0.2, 0.12],
      [0.28, 0.24],
      [0.24, 0.36],
      [0.19, 0.44],
      [0.13, 0.38],
      [0.09, 0.28],
    ],
    "#C48C6A",
  );
  // South America
  drawContinent(
    [
      [0.2, 0.5],
      [0.27, 0.53],
      [0.3, 0.64],
      [0.25, 0.84],
      [0.21, 0.82],
      [0.18, 0.62],
    ],
    "#B87958",
  );
  // Europe
  drawContinent(
    [
      [0.44, 0.16],
      [0.57, 0.14],
      [0.58, 0.28],
      [0.49, 0.33],
      [0.43, 0.29],
    ],
    "#C28C68",
  );
  // Africa (prominent warm terracotta-ochre)
  drawContinent(
    [
      [0.43, 0.37],
      [0.56, 0.38],
      [0.61, 0.49],
      [0.57, 0.66],
      [0.52, 0.79],
      [0.47, 0.74],
      [0.45, 0.58],
      [0.4, 0.47],
    ],
    "#A95B3E",
  );
  // Asia
  drawContinent(
    [
      [0.58, 0.15],
      [0.84, 0.17],
      [0.9, 0.29],
      [0.83, 0.46],
      [0.73, 0.52],
      [0.64, 0.46],
      [0.59, 0.34],
    ],
    "#BD8362",
  );
  // Australia / Oceania
  drawContinent(
    [
      [0.76, 0.64],
      [0.88, 0.63],
      [0.91, 0.75],
      [0.83, 0.8],
      [0.75, 0.74],
    ],
    "#C58E6C",
  );

  // Dotted vintage maritime / flight expedition route arcs
  ctx.strokeStyle = "#8C472F";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(pad + innerW * 0.24, pad + innerH * 0.34);
  ctx.quadraticCurveTo(pad + innerW * 0.38, pad + innerH * 0.24, pad + innerW * 0.49, pad + innerH * 0.49);
  ctx.quadraticCurveTo(pad + innerW * 0.66, pad + innerH * 0.54, pad + innerW * 0.82, pad + innerH * 0.69);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ornate antique brass & charcoal 8-point compass rose (lower-left ocean)
  const cx = pad + 88;
  const cy = h - pad - 82;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#8F6B36";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 32 : 20;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 === 0 ? "#5C4028" : "#B58A48";
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#D4B06A";
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-5.5, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#EFE5D2";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5C4028";
  ctx.stroke();
  ctx.restore();

  drawGlassSheen(ctx, w, h, 0.05);
}

function drawAbstractArtGalleryCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Gallery-cream textured plaster/gesso canvas ground
  ctx.fillStyle = "#F1EBE0";
  ctx.fillRect(0, 0, w, h);

  // Subtle troweled gesso underpainting texture
  for (let i = 0; i < 160; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const sw = 30 + rand() * 110;
    const sh = 12 + rand() * 36;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255, 252, 246, 0.35)" : "rgba(218, 206, 188, 0.28)";
    ctx.fillRect(x, y, sw, sh);
  }

  // Helper for expressive impasto palette-knife strokes
  const drawKnifeStroke = (
    x: number,
    y: number,
    len: number,
    thick: number,
    angle: number,
    color: string,
    alpha = 0.94,
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Subtle paint thickness drop shadow
    ctx.fillStyle = "rgba(32, 22, 18, 0.14)";
    ctx.beginPath();
    ctx.roundRect(-len * 0.5 + 3, -thick * 0.5 + 4, len, thick, thick * 0.35);
    ctx.fill();

    // Main impasto pigment smear
    const g = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
    g.addColorStop(0, rgba(shadeHex(color, -0.15), alpha * 0.85));
    g.addColorStop(0.5, rgba(color, alpha));
    g.addColorStop(1, rgba(shadeHex(color, 0.14), alpha * 0.72));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-len * 0.5, -thick * 0.5, len, thick, thick * 0.3);
    ctx.fill();

    // Bristle / knife ridge striations
    for (let s = -thick * 0.36; s < thick * 0.36; s += 4.5) {
      ctx.strokeStyle =
        rand() > 0.5 ? "rgba(255, 248, 238, 0.16)" : "rgba(24, 16, 14, 0.15)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, s);
      ctx.lineTo(len * 0.42, s + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Broad dusky plum & charcoal compositional anchors
  drawKnifeStroke(w * 0.34, h * 0.48, 280, 118, -0.34, "#49273D", 0.88);
  drawKnifeStroke(w * 0.64, h * 0.6, 260, 108, 0.22, "#2F2A2B", 0.85);
  drawKnifeStroke(w * 0.52, h * 0.36, 310, 96, -0.12, "#B87D3B", 0.86);

  // Expressive Auréve burgundy hero impasto sweeps
  drawKnifeStroke(w * 0.42, h * 0.56, 320, 92, -0.24, "#5A1828", 0.96);
  drawKnifeStroke(w * 0.56, h * 0.46, 210, 74, 0.42, "#6E2034", 0.9);
  drawKnifeStroke(w * 0.28, h * 0.36, 190, 62, 0.3, "#5A1828", 0.88);

  // Warm burnt ochre & gold-ochre highlights
  drawKnifeStroke(w * 0.68, h * 0.38, 220, 58, -0.38, "#C68B42", 0.92);
  drawKnifeStroke(w * 0.36, h * 0.72, 230, 52, 0.14, "#B87D3B", 0.9);

  // Gestural warm charcoal & alabaster knife marks for museum depth
  drawKnifeStroke(w * 0.48, h * 0.66, 260, 28, -0.08, "#262324", 0.92);
  drawKnifeStroke(w * 0.58, h * 0.52, 185, 34, -0.44, "#FAF4E8", 0.88);
  drawKnifeStroke(w * 0.32, h * 0.5, 160, 26, 0.26, "#F4ECE0", 0.82);

  // Expressive fine charcoal dry-brush gestural arcs
  ctx.strokeStyle = "rgba(38, 33, 32, 0.68)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * 0.18, h * 0.72);
  ctx.bezierCurveTo(w * 0.34, h * 0.24, w * 0.62, h * 0.78, w * 0.82, h * 0.26);
  ctx.stroke();

  drawPaperGrain(ctx, w, h, rand, 1800, 0.05, 0.05);
}

function drawJapandiEnsoArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Warm handmade cream washi paper ground
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, "#F5F0E6");
  bg.addColorStop(1, "#EAE1D1");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Delicate organic washi paper mulberry fibers
  for (let i = 0; i < 240; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 8 + rand() * 24;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle =
      rand() > 0.4 ? "rgba(186, 172, 150, 0.22)" : "rgba(255, 253, 248, 0.36)";
    ctx.lineWidth = 0.8 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.3) * len * 0.5,
      y + Math.sin(ang + 0.3) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len,
    );
    ctx.stroke();
  }

  // Serene single-stroke sumi-e ink Ensō circle with authentic dry-brush bristles
  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseRadius = Math.min(w, h) * 0.31;
  const startAngle = -Math.PI * 0.62;
  const sweep = Math.PI * 1.76; // Intentional calm wabi-sabi opening

  const bristleCount = 24;
  for (let b = 0; b < bristleCount; b++) {
    const radialOffset = ((b / (bristleCount - 1)) - 0.5) * 34;
    const steps = 96;
    const dryCutoff = 0.62 + rand() * 0.38;

    ctx.beginPath();
    let penDown = false;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      if (t > dryCutoff && rand() > 0.38) {
        penDown = false;
        continue;
      }

      const angle = startAngle + t * sweep;
      const organicWobble =
        Math.sin(t * Math.PI * 3 + b * 0.4) * 3.5 + Math.cos(t * Math.PI * 5) * 2.2;
      const taper = 1 - Math.pow(t, 1.8) * 0.48;
      const r = baseRadius + radialOffset * taper + organicWobble;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;

      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
    }

    const inkAlpha = (1 - Math.abs(radialOffset) / 24) * (0.28 + rand() * 0.34);
    ctx.strokeStyle =
      b % 3 === 0
        ? `rgba(44, 39, 35, ${inkAlpha})`
        : `rgba(68, 60, 54, ${inkAlpha * 0.85})`;
    ctx.lineWidth = 2.2 + (1 - Math.abs(radialOffset) / 22) * 3.8;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Subtle vermilion-clay traditional studio seal stamp in lower-right quadrant
  const sx = w * 0.76;
  const sy = h * 0.77;
  ctx.fillStyle = "rgba(158, 59, 51, 0.82)";
  ctx.fillRect(sx, sy, 22, 22);
  ctx.strokeStyle = "#F2ECE0";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sx + 3, sy + 3, 16, 16);
  ctx.beginPath();
  ctx.moveTo(sx + 7, sy + 11);
  ctx.lineTo(sx + 15, sy + 11);
  ctx.moveTo(sx + 11, sy + 6);
  ctx.lineTo(sx + 11, sy + 16);
  ctx.stroke();

  drawPaperGrain(ctx, w, h, rand, 1200, 0.04, 0.04);
}

function drawContemporaryLuxuryGoldArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Deep plum-charcoal dark marble stone wash
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#171419");
  bg.addColorStop(0.42, "#2A1D27");
  bg.addColorStop(0.68, "#1E191E");
  bg.addColorStop(1, "#121114");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft ivory & muted plum stone-wash mist clouds
  for (let i = 0; i < 24; i++) {
    const cx = rand() * w;
    const cy = rand() * h;
    const rad = 50 + rand() * 140;
    const mist = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    mist.addColorStop(
      0,
      i % 3 === 0 ? "rgba(236, 226, 210, 0.14)" : "rgba(104, 48, 68, 0.16)",
    );
    mist.addColorStop(1, "rgba(20, 16, 20, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Luminous alabaster mist band along the horizon
  const horizonY = h * 0.54;
  const mistBand = ctx.createLinearGradient(0, horizonY - 90, 0, horizonY + 80);
  mistBand.addColorStop(0, "rgba(244, 236, 224, 0)");
  mistBand.addColorStop(0.48, "rgba(244, 236, 224, 0.24)");
  mistBand.addColorStop(0.55, "rgba(222, 186, 118, 0.28)");
  mistBand.addColorStop(1, "rgba(24, 20, 24, 0)");
  ctx.fillStyle = mistBand;
  ctx.fillRect(0, horizonY - 90, w, 170);

  // Hammered champagne-gold leaf foil abstract ridges splitting the horizon
  for (let i = 0; i < 42; i++) {
    const fx = (i / 42) * w + (rand() - 0.5) * 24;
    const fy = horizonY + Math.sin(i * 0.25) * 18 + (rand() - 0.5) * 26;
    const fw = 18 + rand() * 44;
    const fh = 8 + rand() * 24;
    const goldGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    goldGrad.addColorStop(0, "#9E7835");
    goldGrad.addColorStop(0.45, "#E8CE96");
    goldGrad.addColorStop(0.8, "#C9A154");
    goldGrad.addColorStop(1, "#85622A");
    ctx.fillStyle = goldGrad;
    ctx.globalAlpha = 0.55 + rand() * 0.42;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + fw, fy + (rand() - 0.5) * 10);
    ctx.lineTo(fx + fw * 0.88, fy + fh);
    ctx.lineTo(fx - fw * 0.1, fy + fh * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Delicate diagonal gold-leaf mineral veins radiating above & below horizon
  for (let v = 0; v < 8; v++) {
    let x = rand() * w;
    let y = v < 4 ? rand() * (h * 0.45) : horizonY + rand() * (h * 0.4);
    ctx.strokeStyle = v % 2 === 0 ? "rgba(232, 202, 138, 0.52)" : "rgba(236, 230, 222, 0.25)";
    ctx.lineWidth = 0.8 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let step = 0; step < 26; step++) {
      x += 12 + rand() * 18;
      y += (rand() - 0.5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  drawGlassSheen(ctx, w, h, 0.08);
}

function drawBespokePlasterReliefArt(ctx: CanvasRenderingContext2D, w: number, h: number, rand: () => number): void {
  // Warm alabaster & travertine plaster base
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#F5EFE6");
  bg.addColorStop(0.55, "#EAE0D0");
  bg.addColorStop(1, "#DFD2BE");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal travertine plaster skim marks
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255, 252, 246, 0.14)" : "rgba(154, 136, 114, 0.07)";
    ctx.fillRect(0, y, w, 1.5);
  }

  // Nested sculpted architectural plaster arches with directional sunlight shadow
  const arches = [
    { cx: w * 0.42, baseY: h * 0.88, rx: 148, straightH: 150, fill: "#E3D6C3" },
    { cx: w * 0.42, baseY: h * 0.88, rx: 104, straightH: 120, fill: "#EFE7D9" },
    { cx: w * 0.65, baseY: h * 0.88, rx: 92, straightH: 96, fill: "#D4C2AA" },
  ];

  for (const a of arches) {
    ctx.save();
    ctx.shadowColor = "rgba(74, 58, 42, 0.18)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = a.fill;
    ctx.beginPath();
    ctx.moveTo(a.cx - a.rx, a.baseY);
    ctx.lineTo(a.cx - a.rx, a.baseY - a.straightH);
    ctx.arc(a.cx, a.baseY - a.straightH, a.rx, Math.PI, 0, false);
    ctx.lineTo(a.cx + a.rx, a.baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Brushed gold hairline architectural arc inlay
  ctx.strokeStyle = "#C5A059";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(w * 0.54, h * 0.42, 116, Math.PI * 1.12, Math.PI * 1.94);
  ctx.stroke();

  // Tactile vertical plaster relief ribs in foreground right arch
  for (let i = -3; i <= 3; i++) {
    const rx = w * 0.65 + i * 18;
    ctx.fillStyle = "rgba(116, 98, 78, 0.14)";
    ctx.fillRect(rx + 2, h * 0.52, 6, h * 0.34);
    ctx.fillStyle = "#E9DEC9";
    ctx.fillRect(rx, h * 0.52, 6, h * 0.34);
  }

  drawPaperGrain(ctx, w, h, rand, 1600, 0.04, 0.05);
}

export function getThemeArtworkTexture(themeId: string, accentHex?: string): THREE.CanvasTexture | null {
  const normalizedTheme = (themeId || "neutral").trim().toLowerCase();
  const accentKey =
    normalizedTheme === "sports" && isSaturatedAccent(accentHex)
      ? normalizeHex(accentHex, "#9E1B24")
      : "default";
  const cacheKey = `theme-art:${normalizedTheme}:${accentKey}`;

  return getOrCreateCanvasTexture(cacheKey, 640, 480, THREE.ClampToEdgeWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(hashString(cacheKey));

    switch (normalizedTheme) {
      case "sports":
        drawSportsWallArt(ctx, w, h, rand, accentHex);
        break;
      case "anime":
        drawAnimeTokyoArt(ctx, w, h, rand);
        break;
      case "oak-heritage":
        drawOakHeritageAdireArt(ctx, w, h, rand);
        break;
      case "lifestyle-music":
        drawMusicVinylArt(ctx, w, h, rand);
        break;
      case "lifestyle-film":
        drawFilmCinemaArt(ctx, w, h, rand);
        break;
      case "lifestyle-travel":
        drawTravelMapArt(ctx, w, h, rand);
        break;
      case "lifestyle-art":
        drawAbstractArtGalleryCanvas(ctx, w, h, rand);
        break;
      case "japandi":
        drawJapandiEnsoArt(ctx, w, h, rand);
        break;
      case "contemporary-luxury":
        drawContemporaryLuxuryGoldArt(ctx, w, h, rand);
        break;
      case "bespoke":
      case "neutral":
      default:
        drawBespokePlasterReliefArt(ctx, w, h, rand);
        break;
    }
  });
}

// ==================== 3. WOVEN KILIM RUG TEXTURE ====================

export function getKilimRugTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture("kilim-rug:v1", 512, 512, THREE.RepeatWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(440917);

    // Warm sandstone cream flatweave base
    ctx.fillStyle = "#E6D5BE";
    ctx.fillRect(0, 0, w, h);

    // Repeating horizontal Kilim woven stripes & geometric diamond bands
    const bands: ReadonlyArray<{ y: number; bh: number; color: string; pattern?: "diamonds" | "zigzag" | "dots" }> = [
      { y: 0, bh: 28, color: "#A9553B" },
      { y: 28, bh: 10, color: "#362923" },
      { y: 38, bh: 18, color: "#E6D5BE", pattern: "dots" },
      { y: 56, bh: 14, color: "#29595E" },
      { y: 70, bh: 112, color: "#E6D5BE", pattern: "diamonds" },
      { y: 182, bh: 14, color: "#29595E" },
      { y: 196, bh: 44, color: "#C89242", pattern: "zigzag" },
      { y: 240, bh: 16, color: "#362923" },
      { y: 256, bh: 28, color: "#A9553B" },
      { y: 284, bh: 10, color: "#362923" },
      { y: 294, bh: 18, color: "#E6D5BE", pattern: "dots" },
      { y: 312, bh: 14, color: "#29595E" },
      { y: 326, bh: 112, color: "#E6D5BE", pattern: "diamonds" },
      { y: 438, bh: 14, color: "#29595E" },
      { y: 452, bh: 44, color: "#A9553B", pattern: "zigzag" },
      { y: 496, bh: 16, color: "#362923" },
    ];

    for (const band of bands) {
      ctx.fillStyle = band.color;
      ctx.fillRect(0, band.y, w, band.bh);

      if (band.pattern === "diamonds") {
        const count = 4;
        const step = w / count;
        const cy = band.y + band.bh * 0.5;
        for (let i = 0; i < count; i++) {
          const cx = step * (i + 0.5);
          // Stepped Kilim diamond medallion (outer terracotta, mid petrol-teal, core ochre/cream)
          const layers: ReadonlyArray<readonly [number, number, string]> = [
            [52, 46, "#A9553B"],
            [36, 32, "#29595E"],
            [22, 19, "#C89242"],
            [10, 9, "#E6D5BE"],
          ];
          for (const [rx, ry, col] of layers) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(cx, cy - ry);
            ctx.lineTo(cx + rx, cy);
            ctx.lineTo(cx, cy + ry);
            ctx.lineTo(cx - rx, cy);
            ctx.closePath();
            ctx.fill();
          }
          // Small charcoal diamond bridge between medallions
          ctx.fillStyle = "#362923";
          ctx.beginPath();
          ctx.moveTo(cx + step * 0.5, cy - 12);
          ctx.lineTo(cx + step * 0.5 + 10, cy);
          ctx.lineTo(cx + step * 0.5, cy + 12);
          ctx.lineTo(cx + step * 0.5 - 10, cy);
          ctx.closePath();
          ctx.fill();
        }
      } else if (band.pattern === "zigzag") {
        ctx.strokeStyle = "#E6D5BE";
        ctx.lineWidth = 6;
        ctx.beginPath();
        const mid = band.y + band.bh * 0.5;
        for (let x = 0; x <= w; x += 32) {
          ctx.lineTo(x, x % 64 === 0 ? mid - 11 : mid + 11);
        }
        ctx.stroke();

        ctx.strokeStyle = "#29595E";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (band.pattern === "dots") {
        ctx.fillStyle = "#A9553B";
        for (let x = 16; x < w; x += 32) {
          ctx.fillRect(x - 4, band.y + 5, 8, 8);
        }
      }
    }

    // Authentic hand-loomed Kilim weft & warp yarn slub overlay
    for (let y = 0; y < h; y += 3) {
      for (let x = 0; x < w; x += 10) {
        ctx.fillStyle =
          rand() > 0.5
            ? `rgba(255, 248, 236, ${0.06 + rand() * 0.08})`
            : `rgba(42, 30, 22, ${0.06 + rand() * 0.09})`;
        ctx.fillRect(x, y, 7, 1.8);
      }
    }
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = `rgba(38, 26, 18, ${0.04 + rand() * 0.05})`;
      ctx.fillRect(x, 0, 1, h);
    }
  });
}

// ==================== 4. HONED NERO MARQUINA MARBLE TEXTURE ====================

export function getNeroMarbleTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture("nero-marquina:v1", 512, 512, THREE.RepeatWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(773192);

    // Honed Nero Marquina deep charcoal-black stone base
    ctx.fillStyle = "#19191B";
    ctx.fillRect(0, 0, w, h);

    // Subtle organic mineral clouding across the slab
    for (let i = 0; i < 48; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const rad = 36 + rand() * 110;
      const tone = rand() > 0.5 ? "rgba(42, 42, 46, 0.24)" : "rgba(12, 12, 14, 0.3)";
      // Draw tiled wrapped copies so RepeatWrapping stays seamless
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          const g = ctx.createRadialGradient(cx + ox, cy + oy, 2, cx + ox, cy + oy, rad);
          g.addColorStop(0, tone);
          g.addColorStop(1, "rgba(25, 25, 27, 0)");
          ctx.fillStyle = g;
          ctx.fillRect(cx + ox - rad, cy + oy - rad, rad * 2, rad * 2);
        }
      }
    }

    // Helper to draw organic diagonal branching veins with tiled wrapping
    const drawVein = (
      startX: number,
      startY: number,
      steps: number,
      color: string,
      baseWidth: number,
      branchChance: number,
    ) => {
      const pts: Array<[number, number]> = [[startX, startY]];
      let x = startX;
      let y = startY;
      for (let i = 0; i < steps; i++) {
        x += 10 + rand() * 14;
        y += 8 + (rand() - 0.32) * 16;
        pts.push([x, y]);
      }

      const strokePolyline = (dx: number, dy: number) => {
        ctx.beginPath();
        pts.forEach(([px, py], idx) => {
          if (idx === 0) ctx.moveTo(px + dx, py + dy);
          else ctx.lineTo(px + dx, py + dy);
        });
        ctx.stroke();
      };

      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          // Soft calcite halo
          ctx.strokeStyle = color;
          ctx.lineWidth = baseWidth * 2.4;
          ctx.globalAlpha = 0.16;
          strokePolyline(ox, oy);

          // Crisp mineral vein core
          ctx.lineWidth = baseWidth;
          ctx.globalAlpha = 0.78;
          strokePolyline(ox, oy);
        }
      }
      ctx.globalAlpha = 1;

      // Secondary capillary branches
      for (let i = 4; i < pts.length - 4; i += 5) {
        if (rand() < branchChance) {
          const [bx, by] = pts[i]!;
          drawVein(bx, by, Math.floor(steps * 0.42), color, baseWidth * 0.52, 0);
        }
      }
    };

    // Primary dramatic white/silver calcite diagonal veins
    drawVein(18, 24, 38, "#ECEAE4", 2.4, 0.55);
    drawVein(230, 12, 34, "#D6D4CE", 1.9, 0.5);
    drawVein(40, 290, 32, "#E4E1DA", 1.7, 0.45);
    drawVein(310, 220, 28, "#C7C5BE", 1.3, 0.35);

    // Ultra-subtle champagne-gold hairline mineral veins
    drawVein(110, 64, 30, "#C9A55C", 0.9, 0.28);
    drawVein(280, 340, 26, "#B9924A", 0.8, 0.25);

    // Fine honed micro-stone grain
    drawPaperGrain(ctx, w, h, rand, 1800, 0.05, 0.04);
  });
}

// ==================== 5. ANAMORPHIC CINEMA SCREEN TEXTURE ====================

export function getCinemaScreenTexture(): THREE.CanvasTexture | null {
  return getOrCreateCanvasTexture("cinema-screen:v1", 640, 360, THREE.ClampToEdgeWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(551823);

    // True 2.39:1 black anamorphic letterbox bars
    ctx.fillStyle = "#050608";
    ctx.fillRect(0, 0, w, h);

    const barH = 46;
    const frameY = barH;
    const frameH = h - barH * 2;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, frameY, w, frameH);
    ctx.clip();

    // Prestige golden-hour desert & architectural horizon sky
    const sky = ctx.createLinearGradient(0, frameY, 0, frameY + frameH * 0.68);
    sky.addColorStop(0, "#1D1A29");
    sky.addColorStop(0.32, "#593842");
    sky.addColorStop(0.68, "#C87948");
    sky.addColorStop(1, "#F6CA80");
    ctx.fillStyle = sky;
    ctx.fillRect(0, frameY, w, frameH);

    // Low golden sun orb & atmospheric haze
    const sunX = w * 0.64;
    const sunY = frameY + frameH * 0.58;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
    sunGlow.addColorStop(0, "rgba(255, 246, 214, 0.96)");
    sunGlow.addColorStop(0.22, "rgba(250, 202, 122, 0.56)");
    sunGlow.addColorStop(0.65, "rgba(208, 122, 68, 0.18)");
    sunGlow.addColorStop(1, "rgba(208, 122, 68, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, frameY, w, frameH);

    // Soft volumetric diagonal golden sunbeams
    for (let i = 0; i < 4; i++) {
      const bx = sunX - 240 + i * 110;
      const ray = ctx.createLinearGradient(sunX, sunY, bx, frameY);
      ray.addColorStop(0, "rgba(255, 232, 174, 0.16)");
      ray.addColorStop(1, "rgba(255, 232, 174, 0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.lineTo(bx - 30, frameY);
      ctx.lineTo(bx + 42, frameY);
      ctx.closePath();
      ctx.fill();
    }

    // Sweeping distant desert mountain ridge
    const horizY = frameY + frameH * 0.65;
    ctx.fillStyle = "#4A2B28";
    ctx.beginPath();
    ctx.moveTo(0, horizY);
    ctx.quadraticCurveTo(w * 0.22, horizY - 34, w * 0.44, horizY - 8);
    ctx.quadraticCurveTo(w * 0.72, horizY - 26, w, horizY - 6);
    ctx.lineTo(w, frameY + frameH);
    ctx.lineTo(0, frameY + frameH);
    ctx.closePath();
    ctx.fill();

    // Minimalist brutalist architectural monolith silhouette in midground
    ctx.fillStyle = "#26181A";
    ctx.fillRect(w * 0.26, horizY - 56, 78, 66);
    ctx.fillRect(w * 0.37, horizY - 38, 42, 48);
    // Illuminated warm architectural slit window
    ctx.fillStyle = "#FCE2A6";
    ctx.fillRect(w * 0.26 + 34, horizY - 40, 8, 30);

    // Sculpted foreground dark sandstone dune curve
    const duneGrad = ctx.createLinearGradient(0, horizY, 0, frameY + frameH);
    duneGrad.addColorStop(0, "#38211C");
    duneGrad.addColorStop(1, "#140D0E");
    ctx.fillStyle = duneGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizY + 14);
    ctx.bezierCurveTo(w * 0.28, horizY - 6, w * 0.56, horizY + 38, w, horizY + 10);
    ctx.lineTo(w, frameY + frameH);
    ctx.lineTo(0, frameY + frameH);
    ctx.closePath();
    ctx.fill();

    // Subtle anamorphic horizontal cinema lens flare
    const flare = ctx.createLinearGradient(sunX - 240, sunY, sunX + 240, sunY);
    flare.addColorStop(0, "rgba(255, 224, 168, 0)");
    flare.addColorStop(0.5, "rgba(255, 236, 188, 0.34)");
    flare.addColorStop(1, "rgba(255, 224, 168, 0)");
    ctx.fillStyle = flare;
    ctx.fillRect(sunX - 240, sunY - 2, 480, 4);

    // Subtle warm 35mm cinema film grain
    drawPaperGrain(ctx, w, h, rand, 1800, 0.06, 0.05);

    ctx.restore();
  });
}

// ==================== 6. FLOODLIT STADIUM SCREEN TEXTURE ====================

export function getStadiumScreenTexture(accentHex?: string): THREE.CanvasTexture | null {
  const accent = isSaturatedAccent(accentHex) ? normalizeHex(accentHex, "#9E1B24") : "#9E1B24";
  const cacheKey = `stadium-screen:${accent}`;

  return getOrCreateCanvasTexture(cacheKey, 640, 360, THREE.ClampToEdgeWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(hashString(cacheKey));

    // Deep night stadium atmosphere upper sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    sky.addColorStop(0, "#0A101C");
    sky.addColorStop(0.6, "#142033");
    sky.addColorStop(1, "#1E2E42");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Upper stadium bowl roof structure & glowing floodlight bokeh banks
    ctx.fillStyle = "#0F1624";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h * 0.24);
    ctx.quadraticCurveTo(w * 0.5, h * 0.14, 0, h * 0.24);
    ctx.closePath();
    ctx.fill();

    // Bright floodlight clusters along stadium roof edge
    for (let i = 0; i < 9; i++) {
      const fx = 42 + (i / 8) * (w - 84);
      const fy = h * 0.18 + Math.pow((i - 4) / 4, 2) * 18;
      const fl = ctx.createRadialGradient(fx, fy, 2, fx, fy, 32);
      fl.addColorStop(0, "rgba(255, 252, 238, 0.96)");
      fl.addColorStop(0.35, "rgba(232, 240, 255, 0.35)");
      fl.addColorStop(1, "rgba(232, 240, 255, 0)");
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.arc(fx, fy, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blurred crowd stands with accent team-color bokeh flecks
    const standsTop = h * 0.23;
    const pitchTop = h * 0.43;
    ctx.fillStyle = "#182130";
    ctx.fillRect(0, standsTop, w, pitchTop - standsTop);

    for (let i = 0; i < 320; i++) {
      const cx = rand() * w;
      const cy = standsTop + 4 + rand() * (pitchTop - standsTop - 10);
      const r = 1.4 + rand() * 2.4;
      const pick = rand();
      ctx.fillStyle =
        pick > 0.66
          ? rgba(accent, 0.55)
          : pick > 0.38
            ? `rgba(244, 236, 218, ${0.22 + rand() * 0.38})`
            : `rgba(128, 152, 186, ${0.2 + rand() * 0.3})`;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Perimeter LED advertising board glow strip (clean gold/accent abstract band, zero brands)
    ctx.fillStyle = accent;
    ctx.fillRect(0, pitchTop - 7, w, 7);
    ctx.fillStyle = "rgba(255, 238, 198, 0.72)";
    for (let x = 14; x < w; x += 64) {
      ctx.fillRect(x, pitchTop - 5, 28, 3);
    }

    // Lush striped floodlit emerald pitch
    const pitchH = h - pitchTop;
    const basePitch = ctx.createLinearGradient(0, pitchTop, 0, h);
    basePitch.addColorStop(0, "#1E6B34");
    basePitch.addColorStop(0.5, "#247E3D");
    basePitch.addColorStop(1, "#1B5E2E");
    ctx.fillStyle = basePitch;
    ctx.fillRect(0, pitchTop, w, pitchH);

    // Perspective mowed pitch stripes
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) {
        const t0 = i / stripes;
        const t1 = (i + 1) / stripes;
        const topX0 = t0 * w;
        const topX1 = t1 * w;
        const botX0 = w * 0.5 + (topX0 - w * 0.5) * 1.45;
        const botX1 = w * 0.5 + (topX1 - w * 0.5) * 1.45;
        ctx.fillStyle = "rgba(182, 245, 168, 0.11)";
        ctx.beginPath();
        ctx.moveTo(topX0, pitchTop);
        ctx.lineTo(topX1, pitchTop);
        ctx.lineTo(botX1, h);
        ctx.lineTo(botX0, h);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crisp white broadcast pitch markings
    ctx.strokeStyle = "rgba(248, 250, 246, 0.88)";
    ctx.lineWidth = 2.4;
    // Far touchline
    ctx.beginPath();
    ctx.moveTo(0, pitchTop + 14);
    ctx.lineTo(w, pitchTop + 14);
    // Halfway line
    ctx.moveTo(w * 0.5, pitchTop + 14);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    // Center circle & center spot
    ctx.beginPath();
    ctx.ellipse(w * 0.5, pitchTop + pitchH * 0.46, 94, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#F8FAF6";
    ctx.beginPath();
    ctx.arc(w * 0.5, pitchTop + pitchH * 0.46, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Left & right penalty area perspective lines
    ctx.beginPath();
    ctx.moveTo(0, pitchTop + 56);
    ctx.lineTo(94, pitchTop + 56);
    ctx.lineTo(68, pitchTop + 158);
    ctx.lineTo(0, pitchTop + 158);
    ctx.moveTo(w, pitchTop + 56);
    ctx.lineTo(w - 94, pitchTop + 56);
    ctx.lineTo(w - 68, pitchTop + 158);
    ctx.lineTo(w, pitchTop + 158);
    ctx.stroke();

    // Subtle clean broadcast score bug bar (top-left, generic HOM 2 — 1 AWY)
    const bx = 22;
    const by = 18;
    ctx.fillStyle = "rgba(12, 16, 24, 0.86)";
    ctx.beginPath();
    ctx.roundRect(bx, by, 212, 30, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Home team accent swatch + Away ivory swatch
    ctx.fillStyle = accent;
    ctx.fillRect(bx + 6, by + 6, 5, 18);
    ctx.fillStyle = "#E8E2D6";
    ctx.fillRect(bx + 154, by + 6, 5, 18);

    ctx.fillStyle = "#F8F6F0";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("HOM  2 — 1  AWY", bx + 18, by + 15.5);

    ctx.fillStyle = "#D4B06A";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("78'", bx + 202, by + 15.5);
  });
}

// ==================== 7. MONOCHROME GALLERY PHOTOGRAPHY PRINTS (9 VARIATIONS) ====================

export function getMonochromePhotoTexture(index: number): THREE.CanvasTexture | null {
  const variant = ((Math.floor(index) % 9) + 9) % 9;
  const cacheKey = `mono-photo:${variant}`;

  return getOrCreateCanvasTexture(cacheKey, 256, 320, THREE.ClampToEdgeWrapping, (ctx, w, h) => {
    const rand = createSeededRandom(hashString(cacheKey) + 913);

    // Wide crisp gallery white archival mat
    ctx.fillStyle = "#F6F3EE";
    ctx.fillRect(0, 0, w, h);

    const padX = 28;
    const padY = 34;
    const pw = w - padX * 2;
    const ph = h - padY * 2;

    // Beveled inner mat shadow line
    ctx.strokeStyle = "rgba(44, 42, 40, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(padX - 1, padY - 1, pw + 2, ph + 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padY, pw, ph);
    ctx.clip();

    // Base silver-gelatin paper tone
    ctx.fillStyle = "#E4E1DC";
    ctx.fillRect(padX, padY, pw, ph);

    if (variant === 0) {
      // 0: Architectural arches (receding sunlit colonnade)
      ctx.fillStyle = "#2A2A2B";
      ctx.fillRect(padX, padY, pw, ph);
      const archScales = [1.0, 0.72, 0.48];
      const shades = ["#6A6968", "#B3B0AC", "#EAE7E2"];
      archScales.forEach((sc, idx) => {
        const aw = pw * 0.72 * sc;
        const ah = ph * 0.76 * sc;
        const ax = padX + pw * 0.5 + (idx - 1) * 8;
        ctx.fillStyle = shades[idx]!;
        ctx.beginPath();
        ctx.moveTo(ax - aw * 0.5, padY + ph);
        ctx.lineTo(ax - aw * 0.5, padY + ph - ah + aw * 0.5);
        ctx.arc(ax, padY + ph - ah + aw * 0.5, aw * 0.5, Math.PI, 0, false);
        ctx.lineTo(ax + aw * 0.5, padY + ph);
        ctx.closePath();
        ctx.fill();
      });
    } else if (variant === 1) {
      // 1: Sunlit shadow stairs
      ctx.fillStyle = "#D8D5D0";
      ctx.fillRect(padX, padY, pw, ph);
      for (let s = 0; s < 8; s++) {
        const sy = padY + 46 + s * 26;
        const sx = padX + s * 14;
        ctx.fillStyle = "#28282A";
        ctx.fillRect(sx, sy, pw - s * 14, 15);
        ctx.fillStyle = "#F0EDE8";
        ctx.fillRect(sx, sy - 11, pw - s * 14, 11);
      }
      // Dramatic diagonal architectural shadow slash
      ctx.fillStyle = "rgba(18, 18, 20, 0.55)";
      ctx.beginPath();
      ctx.moveTo(padX, padY);
      ctx.lineTo(padX + pw * 0.65, padY);
      ctx.lineTo(padX, padY + ph * 0.78);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 2) {
      // 2: Botanical stem silhouette
      const bg = ctx.createLinearGradient(padX, padY, padX + pw, padY + ph);
      bg.addColorStop(0, "#ECEAE4");
      bg.addColorStop(1, "#CBC7C0");
      ctx.fillStyle = bg;
      ctx.fillRect(padX, padY, pw, ph);

      ctx.strokeStyle = "#242322";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(padX + pw * 0.42, padY + ph);
      ctx.quadraticCurveTo(padX + pw * 0.46, padY + ph * 0.52, padX + pw * 0.62, padY + 26);
      ctx.stroke();

      const leaves: ReadonlyArray<readonly [number, number, number, number]> = [
        [0.46, 0.72, -0.7, 26],
        [0.49, 0.58, 0.65, 30],
        [0.52, 0.44, -0.55, 28],
        [0.56, 0.32, 0.5, 24],
        [0.6, 0.2, -0.35, 20],
      ];
      ctx.fillStyle = "#242322";
      for (const [lx, ly, ang, len] of leaves) {
        ctx.save();
        ctx.translate(padX + pw * lx, padY + ph * ly);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(len * 0.5, 0, len * 0.55, len * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (variant === 3) {
      // 3: Coastal horizon (long-exposure minimalist sea & mist)
      const sky = ctx.createLinearGradient(0, padY, 0, padY + ph * 0.62);
      sky.addColorStop(0, "#B8B6B2");
      sky.addColorStop(0.6, "#E8E6E2");
      sky.addColorStop(1, "#F5F3EF");
      ctx.fillStyle = sky;
      ctx.fillRect(padX, padY, pw, ph * 0.62);

      const sea = ctx.createLinearGradient(0, padY + ph * 0.62, 0, padY + ph);
      sea.addColorStop(0, "#3A3A3D");
      sea.addColorStop(0.45, "#6E6E70");
      sea.addColorStop(1, "#252527");
      ctx.fillStyle = sea;
      ctx.fillRect(padX, padY + ph * 0.62, pw, ph * 0.38);

      // Soft sea mist horizon shimmer
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(padX, padY + ph * 0.62 - 2, pw, 5);
    } else if (variant === 4) {
      // 4: Minimalist sculpture on plinth
      ctx.fillStyle = "#CFCBC4";
      ctx.fillRect(padX, padY, pw, ph);
      // Side light gradient
      const light = ctx.createLinearGradient(padX, 0, padX + pw, 0);
      light.addColorStop(0, "rgba(255,255,255,0.45)");
      light.addColorStop(1, "rgba(24,24,26,0.42)");
      ctx.fillStyle = light;
      ctx.fillRect(padX, padY, pw, ph);

      // Pedestal
      ctx.fillStyle = "#3D3C3B";
      ctx.fillRect(padX + pw * 0.28, padY + ph * 0.72, pw * 0.44, ph * 0.28);
      // Organic stone form
      const formG = ctx.createRadialGradient(
        padX + pw * 0.42,
        padY + ph * 0.44,
        8,
        padX + pw * 0.5,
        padY + ph * 0.48,
        62,
      );
      formG.addColorStop(0, "#F2F0EC");
      formG.addColorStop(0.6, "#848280");
      formG.addColorStop(1, "#232325");
      ctx.fillStyle = formG;
      ctx.beginPath();
      ctx.ellipse(padX + pw * 0.5, padY + ph * 0.48, 44, 58, 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 5) {
      // 5: Modernist facade louvers
      ctx.fillStyle = "#EAE7E1";
      ctx.fillRect(padX, padY, pw, ph);
      for (let x = padX + 12; x < padX + pw; x += 22) {
        ctx.fillStyle = "#222224";
        ctx.fillRect(x, padY, 8, ph);
        ctx.fillStyle = "rgba(40, 40, 44, 0.28)";
        ctx.fillRect(x + 8, padY, 6, ph);
      }
      ctx.fillStyle = "#18181A";
      ctx.fillRect(padX, padY + ph * 0.36, pw, 14);
      ctx.fillRect(padX, padY + ph * 0.72, pw, 14);
    } else if (variant === 6) {
      // 6: Ceramic vessels still life
      ctx.fillStyle = "#DCD8D1";
      ctx.fillRect(padX, padY, pw, ph);
      ctx.fillStyle = "#2C2B2B";
      ctx.fillRect(padX, padY + ph * 0.76, pw, ph * 0.24);
      // Tall amphora
      ctx.fillStyle = "#484746";
      ctx.beginPath();
      ctx.ellipse(padX + pw * 0.42, padY + ph * 0.58, 30, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(padX + pw * 0.36, padY + ph * 0.34, 24, 30);
      // Smaller sunlit vessel
      ctx.fillStyle = "#EFECE6";
      ctx.beginPath();
      ctx.ellipse(padX + pw * 0.66, padY + ph * 0.68, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 7) {
      // 7: Linen drapery folds
      for (let x = 0; x < pw; x++) {
        const wave = Math.sin(x * 0.11) * 0.5 + 0.5;
        const wave2 = Math.sin(x * 0.045 + 1.2) * 0.5 + 0.5;
        const lum = Math.round(52 + (wave * 0.65 + wave2 * 0.35) * 182);
        ctx.fillStyle = `rgb(${lum}, ${lum}, ${lum})`;
        ctx.fillRect(padX + x, padY, 1.5, ph);
      }
    } else {
      // 8: Courtyard light doorway
      ctx.fillStyle = "#1C1C1E";
      ctx.fillRect(padX, padY, pw, ph);
      ctx.fillStyle = "#EDEAE4";
      ctx.fillRect(padX + pw * 0.26, padY + ph * 0.18, pw * 0.48, ph * 0.58);
      // Light shaft falling across stone floor
      const shaft = ctx.createLinearGradient(padX + pw * 0.5, padY + ph * 0.76, padX + pw, padY + ph);
      shaft.addColorStop(0, "rgba(240, 237, 230, 0.88)");
      shaft.addColorStop(1, "rgba(240, 237, 230, 0.08)");
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(padX + pw * 0.26, padY + ph * 0.76);
      ctx.lineTo(padX + pw * 0.74, padY + ph * 0.76);
      ctx.lineTo(padX + pw, padY + ph);
      ctx.lineTo(padX + pw * 0.5, padY + ph);
      ctx.closePath();
      ctx.fill();
    }

    // Fine monochrome silver-gelatin film grain
    drawPaperGrain(ctx, w, h, rand, 1100, 0.08, 0.07);
    ctx.restore();
  });
}
