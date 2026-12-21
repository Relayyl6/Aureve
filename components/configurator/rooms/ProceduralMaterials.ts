"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { DesignState } from "@/lib/configurator/schema";

export type RoomTarget = {
  kind: "slot" | "surface";
  id: string;
};

export type RoomSceneProps = {
  state: DesignState;
  selectedTarget: RoomTarget | null;
  hoveredTarget: RoomTarget | null;
  onSelectTarget: (target: RoomTarget) => void;
  onHoverTarget: (target: RoomTarget | null) => void;
};

export type ProceduralTextureKind =
  | "oak"
  | "plaster"
  | "marble"
  | "rug"
  | "fluted"
  | "boucle"
  | "travertine"
  | "brushedMetal";

export const GOLD_ACCENT_HEX = "#C9A255";
export const BRASS_HEX = "#C5A059";
export const DARK_BRONZE_HEX = "#3D3228";

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const NAMED_FINISH_HEX: Record<string, string> = {
  ivory: "#F0E9DC",
  boucle: "#EFE8DC",
  cream: "#F3ECE1",
  linen: "#E5DAC8",
  sand: "#D7C6AF",
  oat: "#D9CCB8",
  taupe: "#B3A18E",
  stone: "#C8BFB2",
  travertine: "#DFD3BF",
  marble: "#EAE4DA",
  plaster: "#EFE9DF",
  oak: "#B99164",
  walnut: "#5C402C",
  espresso: "#3B2A1E",
  charcoal: "#383635",
  obsidian: "#252323",
  noir: "#222020",
  burgundy: "#6D2337",
  wine: "#5C1E2F",
  plum: "#4E2A3D",
  terracotta: "#B66A4A",
  rust: "#9E5238",
  ochre: "#C29248",
  olive: "#6C7156",
  sage: "#8A947E",
  forest: "#3A4E3F",
  emerald: "#2E5446",
  navy: "#2A384C",
  slate: "#596472",
  brass: "#C5A059",
  gold: "#C9A255",
  bronze: "#6A533E",
};

/**
 * Deterministic PRNG (Mulberry32) so procedural textures render identically across reloads.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const textureCache = new Map<string, THREE.CanvasTexture>();
const roundedBoxGeometryCache = new Map<string, THREE.BufferGeometry>();

function createCanvas(width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true,
  clamp = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function getOrCreateTexture(
  cacheKey: string,
  width: number,
  height: number,
  repeatX: number,
  repeatY: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options?: { isColor?: boolean; clamp?: boolean },
): THREE.CanvasTexture | null {
  const existing = textureCache.get(cacheKey);
  if (existing) return existing;

  const canvas = createCanvas(width, height);
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  draw(ctx, width, height);
  const texture = finalizeTexture(
    canvas,
    repeatX,
    repeatY,
    options?.isColor ?? true,
    options?.clamp ?? false,
  );
  textureCache.set(cacheKey, texture);
  return texture;
}

/**
 * Warm oak plank and wood-grain architectural flooring / millwork texture.
 */
export function oakWoodTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture | null {
  const key = `oak:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 512, 512, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(104729);
    ctx.fillStyle = "#C9A87E";
    ctx.fillRect(0, 0, w, h);

    const plankCount = 6;
    const plankH = h / plankCount;

    for (let p = 0; p < plankCount; p++) {
      const y0 = p * plankH;
      const shade = Math.floor((rand() - 0.5) * 18);
      const r = Math.min(255, Math.max(0, 202 + shade));
      const g = Math.min(255, Math.max(0, 170 + Math.floor(shade * 0.85)));
      const b = Math.min(255, Math.max(0, 132 + Math.floor(shade * 0.7)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, y0, w, plankH);

      // Fine horizontal wood grain streaks
      for (let i = 0; i < 42; i++) {
        const gy = y0 + rand() * plankH;
        const alpha = 0.04 + rand() * 0.08;
        ctx.strokeStyle =
          rand() > 0.35 ? `rgba(92,62,36,${alpha})` : `rgba(242,226,200,${alpha})`;
        ctx.lineWidth = 0.6 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        const wave = (rand() - 0.5) * 6;
        ctx.bezierCurveTo(w * 0.33, gy + wave, w * 0.66, gy - wave, w, gy);
        ctx.stroke();
      }

      // Subtle vertical plank butt-joint
      const jointX = ((p * 173 + 90) % (w - 80)) + 40;
      ctx.strokeStyle = "rgba(80,55,34,0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(jointX, y0);
      ctx.lineTo(jointX, y0 + plankH);
      ctx.stroke();

      // Horizontal plank seam
      ctx.strokeStyle = "rgba(74,50,30,0.28)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(w, y0);
      ctx.stroke();
    }
  });
}

/**
 * Subtle Venetian limewash / mineral plaster wall texture.
 */
export function plasterTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  const key = `plaster:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 512, 512, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(208313);
    ctx.fillStyle = "#EAE4DA";
    ctx.fillRect(0, 0, w, h);

    // Soft limewash trowel clouds
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const radius = 32 + rand() * 96;
      const grad = ctx.createRadialGradient(x, y, 4, x, y, radius);
      const bright = rand() > 0.5;
      const alpha = 0.03 + rand() * 0.05;
      grad.addColorStop(
        0,
        bright ? `rgba(255,252,247,${alpha})` : `rgba(176,164,148,${alpha})`,
      );
      grad.addColorStop(1, "rgba(234,228,218,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    // Fine mineral speckle
    for (let i = 0; i < 2400; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const alpha = 0.025 + rand() * 0.04;
      ctx.fillStyle =
        rand() > 0.5 ? `rgba(120,110,98,${alpha})` : `rgba(255,253,248,${alpha})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  });
}

/**
 * Subtle veined architectural marble / stone texture.
 */
export function marbleTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  const key = `marble:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 512, 512, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(319993);
    ctx.fillStyle = "#ECE7DF";
    ctx.fillRect(0, 0, w, h);

    // Soft mineral patches
    for (let i = 0; i < 45; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 40 + rand() * 110;
      const grad = ctx.createRadialGradient(x, y, 5, x, y, r);
      grad.addColorStop(0, `rgba(205,194,178,${0.05 + rand() * 0.06})`);
      grad.addColorStop(1, "rgba(236,231,223,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Organic flowing stone veins
    for (let v = 0; v < 14; v++) {
      let x = rand() * w;
      let y = 0;
      ctx.strokeStyle =
        v % 3 === 0
          ? `rgba(176,154,122,${0.14 + rand() * 0.12})`
          : `rgba(132,124,116,${0.1 + rand() * 0.12})`;
      ctx.lineWidth = 0.8 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 16;
      for (let s = 1; s <= steps; s++) {
        x += (rand() - 0.45) * 44;
        y = (s / steps) * h;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/**
 * Subtle bouclé / woven textile rug & upholstery texture.
 */
export function wovenRugTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture | null {
  const key = `rug:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 256, 256, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(442117);
    ctx.fillStyle = "#E6DEC9";
    ctx.fillRect(0, 0, w, h);

    const step = 6;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const isWarp = ((x / step + y / step) | 0) % 2 === 0;
        const jitter = (rand() - 0.5) * 16;
        const base = isWarp ? 226 + jitter : 210 + jitter;
        const r = Math.min(255, Math.max(0, Math.round(base)));
        const g = Math.min(255, Math.max(0, Math.round(base - 6)));
        const b = Math.min(255, Math.max(0, Math.round(base - 15)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }

    // Subtle slub threads
    for (let i = 0; i < 70; i++) {
      const y = rand() * h;
      ctx.strokeStyle = `rgba(148,136,120,${0.06 + rand() * 0.08})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
}

/**
 * Vertical architectural fluting / ribbed timber & plaster panel texture.
 */
export function flutedPanelTexture(repeatX = 6, repeatY = 1): THREE.CanvasTexture | null {
  const key = `fluted:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 256, 256, repeatX, repeatY, (ctx, w, h) => {
    const flutes = 16;
    const fluteW = w / flutes;

    for (let i = 0; i < flutes; i++) {
      const x = i * fluteW;
      const grad = ctx.createLinearGradient(x, 0, x + fluteW, 0);
      grad.addColorStop(0.0, "#B8A995");
      grad.addColorStop(0.22, "#EFE7DA");
      grad.addColorStop(0.55, "#F6F0E6");
      grad.addColorStop(0.85, "#CFC1AD");
      grad.addColorStop(1.0, "#A49480");
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, fluteW, h);
    }
  });
}

/**
 * Tactile woven ivory/cream bouclé nubby yarn-loop texture for luxury upholstery.
 */
export function boucleTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture | null {
  const key = `boucle:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 256, 256, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(556091);
    ctx.fillStyle = "#ECE6DC";
    ctx.fillRect(0, 0, w, h);

    // Interlocking woven backing grid
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? "rgba(182,172,158,0.16)" : "rgba(255,252,246,0.14)";
      ctx.fillRect(0, y, w, 2);
    }
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? "rgba(176,166,152,0.14)" : "rgba(255,252,246,0.12)";
      ctx.fillRect(x, 0, 2, h);
    }

    // Organic bouclé yarn loops & slubs
    for (let i = 0; i < 1150; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const radius = 1.6 + rand() * 3.1;
      const isHighlight = rand() > 0.42;

      // Soft shadow pocket beneath loop
      ctx.fillStyle = `rgba(148,138,124,${0.12 + rand() * 0.14})`;
      ctx.beginPath();
      ctx.arc(cx + 0.7, cy + 0.9, radius, 0, Math.PI * 2);
      ctx.fill();

      // Raised nubby yarn crest
      const tone = isHighlight ? 244 + Math.floor(rand() * 10) : 222 + Math.floor(rand() * 14);
      ctx.fillStyle = `rgba(${tone},${tone - 5},${tone - 12},${0.55 + rand() * 0.35})`;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/**
 * Warm honed vein-cut travertine porous limestone texture for plinths & feature walls.
 */
export function travertineTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  const key = `travertine:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 512, 512, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(673909);
    ctx.fillStyle = "#E5DAC8";
    ctx.fillRect(0, 0, w, h);

    // Horizontal sedimentary limestone strata
    for (let band = 0; band < 48; band++) {
      const y = (band / 48) * h + (rand() - 0.5) * 6;
      const bandH = 4 + rand() * 14;
      const bright = rand() > 0.48;
      const alpha = 0.06 + rand() * 0.12;
      ctx.fillStyle = bright
        ? `rgba(248,242,232,${alpha})`
        : `rgba(176,158,132,${alpha})`;
      ctx.fillRect(0, y, w, bandH);
    }

    // Subtle wavy mineral veins
    for (let v = 0; v < 26; v++) {
      const yBase = rand() * h;
      ctx.strokeStyle =
        v % 2 === 0
          ? `rgba(164,145,118,${0.12 + rand() * 0.1})`
          : `rgba(250,244,234,${0.14 + rand() * 0.1})`;
      ctx.lineWidth = 0.8 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      const waveA = (rand() - 0.5) * 14;
      const waveB = (rand() - 0.5) * 14;
      ctx.bezierCurveTo(w * 0.33, yBase + waveA, w * 0.66, yBase + waveB, w, yBase);
      ctx.stroke();
    }

    // Elongated honed travertine pores
    for (let p = 0; p < 340; p++) {
      const px = rand() * w;
      const py = rand() * h;
      const pw = 4 + rand() * 16;
      const ph = 1 + rand() * 2.2;
      ctx.fillStyle = `rgba(136,118,95,${0.1 + rand() * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(px, py, pw * 0.5, ph * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/**
 * Subtle brushed brass / satin bronze directional grain texture.
 */
export function brushedMetalTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  const key = `brushedMetal:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  return getOrCreateTexture(key, 256, 256, repeatX, repeatY, (ctx, w, h) => {
    const rand = createSeededRandom(789123);
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0, "#D8C8AA");
    baseGrad.addColorStop(0.5, "#ECE0C8");
    baseGrad.addColorStop(1, "#D2C09E");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Fine directional horizontal micro-brush striations
    for (let i = 0; i < 420; i++) {
      const y = rand() * h;
      const alpha = 0.04 + rand() * 0.09;
      ctx.strokeStyle =
        rand() > 0.45 ? `rgba(255,250,238,${alpha})` : `rgba(112,92,62,${alpha})`;
      ctx.lineWidth = 0.5 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
}

/**
 * Alpha-cutout botanical olive / fiddle-leaf cluster texture for crisp indoor trees.
 */
export function leafCardTexture(): THREE.CanvasTexture | null {
  const key = "botanical:leafCard:v1";
  return getOrCreateTexture(
    key,
    512,
    512,
    1,
    1,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);

      // Central woody twig & lateral petioles
      ctx.strokeStyle = "#5B4A37";
      ctx.lineCap = "round";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.96);
      ctx.quadraticCurveTo(w * 0.49, h * 0.52, w * 0.51, h * 0.14);
      ctx.stroke();

      const drawLeaf = (
        cx: number,
        cy: number,
        length: number,
        width: number,
        angle: number,
        toneOffset: number,
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        // Short petiole stem
        ctx.strokeStyle = "#5C4D39";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -length * 0.16);
        ctx.stroke();

        // Organic architectural fiddle/olive leaf silhouette
        const grad = ctx.createLinearGradient(-width * 0.5, 0, width * 0.5, -length);
        const r1 = Math.min(255, Math.max(0, 82 + toneOffset));
        const g1 = Math.min(255, Math.max(0, 108 + toneOffset));
        const b1 = Math.min(255, Math.max(0, 68 + Math.floor(toneOffset * 0.7)));
        const r2 = Math.min(255, Math.max(0, 114 + toneOffset));
        const g2 = Math.min(255, Math.max(0, 138 + toneOffset));
        const b2 = Math.min(255, Math.max(0, 92 + Math.floor(toneOffset * 0.7)));
        grad.addColorStop(0, `rgb(${r1},${g1},${b1})`);
        grad.addColorStop(0.65, `rgb(${r2},${g2},${b2})`);
        grad.addColorStop(1, `rgb(${r1 + 14},${g1 + 16},${b1 + 10})`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -length * 0.12);
        ctx.bezierCurveTo(
          -width * 0.58,
          -length * 0.34,
          -width * 0.62,
          -length * 0.78,
          0,
          -length,
        );
        ctx.bezierCurveTo(
          width * 0.62,
          -length * 0.78,
          width * 0.58,
          -length * 0.34,
          0,
          -length * 0.12,
        );
        ctx.closePath();
        ctx.fill();

        // Midrib vein
        ctx.strokeStyle = "rgba(182,196,154,0.48)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -length * 0.14);
        ctx.lineTo(0, -length * 0.92);
        ctx.stroke();

        // Lateral veins
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "rgba(182,196,154,0.32)";
        for (let v = 1; v <= 4; v++) {
          const vy = -length * (0.24 + v * 0.15);
          const span = width * (0.36 - Math.abs(v - 2.2) * 0.07);
          ctx.beginPath();
          ctx.moveTo(0, vy);
          ctx.quadraticCurveTo(-span * 0.5, vy - 6, -span, vy - 16);
          ctx.moveTo(0, vy);
          ctx.quadraticCurveTo(span * 0.5, vy - 6, span, vy - 16);
          ctx.stroke();
        }

        ctx.restore();
      };

      // Arranged natural botanical cluster of 9 sculpted leaves
      const leaves: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
        [w * 0.5, h * 0.84, 152, 74, -1.08, -10],
        [w * 0.5, h * 0.82, 156, 76, 1.04, -6],
        [w * 0.5, h * 0.68, 178, 86, -0.82, 2],
        [w * 0.5, h * 0.65, 174, 84, 0.86, 6],
        [w * 0.5, h * 0.5, 184, 88, -0.58, 10],
        [w * 0.5, h * 0.47, 180, 86, 0.56, 4],
        [w * 0.5, h * 0.34, 162, 78, -0.34, 14],
        [w * 0.5, h * 0.32, 164, 78, 0.36, 8],
        [w * 0.51, h * 0.24, 150, 72, 0.03, 16],
      ];

      for (const [cx, cy, len, wid, ang, tone] of leaves) {
        drawLeaf(cx, cy, len, wid, ang, tone);
      }
    },
    { isColor: true, clamp: true },
  );
}

/**
 * Soft radial ambient-occlusion contact-shadow decal texture for grounding furniture cleanly.
 */
export function softShadowDecalTexture(): THREE.CanvasTexture | null {
  const key = "decal:softShadowAO:v1";
  return getOrCreateTexture(
    key,
    256,
    256,
    1,
    1,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = w * 0.48;
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0.0, "rgba(28, 19, 15, 0.44)");
      grad.addColorStop(0.42, "rgba(28, 19, 15, 0.28)");
      grad.addColorStop(0.75, "rgba(28, 19, 15, 0.09)");
      grad.addColorStop(1.0, "rgba(28, 19, 15, 0.0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    { isColor: true, clamp: true },
  );
}

/**
 * Cached beveled rounded-box BufferGeometry keyed by dimensions, radius, and smoothness.
 * Reuses GPU geometries cleanly across renders with distortion-free box-projected UVs.
 */
export function createRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  radius = 0.04,
  smoothness = 3,
): THREE.BufferGeometry {
  const safeW = Math.max(0.004, w);
  const safeH = Math.max(0.004, h);
  const safeD = Math.max(0.004, d);
  const safeR = Math.max(0.001, Math.min(radius, safeW * 0.45, safeH * 0.45, safeD * 0.45));
  const safeSmooth = Math.max(1, Math.min(8, Math.round(smoothness)));

  const key = `${safeW.toFixed(4)}:${safeH.toFixed(4)}:${safeD.toFixed(4)}:${safeR.toFixed(4)}:${safeSmooth}`;
  const cached = roundedBoxGeometryCache.get(key);
  if (cached) return cached;

  // Build rectangular core extruded with rounded bevels on all 12 edges
  const innerW = Math.max(0.0005, safeW - safeR * 2);
  const innerH = Math.max(0.0005, safeH - safeR * 2);
  const x0 = -innerW / 2;
  const y0 = -innerH / 2;
  const rectShape = new THREE.Shape();
  rectShape.moveTo(x0, y0);
  rectShape.lineTo(x0 + innerW, y0);
  rectShape.lineTo(x0 + innerW, y0 + innerH);
  rectShape.lineTo(x0, y0 + innerH);
  rectShape.closePath();

  const extrudeDepth = Math.max(0.0005, safeD - safeR * 2);
  const geo = new THREE.ExtrudeGeometry(rectShape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: safeSmooth,
    steps: 1,
    bevelSize: safeR,
    bevelThickness: safeR,
    curveSegments: safeSmooth,
  });

  geo.center();
  geo.computeVertexNormals();

  // Box-project UVs in metres so procedural textures scale evenly across all faces
  const posAttr = geo.getAttribute("position");
  const normAttr = geo.getAttribute("normal");
  const uvAttr = geo.getAttribute("uv");
  if (posAttr && normAttr && uvAttr) {
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const ax = Math.abs(normAttr.getX(i));
      const ay = Math.abs(normAttr.getY(i));
      const az = Math.abs(normAttr.getZ(i));

      if (ay >= ax && ay >= az) {
        uvAttr.setXY(i, x + 0.5, z + 0.5);
      } else if (ax >= ay && ax >= az) {
        uvAttr.setXY(i, z + 0.5, y + 0.5);
      } else {
        uvAttr.setXY(i, x + 0.5, y + 0.5);
      }
    }
    uvAttr.needsUpdate = true;
  }

  roundedBoxGeometryCache.set(key, geo);
  return geo;
}

/**
 * Resolves a procedural texture by kind and UV repeat.
 */
export function getProceduralTexture(
  kind: ProceduralTextureKind,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture | null {
  switch (kind) {
    case "oak":
      return oakWoodTexture(repeatX, repeatY);
    case "plaster":
      return plasterTexture(repeatX, repeatY);
    case "marble":
      return marbleTexture(repeatX, repeatY);
    case "rug":
      return wovenRugTexture(repeatX, repeatY);
    case "fluted":
      return flutedPanelTexture(repeatX, repeatY);
    case "boucle":
      return boucleTexture(repeatX, repeatY);
    case "travertine":
      return travertineTexture(repeatX, repeatY);
    case "brushedMetal":
      return brushedMetalTexture(repeatX, repeatY);
  }
}

/**
 * Resolves a slot's `variantId` (hex tint or named finish) to a valid `#RRGGBB` color.
 */
export function resolveVariantColor(variantId: string | undefined, fallback: string): string {
  if (!variantId) return fallback;
  const trimmed = variantId.trim();
  if (HEX_COLOR_RE.test(trimmed)) return trimmed;

  const normalized = trimmed.toLowerCase();
  for (const [token, hex] of Object.entries(NAMED_FINISH_HEX)) {
    if (normalized.includes(token)) return hex;
  }
  return fallback;
}

/**
 * Maps any slot `itemId` deterministically to one of 3 distinct sculptural geometry variants (0, 1, or 2).
 */
export function resolveGeometryStyle(
  itemId: string | null | undefined,
  styleKeywords: readonly [readonly string[], readonly string[], readonly string[]],
): 0 | 1 | 2 {
  if (!itemId) return 0;
  const lower = itemId.toLowerCase();

  for (let idx = 0; idx < 3; idx++) {
    const keywords = styleKeywords[idx];
    if (keywords && keywords.some((kw) => lower.includes(kw))) {
      return idx as 0 | 1 | 2;
    }
  }

  // Match trailing numeric suffixes such as -01 / -02 / -03 or _1 / _2 / _3
  const numMatch = lower.match(/(\d+)$/);
  if (numMatch && numMatch[1]) {
    const n = Number.parseInt(numMatch[1], 10);
    if (!Number.isNaN(n) && n > 0) {
      return ((n - 1) % 3) as 0 | 1 | 2;
    }
  }

  // Stable string hash fallback
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
  }
  return (hash % 3) as 0 | 1 | 2;
}

export type ResolvedSurfaceMaterial = {
  color: string;
  roughness: number;
  metalness: number;
  textureKind: ProceduralTextureKind;
};

/**
 * Resolves architectural surface appearance from `state.surfaces[surfaceId]`.
 */
export function resolveSurfaceMaterial(
  surface: { materialId: string; tint?: string; uvScaleM?: number } | undefined,
  fallback: ResolvedSurfaceMaterial,
): ResolvedSurfaceMaterial {
  if (!surface) return fallback;

  const matId = surface.materialId.toLowerCase();
  let textureKind = fallback.textureKind;
  let roughness = fallback.roughness;
  let metalness = fallback.metalness;
  let baseColor = fallback.color;

  if (matId.includes("travertine") || matId.includes("limestone")) {
    textureKind = "travertine";
    roughness = 0.42;
    metalness = 0.02;
    baseColor = "#E4D8C5";
  } else if (
    matId.includes("marble") ||
    matId.includes("stone") ||
    matId.includes("terrazzo") ||
    matId.includes("porcelain") ||
    matId.includes("tile")
  ) {
    textureKind = "marble";
    roughness = matId.includes("porcelain") || matId.includes("tile") ? 0.22 : 0.28;
    metalness = 0.04;
    baseColor = matId.includes("dark") || matId.includes("nero") ? "#3E3B39" : "#E8E0D4";
  } else if (matId.includes("flut") || matId.includes("slat") || matId.includes("rib")) {
    textureKind = "fluted";
    roughness = 0.58;
    metalness = 0.02;
    baseColor = matId.includes("walnut") || matId.includes("dark") ? "#6B4E37" : "#D6C3A9";
  } else if (
    matId.includes("wood") ||
    matId.includes("oak") ||
    matId.includes("walnut") ||
    matId.includes("parquet") ||
    matId.includes("timber") ||
    matId.includes("ash")
  ) {
    textureKind = "oak";
    roughness = 0.52;
    metalness = 0.02;
    baseColor = matId.includes("walnut") || matId.includes("dark") ? "#7A583E" : "#C9A87E";
  } else if (
    matId.includes("plaster") ||
    matId.includes("lime") ||
    matId.includes("venetian") ||
    matId.includes("paint") ||
    matId.includes("matte")
  ) {
    textureKind = "plaster";
    roughness = matId.includes("venetian") ? 0.64 : 0.84;
    metalness = 0.0;
  } else if (matId.includes("boucle")) {
    textureKind = "boucle";
    roughness = 0.92;
    metalness = 0.0;
  } else if (matId.includes("fabric") || matId.includes("linen") || matId.includes("rug")) {
    textureKind = "rug";
    roughness = 0.92;
    metalness = 0.0;
  }

  const color = surface.tint && HEX_COLOR_RE.test(surface.tint) ? surface.tint : baseColor;
  return { color, roughness, metalness, textureKind };
}

/**
 * Returns selection/hover state for a given slot or surface.
 */
export function getHighlightState(
  selectedTarget: RoomTarget | null,
  hoveredTarget: RoomTarget | null,
  kind: "slot" | "surface",
  id: string,
): { isSelected: boolean; isHovered: boolean; isHighlighted: boolean } {
  const isSelected = selectedTarget?.kind === kind && selectedTarget.id === id;
  const isHovered = hoveredTarget?.kind === kind && hoveredTarget.id === id;
  return { isSelected, isHovered, isHighlighted: isSelected || isHovered };
}

export type LightingMood = {
  windowColor: string;
  windowEmissive: number;
  lampEmissive: number;
  coveEmissive: number;
  ceilingEmissive: number;
  daylightFactor: number;
  ceilingFactor: number;
  lampsFactor: number;
};

/**
 * Computes lighting emissive multipliers from the active lighting preset
 * and optional per-group overrides (`daylight`, `ceiling`, `lamps`).
 * Backward-compatible with 1-argument calls.
 */
export function getLightingMood(
  preset: DesignState["lighting"]["preset"],
  groups?: DesignState["lighting"]["groups"],
): LightingMood {
  const baseByPreset: Record<
    DesignState["lighting"]["preset"],
    {
      windowColor: string;
      daylight: number;
      ceiling: number;
      lamps: number;
      windowScale: number;
      lampScale: number;
      coveScale: number;
    }
  > = {
    daylight: {
      windowColor: "#FFFDF8",
      daylight: 1.0,
      ceiling: 0.18,
      lamps: 0.16,
      windowScale: 1.1,
      lampScale: 1.55,
      coveScale: 0.85,
    },
    golden: {
      windowColor: "#FFD8A8",
      daylight: 0.86,
      ceiling: 0.52,
      lamps: 0.45,
      windowScale: 1.1,
      lampScale: 1.55,
      coveScale: 0.86,
    },
    evening: {
      windowColor: "#6B82A8",
      daylight: 0.32,
      ceiling: 1.0,
      lamps: 0.87,
      windowScale: 1.1,
      lampScale: 1.55,
      coveScale: 0.85,
    },
    night: {
      windowColor: "#29354B",
      daylight: 0.16,
      ceiling: 0.76,
      lamps: 0.97,
      windowScale: 1.1,
      lampScale: 1.55,
      coveScale: 0.85,
    },
  };

  const base = baseByPreset[preset];

  const resolveGroup = (
    groupKey: "daylight" | "ceiling" | "lamps",
    fallbackLevel: number,
  ): number => {
    const entry = groups?.[groupKey];
    if (!entry) return fallbackLevel;
    return entry.on ? Math.min(1, Math.max(0, entry.level)) : 0;
  };

  const daylightFactor = resolveGroup("daylight", base.daylight);
  const ceilingFactor = resolveGroup("ceiling", base.ceiling);
  const lampsFactor = resolveGroup("lamps", base.lamps);

  const windowEmissive = Math.max(0.08, Number((daylightFactor * base.windowScale).toFixed(3)));
  const lampEmissive = Number((lampsFactor * base.lampScale).toFixed(3));
  const coveEmissive = Number((ceilingFactor * base.coveScale).toFixed(3));
  const ceilingEmissive = Number((ceilingFactor * 1.25).toFixed(3));

  return {
    windowColor: base.windowColor,
    windowEmissive,
    lampEmissive,
    coveEmissive,
    ceilingEmissive,
    daylightFactor,
    ceilingFactor,
    lampsFactor,
  };
}

type LoadedCustomArt = {
  url: string;
  texture: THREE.Texture;
};

/**
 * React hook that asynchronously decodes a user-uploaded image data URL into a
 * colour-managed `THREE.Texture` (`SRGBColorSpace`), requests an on-demand R3F frame
 * via `invalidate()` once loaded or cleared, and cleanly disposes previous GPU textures.
 */
export function useCustomArtTexture(dataUrl: string | null): THREE.Texture | null {
  const invalidate = useThree((s) => s.invalidate);
  const [loaded, setLoaded] = useState<LoadedCustomArt | null>(null);

  useEffect(() => {
    if (!dataUrl || typeof window === "undefined") {
      invalidate();
      return;
    }

    let cancelled = false;
    let createdTexture: THREE.Texture | null = null;
    const img = new window.Image();

    img.onload = () => {
      if (cancelled) return;
      const texture = new THREE.Texture(img);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      createdTexture = texture;
      setLoaded({ url: dataUrl, texture });
      invalidate();
    };

    img.onerror = () => {
      if (cancelled) return;
      setLoaded(null);
      invalidate();
    };

    img.src = dataUrl;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
      if (createdTexture) {
        createdTexture.dispose();
      }
    };
  }, [dataUrl, invalidate]);

  return dataUrl && loaded?.url === dataUrl ? loaded.texture : null;
}
