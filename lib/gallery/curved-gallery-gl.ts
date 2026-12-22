import type {
  GalleryArtworkItem,
  GalleryTelemetry,
  GalleryWalkState,
  ProjectedStopMetrics,
  ScreenPoint,
  ScreenRect,
} from "@/lib/gallery/gallery-types";
import {
  GALLERY_MOTION,
  easeFocusedCardGlide,
  easeSoftStartGentleSettle,
} from "@/lib/motion/gallery-motion";

const EYE_HEIGHT = 1.55;
const WALL_HEIGHT = 4.5;
const CORRIDOR_WIDTH = 4.5;
const CAM_OFFSET = 2.5; // 2.5m from outer wall, 2.0m from inner left wall
const DEFAULT_YAW_DEG = 175.5; // gently angles view so inner left wall sits cleanly at ~30-35% width
const VFOV_DEG = 72;
const PAINTING_AREA_M2 = 2.3;
const ARC_SPACING = 2.6;

export const SCROLL_FORWARD_SIGN = -1; // walking forward decreases arc length

type Vec3 = [number, number, number];

type WallSample = {
  s: number;
  wx: number;
  wz: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
};

type StopGeometry = {
  item: GalleryArtworkItem;
  s: number;
  isInner: boolean;
  pos: Vec3;
  tangent: Vec3;
  normal: Vec3;
  width: number;
  height: number;
  plaqueWidth: number;
  plaqueHeight: number;
  plaquePos: Vec3;
  hoverAmount: number;
  artTex: WebGLTexture;
  plaqueTex: WebGLTexture;
};

type PlantPlacement = {
  pos: Vec3;
  tangent: Vec3;
  normal: Vec3;
  width: number;
  height: number;
  variant: "olive" | "fiddle";
};

type ReturnPose = {
  walk: number;
  yaw: number;
  pitch: number;
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function createMat4Identity(): Float32Array {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

function setPerspective(out: Float32Array, fovyRad: number, aspect: number, near: number, far: number): void {
  const f = 1.0 / Math.tan(fovyRad / 2);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
}

function setLookAt(out: Float32Array, eye: Vec3, center: Vec3, up: Vec3): void {
  let fx = center[0] - eye[0];
  let fy = center[1] - eye[1];
  let fz = center[2] - eye[2];
  const fl = Math.hypot(fx, fy, fz) || 1;
  fx /= fl;
  fy /= fl;
  fz /= fl;

  let sx = fy * up[2] - fz * up[1];
  let sy = fz * up[0] - fx * up[2];
  let sz = fx * up[1] - fy * up[0];
  const sl = Math.hypot(sx, sy, sz) || 1;
  sx /= sl;
  sy /= sl;
  sz /= sl;

  const ux = sy * fz - sz * fy;
  const uy = sz * fx - sx * fz;
  const uz = sx * fy - sy * fx;

  out[0] = sx;
  out[1] = ux;
  out[2] = -fx;
  out[3] = 0;
  out[4] = sy;
  out[5] = uy;
  out[6] = -fy;
  out[7] = 0;
  out[8] = sz;
  out[9] = uz;
  out[10] = -fz;
  out[11] = 0;
  out[12] = -(sx * eye[0] + sy * eye[1] + sz * eye[2]);
  out[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]);
  out[14] = fx * eye[0] + fy * eye[1] + fz * eye[2];
  out[15] = 1;
}

function mulMat4(a: Float32Array, b: Float32Array, out: Float32Array): void {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4]!;
    const b1 = b[col * 4 + 1]!;
    const b2 = b[col * 4 + 2]!;
    const b3 = b[col * 4 + 3]!;
    out[col * 4] = a[0]! * b0 + a[4]! * b1 + a[8]! * b2 + a[12]! * b3;
    out[col * 4 + 1] = a[1]! * b0 + a[5]! * b1 + a[9]! * b2 + a[13]! * b3;
    out[col * 4 + 2] = a[2]! * b0 + a[6]! * b1 + a[10]! * b2 + a[14]! * b3;
    out[col * 4 + 3] = a[3]! * b0 + a[7]! * b1 + a[11]! * b2 + a[15]! * b3;
  }
}

function rotateAroundAxis(v: Vec3, k: Vec3, rad: number): Vec3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const dot = v[0] * k[0] + v[1] * k[1] + v[2] * k[2];
  const cx = k[1] * v[2] - k[2] * v[1];
  const cy = k[2] * v[0] - k[0] * v[2];
  const cz = k[0] * v[1] - k[1] * v[0];
  return [
    v[0] * c + cx * s + k[0] * dot * (1 - c),
    v[1] * c + cy * s + k[1] * dot * (1 - c),
    v[2] * c + cz * s + k[2] * dot * (1 - c),
  ];
}

function evaluateLoopCurve(angle: number, radius: number): [number, number] {
  // True constant-curvature circular rotunda (zero tight corners or edges anywhere along the walk)
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

function buildArcSamples(radius: number, count = 360): { samples: WallSample[]; totalLen: number } {
  const raw: { a: number; wx: number; wz: number; s: number }[] = [];
  let len = 0;
  let [px, pz] = evaluateLoopCurve(0, radius);
  raw.push({ a: 0, wx: px, wz: pz, s: 0 });
  for (let i = 1; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const [wx, wz] = evaluateLoopCurve(a, radius);
    len += Math.hypot(wx - px, wz - pz);
    raw.push({ a, wx, wz, s: len });
    px = wx;
    pz = wz;
  }

  const samples: WallSample[] = raw.map((pt) => {
    const eps = 0.002;
    const [x1, z1] = evaluateLoopCurve(pt.a - eps, radius);
    const [x2, z2] = evaluateLoopCurve(pt.a + eps, radius);
    const dx = x2 - x1;
    const dz = z2 - z1;
    const tl = Math.hypot(dx, dz) || 1;
    const tx = dx / tl;
    const tz = dz / tl;
    const candX = tz;
    const candZ = -tx;
    const towardOrigin = -pt.wx * candX + -pt.wz * candZ > 0;
    const nx = towardOrigin ? candX : -candX;
    const nz = towardOrigin ? candZ : -candZ;
    return { s: pt.s, wx: pt.wx, wz: pt.wz, tx, tz, nx, nz };
  });

  return { samples, totalLen: len };
}

function sampleWallAtArc(samples: WallSample[], totalLen: number, rawS: number): WallSample {
  const s = ((rawS % totalLen) + totalLen) % totalLen;
  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid]!.s <= s) lo = mid;
    else hi = mid;
  }
  const a = samples[lo]!;
  const b = samples[hi]!;
  const span = Math.max(1e-5, b.s - a.s);
  const t = (s - a.s) / span;
  const tx = a.tx + (b.tx - a.tx) * t;
  const tz = a.tz + (b.tz - a.tz) * t;
  const tl = Math.hypot(tx, tz) || 1;
  const nx = a.nx + (b.nx - a.nx) * t;
  const nz = a.nz + (b.nz - a.nz) * t;
  const nl = Math.hypot(nx, nz) || 1;
  return {
    s,
    wx: a.wx + (b.wx - a.wx) * t,
    wz: a.wz + (b.wz - a.wz) * t,
    tx: tx / tl,
    tz: tz / tl,
    nx: nx / nl,
    nz: nz / nl,
  };
}

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Failed to allocate WebGL shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? "shader error";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const prog = gl.createProgram();
  if (!prog) throw new Error("Failed to create WebGL program");
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) ?? "link error");
  }
  return prog;
}

function createTextureFromCanvas(
  gl: WebGL2RenderingContext,
  canvas: HTMLCanvasElement,
  repeatS = false,
  repeatT = false,
): WebGLTexture {
  const tex = gl.createTexture();
  if (!tex) throw new Error("Failed to create texture");
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeatS ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeatT ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  return tex;
}

function buildWallTexture(gl: WebGL2RenderingContext, nightMode: boolean): WebGLTexture {
  // Smooth matte gallery wall — zero plants, zero busy stripes, pure focus on the artworks
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);

  if (nightMode) {
    // Auréve dark mode: deep plum-burgundy / wine gallery wall
    grad.addColorStop(0, "#2A0919");
    grad.addColorStop(0.5, "#3A1024");
    grad.addColorStop(1, "#250816");
  } else {
    // Default light mode: pristine smooth matte white-stone museum wall (matches light inspo)
    grad.addColorStop(0, "#F6F5F2");
    grad.addColorStop(0.55, "#F2F1ED");
    grad.addColorStop(1, "#EAE8E3");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  return createTextureFromCanvas(gl, c, true, false);
}

function buildFloorTexture(gl: WebGL2RenderingContext, nightMode: boolean): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  // Smooth matte concrete-grey floor in light mode (#CCCBC7); deep plum-charcoal in dark mode (#1B0712)
  ctx.fillStyle = nightMode ? "#1B0712" : "#CCCBC7";
  ctx.fillRect(0, 0, 128, 128);
  return createTextureFromCanvas(gl, c, true, true);
}

function buildArchGlowTexture(gl: WebGL2RenderingContext, nightMode: boolean): WebGLTexture {
  // Crisp soft-feathered museum arch spotlight behind every artwork
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 384);

  const marginX = 52;
  const archW = 256 - marginX * 2;
  const archR = archW / 2;
  const archTopY = 58;
  const archBotY = 324;

  ctx.save();
  ctx.filter = "blur(20px)";
  const g = ctx.createLinearGradient(0, archTopY, 0, archBotY);
  if (nightMode) {
    // Soft rose-pink gallery wash on dark plum-burgundy wall
    const peak = 0.36;
    g.addColorStop(0, `rgba(246, 214, 224, ${peak})`);
    g.addColorStop(0.58, `rgba(246, 214, 224, ${peak * 0.85})`);
    g.addColorStop(1, `rgba(246, 214, 224, ${peak * 0.28})`);
  } else {
    // Pure white gallery spotlight niche on #F2F1ED light wall
    g.addColorStop(0, "rgba(255, 255, 255, 0.62)");
    g.addColorStop(0.55, "rgba(255, 255, 255, 0.44)");
    g.addColorStop(1, "rgba(255, 255, 255, 0.08)");
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(marginX, archBotY);
  ctx.lineTo(marginX, archTopY + archR);
  ctx.arc(128, archTopY + archR, archR, Math.PI, 0, false);
  ctx.lineTo(256 - marginX, archBotY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Elliptical feather mask scaled to (256 x 384) hitting exact alpha=0 well inside borders
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  ctx.translate(128, 192);
  ctx.scale(1, 1.5);
  const mask = ctx.createRadialGradient(0, 0, 32, 0, 0, 114);
  mask.addColorStop(0, "rgba(255,255,255,1)");
  mask.addColorStop(0.62, "rgba(255,255,255,0.75)");
  mask.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(-128, -128, 256, 256);
  ctx.restore();

  return createTextureFromCanvas(gl, c);
}

function buildShadowTexture(gl: WebGL2RenderingContext, nightMode: boolean): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext("2d")!;
  const rg = ctx.createRadialGradient(64, 84, 12, 64, 84, 54);
  if (nightMode) {
    rg.addColorStop(0, "rgba(18, 3, 10, 0.3)");
    rg.addColorStop(0.65, "rgba(18, 3, 10, 0.12)");
    rg.addColorStop(1, "rgba(18, 3, 10, 0)");
  } else {
    rg.addColorStop(0, "rgba(28, 24, 22, 0.22)");
    rg.addColorStop(0.65, "rgba(28, 24, 22, 0.08)");
    rg.addColorStop(1, "rgba(28, 24, 22, 0)");
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 160);
  return createTextureFromCanvas(gl, c);
}

function buildFloorPoolTexture(gl: WebGL2RenderingContext, nightMode: boolean): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const rg = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  if (nightMode) {
    rg.addColorStop(0, "rgba(255, 232, 240, 0.14)");
    rg.addColorStop(0.55, "rgba(255, 220, 232, 0.06)");
    rg.addColorStop(1, "rgba(255, 220, 232, 0)");
  } else {
    rg.addColorStop(0, "rgba(255, 255, 255, 0.2)");
    rg.addColorStop(0.55, "rgba(255, 255, 255, 0.08)");
    rg.addColorStop(1, "rgba(255, 255, 255, 0)");
  }
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 128);
  return createTextureFromCanvas(gl, c);
}

function buildSconceTexture(gl: WebGL2RenderingContext): WebGLTexture {
  // Sleek warm brushed-brass museum picture light / wall sconce fixture
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 96);

  // Soft downward warm illumination halo from the sconce bar
  const halo = ctx.createRadialGradient(128, 52, 8, 128, 56, 92);
  halo.addColorStop(0, "rgba(255, 246, 224, 0.45)");
  halo.addColorStop(0.55, "rgba(245, 224, 182, 0.14)");
  halo.addColorStop(1, "rgba(245, 224, 182, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 28, 256, 68);

  // Wall backplate mounts (two refined circular brass escutcheons + slender arms)
  for (const mx of [78, 178]) {
    ctx.fillStyle = "#9B7838";
    ctx.beginPath();
    ctx.arc(mx, 22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D8B972";
    ctx.beginPath();
    ctx.arc(mx, 21, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Slender arm connecting wall mount to lamp bar
    ctx.fillStyle = "#B69148";
    ctx.fillRect(mx - 2, 22, 4, 22);
  }

  // Main horizontal brushed-brass cylindrical picture-light bar
  const barGrad = ctx.createLinearGradient(0, 38, 0, 52);
  barGrad.addColorStop(0, "#E7CF8E");
  barGrad.addColorStop(0.35, "#C7A052");
  barGrad.addColorStop(0.75, "#8E6C2E");
  barGrad.addColorStop(1, "#664C1E");
  ctx.fillStyle = barGrad;
  ctx.beginPath();
  ctx.roundRect(24, 38, 208, 14, 7);
  ctx.fill();

  // Warm LED diffuser filament strip along the underside
  ctx.fillStyle = "#FFF9EB";
  ctx.fillRect(36, 49, 184, 3);

  return createTextureFromCanvas(gl, c);
}

function buildPlantShadowTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const rg = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
  rg.addColorStop(0, "rgba(42, 32, 24, 0.3)");
  rg.addColorStop(0.55, "rgba(42, 32, 24, 0.12)");
  rg.addColorStop(1, "rgba(42, 32, 24, 0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 128, 128);
  return createTextureFromCanvas(gl, c);
}

function buildPlantTexture(
  gl: WebGL2RenderingContext,
  variant: "olive" | "fiddle",
): WebGLTexture {
  // Architectural potted botanical (Mediterranean olive or fiddle-leaf fig) in honed stone/terracotta planter
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 384);

  const potTopY = 266;
  const potBotY = 376;

  // Woody trunk & architectural branches
  ctx.lineCap = "round";
  ctx.strokeStyle = variant === "olive" ? "#6D5B4B" : "#5A4638";
  ctx.lineWidth = variant === "olive" ? 7 : 8;
  ctx.beginPath();
  ctx.moveTo(128, potTopY + 8);
  ctx.quadraticCurveTo(122, 210, 128, 146);
  ctx.stroke();

  const branches: [number, number, number, number, number][] =
    variant === "olive"
      ? [
          [126, 214, 84, 152, 4.5],
          [128, 198, 174, 138, 4.5],
          [125, 168, 72, 104, 3.5],
          [129, 158, 180, 96, 3.5],
          [128, 148, 124, 68, 3.5],
          [104, 178, 66, 134, 2.5],
          [152, 166, 190, 128, 2.5],
        ]
      : [
          [126, 224, 86, 168, 5],
          [129, 212, 170, 154, 5],
          [127, 176, 78, 110, 4],
          [129, 166, 176, 102, 4],
          [128, 146, 126, 62, 4],
        ];

  for (const [x1, y1, x2, y2, lw] of branches) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 8, x2, y2);
    ctx.stroke();
  }

  // Foliage clusters
  if (variant === "olive") {
    // Silvery-sage & warm olive lanceolate leaves
    const clusters: [number, number, number][] = [
      [124, 64, 34],
      [82, 100, 32],
      [174, 94, 32],
      [68, 138, 28],
      [186, 132, 28],
      [112, 118, 34],
      [148, 116, 34],
      [96, 156, 26],
      [162, 152, 26],
      [128, 86, 30],
    ];
    const palette = ["#5A6B52", "#6F8064", "#84947A", "#485842", "#96A48B"];
    for (let ci = 0; ci < clusters.length; ci++) {
      const [cx, cy, rad] = clusters[ci]!;
      for (let li = 0; li < 16; li++) {
        const angle = (li / 16) * Math.PI * 2 + ci * 0.7;
        const dist = ((li * 13 + ci * 7) % 100) / 100 * rad;
        const lx = cx + Math.cos(angle) * dist;
        const ly = cy + Math.sin(angle) * dist * 0.75;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(angle + 0.4);
        ctx.fillStyle = palette[(ci + li) % palette.length]!;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else {
    // Broad sculpted fiddle-leaf fig foliage
    const leaves: [number, number, number, number, string][] = [
      [126, 56, 24, -0.1, "#4E6846"],
      [96, 78, 26, -0.65, "#3E5638"],
      [158, 76, 25, 0.6, "#5B7551"],
      [74, 112, 27, -0.9, "#46603F"],
      [180, 108, 26, 0.85, "#4E6846"],
      [112, 106, 28, -0.25, "#607C56"],
      [146, 108, 27, 0.3, "#3D5537"],
      [78, 154, 25, -1.0, "#536E4A"],
      [176, 150, 25, 0.95, "#425B3C"],
      [116, 152, 26, -0.35, "#496342"],
      [148, 154, 26, 0.4, "#5E7954"],
      [92, 186, 22, -0.8, "#3B5235"],
      [164, 182, 22, 0.75, "#4E6846"],
    ];
    for (const [lx, ly, r, rot, color] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.68, r, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle central leaf rib
      ctx.strokeStyle = "rgba(218, 232, 198, 0.32)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.75);
      ctx.lineTo(0, -r * 0.72);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Architectural cylindrical / tapered planter (travertine stone for olive, warm terracotta for fiddle)
  const potGrad = ctx.createLinearGradient(78, potTopY, 178, potTopY);
  if (variant === "olive") {
    potGrad.addColorStop(0, "#C7BCB0");
    potGrad.addColorStop(0.32, "#E8E1D6");
    potGrad.addColorStop(0.68, "#D8CFC2");
    potGrad.addColorStop(1, "#B5A89A");
  } else {
    potGrad.addColorStop(0, "#9E6A52");
    potGrad.addColorStop(0.32, "#C98F73");
    potGrad.addColorStop(0.68, "#B47A5E");
    potGrad.addColorStop(1, "#875641");
  }
  ctx.fillStyle = potGrad;
  ctx.beginPath();
  ctx.moveTo(80, potTopY);
  ctx.lineTo(176, potTopY);
  ctx.lineTo(166, potBotY);
  ctx.lineTo(90, potBotY);
  ctx.closePath();
  ctx.fill();

  // Planter rim lip & soil top ellipse
  ctx.fillStyle = variant === "olive" ? "#EFEAE1" : "#D49B7E";
  ctx.beginPath();
  ctx.roundRect(76, potTopY - 6, 104, 12, 4);
  ctx.fill();

  ctx.fillStyle = "#3E3129";
  ctx.beginPath();
  ctx.ellipse(128, potTopY - 5, 44, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  return createTextureFromCanvas(gl, c);
}

const DEFAULT_SERIES_IMAGE: Readonly<Record<string, string>> = {
  sports: "/images/gallery/sports-red.jpg",
  anime: "/images/gallery/anime-shibuya.jpg",
  "oak-heritage": "/images/gallery/oak-heritage.jpg",
  "lifestyle-music": "/images/gallery/music-vinyl.jpg",
  "lifestyle-film": "/images/gallery/film-cinema.jpg",
  "lifestyle-travel": "/images/gallery/travel-collector.jpg",
  "lifestyle-art": "/images/gallery/art-gallery.jpg",
  japandi: "/images/gallery/japandi-washi.jpg",
  "contemporary-luxury": "/images/gallery/luxury-velvet.jpg",
  bespoke: "/images/gallery/bespoke-atelier.jpg",
};

function resolveArtworkPhotoSrc(item: GalleryArtworkItem): string {
  if (item.imageSrc) return item.imageSrc;
  return DEFAULT_SERIES_IMAGE[item.seriesId] ?? "/images/gallery/bespoke-atelier.jpg";
}

function buildSeriesCardTexture(
  gl: WebGL2RenderingContext,
  item: GalleryArtworkItem,
): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 440;
  const ctx = c.getContext("2d")!;

  // T3: Paper #ece9e4 with slight grain, large left-aligned uppercase display title (76% width, <=3 lines), hairline rule + "{n} PIECES"
  ctx.fillStyle = "#ECE9E4";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 600; i++) {
    const gx = (i * 73) % c.width;
    const gy = (i * 131) % c.height;
    ctx.fillStyle = i % 2 === 0 ? "rgba(42, 0, 10, 0.025)" : "rgba(255, 255, 255, 0.04)";
    ctx.fillRect(gx, gy, 2, 2);
  }

  const padX = Math.round(c.width * 0.12);
  const maxW = Math.round(c.width * 0.76);
  const words = item.seriesName.toUpperCase().split(/\s+/);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (!last || `${last} ${w}`.length > 13) lines.push(w);
    else lines[lines.length - 1] = `${last} ${w}`;
  }
  const clampedLines = lines.slice(0, 3);

  // Subtle series accent bar
  ctx.fillStyle = item.accentHex;
  ctx.fillRect(padX, 92, 34, 4);

  // Fit display title cleanly to ~76% of card width
  let fontSize = 44;
  ctx.textAlign = "left";
  while (fontSize > 22) {
    ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    const widest = Math.max(...clampedLines.map((l) => ctx.measureText(l).width));
    if (widest <= maxW) break;
    fontSize -= 2;
  }

  ctx.fillStyle = "#2A000A";
  let y = 148;
  for (const lineText of clampedLines) {
    ctx.fillText(lineText, padX, y, maxW);
    y += fontSize * 1.06;
  }

  // Hairline rule + piece count
  const ruleY = y + 18;
  ctx.strokeStyle = "rgba(42, 0, 10, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, ruleY);
  ctx.lineTo(padX + maxW, ruleY);
  ctx.stroke();

  ctx.fillStyle = "rgba(42, 0, 10, 0.72)";
  ctx.font = "500 16px monospace";
  const pieceCount = item.pieceCount ?? 3;
  ctx.fillText(`${pieceCount} PIECES`, padX, ruleY + 34, maxW);
  return createTextureFromCanvas(gl, c);
}

function buildWarmMattePlaceholderTexture(
  gl: WebGL2RenderingContext,
  item: GalleryArtworkItem,
): WebGLTexture {
  const aspect = Math.max(0.4, item.aspect);
  const w = 128;
  const h = clamp(Math.round(w / aspect), 80, 192);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const baseTone = item.washHex || "#EFECE6";
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, baseTone);
  grad.addColorStop(0.55, "#ECE7DE");
  grad.addColorStop(1, "#E2DBD0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural linen grain
  for (let i = 0; i < 180; i++) {
    const gx = (i * 47) % w;
    const gy = (i * 83) % h;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255, 255, 255, 0.045)" : "rgba(42, 24, 28, 0.03)";
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Soft tonal vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    Math.min(w, h) * 0.25,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.75,
  );
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(32, 20, 22, 0.14)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(42, 24, 28, 0.16)";
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

  return createTextureFromCanvas(gl, c);
}

function buildArtworkTexture(
  gl: WebGL2RenderingContext,
  item: GalleryArtworkItem,
  opts: {
    isDisposed: () => boolean;
    onPhotoReady: () => void;
    registerImage: (img: HTMLImageElement) => void;
  },
): WebGLTexture {
  if (item.kind === "series-card") {
    return buildSeriesCardTexture(gl, item);
  }

  // Instant warm architectural linen placeholder so frame 0 never flashes black or geometric boxes
  const tex = buildWarmMattePlaceholderTexture(gl, item);
  const photoSrc = resolveArtworkPhotoSrc(item);
  if (typeof Image === "undefined" || !photoSrc) {
    return tex;
  }

  const img = new Image();
  img.decoding = "async";
  opts.registerImage(img);

  img.onload = () => {
    if (opts.isDisposed() || gl.isContextLost()) return;
    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    if (srcW <= 0 || srcH <= 0) return;

    const aspect = Math.max(0.4, item.aspect);
    let outW = 768;
    let outH = Math.round(outW / aspect);
    if (outH > 1024) {
      outH = 1024;
      outW = Math.max(256, Math.round(outH * aspect));
    }

    const offscreen = document.createElement("canvas");
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;

    // True object-cover center crop + optional imageCrop zoom/offset with zero stretching
    const srcAspect = srcW / srcH;
    const dstAspect = outW / outH;
    let baseCropW = srcW;
    let baseCropH = srcH;
    if (srcAspect > dstAspect) {
      baseCropW = srcH * dstAspect;
    } else {
      baseCropH = srcW / dstAspect;
    }

    const zoom = clamp(item.imageCrop?.zoom ?? 1, 1, 2.5);
    const cropW = baseCropW / zoom;
    const cropH = baseCropH / zoom;

    const maxShiftX = Math.max(0, (srcW - cropW) / 2);
    const maxShiftY = Math.max(0, (srcH - cropH) / 2);
    const offsetX = clamp(item.imageCrop?.offsetX ?? 0, -1, 1);
    const offsetY = clamp(item.imageCrop?.offsetY ?? 0, -1, 1);

    const sx = clamp((srcW - cropW) / 2 + offsetX * maxShiftX, 0, Math.max(0, srcW - cropW));
    const sy = clamp((srcH - cropH) / 2 + offsetY * maxShiftY, 0, Math.max(0, srcH - cropH));

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, outW, outH);

    // Delicate 1px inner museum frame hairline
    ctx.strokeStyle = "rgba(28, 18, 20, 0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, outW - 2, outH - 2);

    if (opts.isDisposed() || gl.isContextLost()) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, offscreen);
    gl.generateMipmap(gl.TEXTURE_2D);

    opts.onPhotoReady();
  };

  img.src = photoSrc;
  return tex;
}

function buildPlaqueTexture(gl: WebGL2RenderingContext, item: GalleryArtworkItem): WebGLTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext("2d")!;

  ctx.fillStyle = "#F4F3EF";
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = "rgba(42,0,10,0.1)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 158);

  ctx.fillStyle = "#1D040B";
  ctx.font = "22px Georgia, serif";
  ctx.fillText(item.artist, 18, 46, 220);

  ctx.fillStyle = "#4A0E1E";
  ctx.font = "italic 20px Georgia, serif";
  const titleText = item.title.length > 20 ? `${item.title.slice(0, 18)}…` : item.title;
  ctx.fillText(titleText, 18, 82, 220);

  ctx.fillStyle = "#6F5A60";
  ctx.font = "13px monospace";
  const seriesText = item.seriesName.toUpperCase();
  const clipped = seriesText.length > 22 ? `${seriesText.slice(0, 20)}…` : seriesText;
  ctx.fillText(clipped, 18, 128, 220);

  return createTextureFromCanvas(gl, c);
}

function makeCurvedQuadVertices(
  center: Vec3,
  width: number,
  height: number,
  radialOffset: number,
  segs = 6,
): Float32Array {
  const baseR = Math.hypot(center[0], center[2]) || 1;
  const r = baseR + radialOffset;
  const centerAngle = Math.atan2(center[2], center[0]);
  const dAngle = width / baseR;
  const hh = height / 2;
  const out = new Float32Array(segs * 6 * 5);
  let k = 0;
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs;
    const u1 = (i + 1) / segs;
    // Inner wall faces outward so tangent runs in -angle direction
    const a0 = centerAngle + (0.5 - u0) * dAngle;
    const a1 = centerAngle + (0.5 - u1) * dAngle;
    const x0 = r * Math.cos(a0);
    const z0 = r * Math.sin(a0);
    const x1 = r * Math.cos(a1);
    const z1 = r * Math.sin(a1);
    const y0 = center[1] - hh;
    const y1 = center[1] + hh;
    out[k++] = x0; out[k++] = y0; out[k++] = z0; out[k++] = u0; out[k++] = 0;
    out[k++] = x1; out[k++] = y0; out[k++] = z1; out[k++] = u1; out[k++] = 0;
    out[k++] = x1; out[k++] = y1; out[k++] = z1; out[k++] = u1; out[k++] = 1;
    out[k++] = x0; out[k++] = y0; out[k++] = z0; out[k++] = u0; out[k++] = 0;
    out[k++] = x1; out[k++] = y1; out[k++] = z1; out[k++] = u1; out[k++] = 1;
    out[k++] = x0; out[k++] = y1; out[k++] = z0; out[k++] = u0; out[k++] = 1;
  }
  return out;
}

function makeQuadVertices(
  center: Vec3,
  tangent: Vec3,
  normal: Vec3,
  width: number,
  height: number,
): Float32Array {
  const hw = width / 2;
  const hh = height / 2;
  const bl: Vec3 = [center[0] - tangent[0] * hw, center[1] - hh, center[2] - tangent[2] * hw];
  const br: Vec3 = [center[0] + tangent[0] * hw, center[1] - hh, center[2] + tangent[2] * hw];
  const tr: Vec3 = [center[0] + tangent[0] * hw, center[1] + hh, center[2] + tangent[2] * hw];
  const tl: Vec3 = [center[0] - tangent[0] * hw, center[1] + hh, center[2] - tangent[2] * hw];
  void normal;
  return new Float32Array([
    bl[0], bl[1], bl[2], 0, 0,
    br[0], br[1], br[2], 1, 0,
    tr[0], tr[1], tr[2], 1, 1,
    bl[0], bl[1], bl[2], 0, 0,
    tr[0], tr[1], tr[2], 1, 1,
    tl[0], tl[1], tl[2], 0, 1,
  ]);
}

function makeFloorQuadVertices(center: Vec3, tangent: Vec3, normal: Vec3, w: number, d: number): Float32Array {
  const hw = w / 2;
  const hd = d / 2;
  const p0: Vec3 = [center[0] - tangent[0] * hw - normal[0] * hd, center[1], center[2] - tangent[2] * hw - normal[2] * hd];
  const p1: Vec3 = [center[0] + tangent[0] * hw - normal[0] * hd, center[1], center[2] + tangent[2] * hw - normal[2] * hd];
  const p2: Vec3 = [center[0] + tangent[0] * hw + normal[0] * hd, center[1], center[2] + tangent[2] * hw + normal[2] * hd];
  const p3: Vec3 = [center[0] - tangent[0] * hw + normal[0] * hd, center[1], center[2] - tangent[2] * hw + normal[2] * hd];
  return new Float32Array([
    p0[0], p0[1], p0[2], 0, 0,
    p1[0], p1[1], p1[2], 1, 0,
    p2[0], p2[1], p2[2], 1, 1,
    p0[0], p0[1], p0[2], 0, 0,
    p2[0], p2[1], p2[2], 1, 1,
    p3[0], p3[1], p3[2], 0, 1,
  ]);
}

export class CurvedGalleryController {
  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;
  private items: GalleryArtworkItem[];
  private nightMode: boolean;
  private isReduced: boolean;
  private onTelemetry: (telemetry: GalleryTelemetry) => void;
  private onOpenItem: (item: GalleryArtworkItem) => void;
  private onOpenRoom?: (seriesId: string) => void;
  private onFocusRouteChange: (slug: string | null) => void;

  private bgProg: WebGLProgram;
  private meshProg: WebGLProgram;
  private quadVao: WebGLVertexArrayObject;
  private quadBuf: WebGLBuffer;
  private wallVao: WebGLVertexArrayObject;
  private wallVertCount: number;
  private innerWallVao: WebGLVertexArrayObject;
  private innerWallVertCount: number;
  private innerSamples: WallSample[];
  private innerTotalLen: number;
  private floorVao: WebGLVertexArrayObject;

  private wallTex: WebGLTexture;
  private floorTex: WebGLTexture;
  private glowTex: WebGLTexture;
  private shadowTex: WebGLTexture;
  private poolTex: WebGLTexture;
  private sconceTex: WebGLTexture;
  private plantOliveTex: WebGLTexture;
  private plantFiddleTex: WebGLTexture;
  private plantShadowTex: WebGLTexture;

  private samples: WallSample[];
  private totalLen: number;
  private stops: StopGeometry[] = [];
  private paintingStops: StopGeometry[] = [];
  private outerPaintingStops: StopGeometry[] = [];
  private plants: PlantPlacement[] = [];

  private state: GalleryWalkState = "WALKING";
  private walkTarget = 0;
  private walkCurrent = 0;
  private introActive = false;
  private introElapsed = 0;
  private introDuration = 3.6;
  private introStartS = 0;
  private introEndS = 0;
  private introEyeLiftM = 0;
  private introLateralShiftM = 0;
  private dragVelocity = 0;
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragTotalX = 0;
  private dragTotalY = 0;
  private dragDownTime = 0;
  private dragMoved = false;
  private lastFocusStepTime = 0;
  private lastFocusWheelTailTime = 0;
  private lastFocusWheelAbsDelta = 0;

  private pointerNx = 0;
  private pointerNy = 0;
  private pointerOverride: { nx: number; ny: number } | null = null;
  private frozen = false;
  private yawCurrent = 0;
  private pitchCurrent = 0;
  private rollCurrent = 0;
  private lastPointerMove = 0;
  private isTouch = false;

  private focusTargetIndex: number | null = null;
  private transitionProgress = 0;
  private transitionDuration: number = GALLERY_MOTION.focus.enterDurationSec;
  private transitionMode: "focus" | "unfocus" | "switch" = "focus";
  private returnPose: ReturnPose = { walk: 0, yaw: 0, pitch: 0 };
  private focusFromPos: Vec3 = [0, EYE_HEIGHT, 0];
  private focusFromLook: Vec3 = [0, EYE_HEIGHT, -1];
  private focusFromUp: Vec3 = [0, 1, 0];
  private walkFocusStart = 0;
  private hoveredStop: StopGeometry | null = null;

  private currentVp = new Float32Array(16);
  private projMat = createMat4Identity();
  private viewMat = createMat4Identity();

  private rafId = 0;
  private lastTime = 0;
  private fpsFrames = 0;
  private fpsAccum = 0;
  private currentFps = 60;
  private lastTelemetryEmit = 0;
  private paused = false;
  private disposed = false;
  private pendingImages: HTMLImageElement[] = [];

  constructor(opts: {
    canvas: HTMLCanvasElement;
    items: GalleryArtworkItem[];
    initialFocusSlug?: string | null;
    nightMode: boolean;
    isReduced: boolean;
    onTelemetry: (telemetry: GalleryTelemetry) => void;
    onOpenItem: (item: GalleryArtworkItem) => void;
    onOpenRoom?: (seriesId: string) => void;
    onFocusRouteChange: (slug: string | null) => void;
  }) {
    const gl = opts.canvas.getContext("webgl2", { antialias: true, alpha: false });
    if (!gl) {
      throw new Error("WebGL2 unavailable");
    }
    this.gl = gl;
    this.canvas = opts.canvas;
    this.items = opts.items;
    this.nightMode = opts.nightMode;
    this.isReduced = opts.isReduced;
    this.onTelemetry = opts.onTelemetry;
    this.onOpenItem = opts.onOpenItem;
    this.onOpenRoom = opts.onOpenRoom;
    this.onFocusRouteChange = opts.onFocusRouteChange;

    this.bgProg = createProgram(
      gl,
      `#version 300 es
       out vec2 vUv;
       void main() {
         vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
         vUv = p;
         gl_Position = vec4(p * 2.0 - 1.0, 0.9999, 1.0);
       }`,
      `#version 300 es
       precision mediump float;
       in vec2 vUv;
       uniform vec3 uTopColor;
       uniform vec3 uBottomColor;
       out vec4 fragColor;
       void main() {
         float t = smoothstep(0.0, 1.0, vUv.y);
         fragColor = vec4(mix(uBottomColor, uTopColor, t), 1.0);
       }`,
    );

    this.meshProg = createProgram(
      gl,
      `#version 300 es
       layout(location = 0) in vec3 aPos;
       layout(location = 1) in vec2 aUv;
       uniform mat4 uViewProj;
       out vec2 vUv;
       out float vDepth;
       void main() {
         vUv = aUv;
         vec4 clip = uViewProj * vec4(aPos, 1.0);
         vDepth = clip.w;
         gl_Position = clip;
       }`,
      `#version 300 es
       precision mediump float;
       in vec2 vUv;
       in float vDepth;
       uniform sampler2D uMap;
       uniform float uBrightness;
       uniform float uOpacity;
       uniform vec3 uFogColor;
       uniform float uFogStart;
       uniform float uFogEnd;
       uniform float uFogStrength;
       out vec4 fragColor;
       void main() {
         vec4 tex = texture(uMap, vUv);
         if (tex.a * uOpacity < 0.01) discard;
         vec3 col = tex.rgb * uBrightness;
         float fog = clamp((vDepth - uFogStart) / (uFogEnd - uFogStart), 0.0, 1.0) * uFogStrength;
         col = mix(col, uFogColor, fog);
         fragColor = vec4(col, tex.a * uOpacity);
       }`,
    );

    // T1/T3: Area-normalised sizing (area=2.0m2, h clamped 1.0-1.7m) + dynamic arc-length gaps
    const rawSizes = this.items.map((item) => {
      if (item.kind === "series-card") {
        return { width: 0, height: 0 };
      }
      const height = clamp(Math.sqrt(PAINTING_AREA_M2 / Math.max(0.4, item.aspect)), 1.0, 1.7);
      const width = height * item.aspect;
      return { width, height };
    });
    const paintingHeights = rawSizes
      .filter((_, idx) => this.items[idx]!.kind === "painting")
      .map((sz) => sz.height)
      .sort((a, b) => a - b);
    const medianH = paintingHeights[Math.floor(paintingHeights.length / 2)] ?? 1.4;
    const cardH = 1.15 * medianH;
    const cardW = 0.8 * cardH;

    const sizes = this.items.map((item, idx) =>
      item.kind === "series-card" ? { width: cardW, height: cardH } : rawSizes[idx]!,
    );

    const arcOffsets: number[] = [];
    let cursor = 0;
    for (let i = 0; i < this.items.length; i++) {
      const currW = sizes[i]!.width;
      const nextIdx = (i + 1) % this.items.length;
      const nextItem = this.items[nextIdx]!;
      const nextW = sizes[nextIdx]!.width;
      const gap =
        nextItem.kind === "series-card"
          ? Math.max(0.5, 0.6 * currW)
          : Math.max(0.32, 0.3 * Math.max(currW, nextW));
      arcOffsets.push(cursor + currW / 2);
      cursor += currW + gap;
    }

    const dynamicRadius = Math.max(12.5, cursor / (Math.PI * 2));
    const { samples, totalLen } = buildArcSamples(dynamicRadius, 360);
    this.samples = samples;
    this.totalLen = totalLen;

    // Two-sided concentric curved hallway: inner curved wall sits CORRIDOR_WIDTH inside the outer wall
    // and carries its own evenly-spaced companion paintings facing into the corridor.
    const innerRadius = dynamicRadius - CORRIDOR_WIDTH;
    const inner = buildArcSamples(innerRadius, 360);
    this.innerSamples = inner.samples;
    this.innerTotalLen = inner.totalLen;

    const wallPos: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      const sp = samples[i]!;
      const u = sp.s / 2.6;
      wallPos.push(sp.wx, 0, sp.wz, u, 0);
      wallPos.push(sp.wx, WALL_HEIGHT, sp.wz, u, 1);
    }
    this.wallVertCount = samples.length * 2;
    this.wallVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.wallVao);
    const wallBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, wallBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(wallPos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    const innerPos: number[] = [];
    for (let i = 0; i < inner.samples.length; i++) {
      const sp = inner.samples[i]!;
      const u = sp.s / 2.6;
      innerPos.push(sp.wx, 0, sp.wz, u, 0);
      innerPos.push(sp.wx, WALL_HEIGHT, sp.wz, u, 1);
    }
    this.innerWallVertCount = inner.samples.length * 2;
    this.innerWallVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.innerWallVao);
    const innerBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, innerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(innerPos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    this.floorVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.floorVao);
    const floorBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf);
    const s = 48;
    const floorRepeat = 24;
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -s, 0, -s, 0, 0,
        s, 0, -s, floorRepeat, 0,
        s, 0, s, floorRepeat, floorRepeat,
        -s, 0, -s, 0, 0,
        s, 0, s, floorRepeat, floorRepeat,
        -s, 0, s, 0, floorRepeat,
      ]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    this.quadVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.quadVao);
    this.quadBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, 6 * 30 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    this.wallTex = buildWallTexture(gl, this.nightMode);
    this.floorTex = buildFloorTexture(gl, this.nightMode);
    this.glowTex = buildArchGlowTexture(gl, this.nightMode);
    this.shadowTex = buildShadowTexture(gl, this.nightMode);
    this.poolTex = buildFloorPoolTexture(gl, this.nightMode);
    this.sconceTex = buildSconceTexture(gl);
    this.plantOliveTex = buildPlantTexture(gl, "olive");
    this.plantFiddleTex = buildPlantTexture(gl, "fiddle");
    this.plantShadowTex = buildPlantShadowTexture(gl);

    const artworkTextureOpts = {
      isDisposed: () => this.disposed,
      onPhotoReady: () => {
        if (!this.disposed && !this.gl.isContextLost()) {
          this.renderScene();
        }
      },
      registerImage: (img: HTMLImageElement) => {
        this.pendingImages.push(img);
      },
    };

    const outerStops: StopGeometry[] = this.items.map((item, idx) => {
      // Items run in the walking direction (decreasing arc length) so index order reads forward down the hall
      const frac = arcOffsets[idx]! / Math.max(1, cursor);
      const arc = this.totalLen - frac * this.totalLen;
      const wp = sampleWallAtArc(this.samples, this.totalLen, arc);
      const { width, height } = sizes[idx]!;
      const tangent: Vec3 = [wp.tx, 0, wp.tz];
      const normal: Vec3 = [wp.nx, 0, wp.nz];
      const pos: Vec3 = [wp.wx + wp.nx * 0.036, EYE_HEIGHT, wp.wz + wp.nz * 0.036];
      const plaqueWidth = Math.max(0.32, width * 0.24);
      const plaqueHeight = height * 0.15;
      const plaqueShiftLeft = -width / 2 + plaqueWidth / 2;
      const plaquePos: Vec3 = [
        wp.wx + wp.nx * 0.038 + wp.tx * plaqueShiftLeft,
        EYE_HEIGHT - height / 2 - height * 0.05 - plaqueHeight / 2,
        wp.wz + wp.nz * 0.038 + wp.tz * plaqueShiftLeft,
      ];
      return {
        item,
        s: arc,
        isInner: false,
        pos,
        tangent,
        normal,
        width,
        height,
        plaqueWidth,
        plaqueHeight,
        plaquePos,
        hoverAmount: 0,
        artTex: buildArtworkTexture(gl, item, artworkTextureOpts),
        plaqueTex: buildPlaqueTexture(gl, item),
      };
    });

    // Companion paintings hung along the inner curved wall so both sides of the hallway are alive
    const paintingSourceItems = this.items.filter((it) => it.kind === "painting");
    const innerCount = Math.min(12, paintingSourceItems.length);
    const innerStops: StopGeometry[] = [];
    for (let i = 0; i < innerCount; i++) {
      const src = paintingSourceItems[Math.floor((i * paintingSourceItems.length) / innerCount)]!;
      const frac = (i + 0.35) / innerCount;
      const outerArc = this.totalLen - frac * this.totalLen;
      const w = sampleWallAtArc(
        this.innerSamples,
        this.innerTotalLen,
        this.innerTotalLen - frac * this.innerTotalLen,
      );
      const wp: WallSample = { ...w, nx: -w.nx, nz: -w.nz, tx: -w.tx, tz: -w.tz };
      const height = clamp(Math.sqrt((PAINTING_AREA_M2 * 0.9) / Math.max(0.4, src.aspect)), 1.0, 1.55);
      const width = height * src.aspect;
      const tangent: Vec3 = [wp.tx, 0, wp.tz];
      const normal: Vec3 = [wp.nx, 0, wp.nz];
      const pos: Vec3 = [wp.wx + wp.nx * 0.036, EYE_HEIGHT, wp.wz + wp.nz * 0.036];
      const plaqueWidth = Math.max(0.32, width * 0.24);
      const plaqueHeight = height * 0.15;
      const plaqueShiftLeft = -width / 2 + plaqueWidth / 2;
      const plaquePos: Vec3 = [
        wp.wx + wp.nx * 0.038 + wp.tx * plaqueShiftLeft,
        EYE_HEIGHT - height / 2 - height * 0.05 - plaqueHeight / 2,
        wp.wz + wp.nz * 0.038 + wp.tz * plaqueShiftLeft,
      ];
      const innerItem: GalleryArtworkItem = {
        ...src,
        id: `${src.id}-inner`,
        slug: `${src.slug}-inner`,
      };
      innerStops.push({
        item: innerItem,
        s: outerArc,
        isInner: true,
        pos,
        tangent,
        normal,
        width,
        height,
        plaqueWidth,
        plaqueHeight,
        plaquePos,
        hoverAmount: 0,
        artTex: buildArtworkTexture(gl, innerItem, artworkTextureOpts),
        plaqueTex: buildPlaqueTexture(gl, innerItem),
      });
    }

    this.stops = [...outerStops, ...innerStops];
    this.paintingStops = this.stops.filter((st) => st.item.kind === "painting");
    this.outerPaintingStops = outerStops.filter((st) => st.item.kind === "painting");

    // Architectural potted plants placed naturally along the hallway floor beside the walls between gallery bays
    const plantPlacements: PlantPlacement[] = [];
    for (let i = 0; i < outerStops.length; i++) {
      const curr = outerStops[i]!;
      const next = outerStops[(i + 1) % outerStops.length]!;
      // Place an architectural potted plant in the breathing space before every series-card or every 3rd bay
      if (next.item.kind === "series-card" || i % 3 === 1) {
        let deltaS = next.s - curr.s;
        if (deltaS > this.totalLen / 2) deltaS -= this.totalLen;
        if (deltaS < -this.totalLen / 2) deltaS += this.totalLen;
        const midS = curr.s + deltaS * 0.5;
        const wp = sampleWallAtArc(this.samples, this.totalLen, midS);
        const variant: "olive" | "fiddle" = plantPlacements.length % 2 === 0 ? "olive" : "fiddle";
        const height = variant === "olive" ? 1.62 : 1.48;
        const width = height * 0.66;
        plantPlacements.push({
          pos: [wp.wx + wp.nx * 0.44, height / 2, wp.wz + wp.nz * 0.44],
          tangent: [wp.tx, 0, wp.tz],
          normal: [wp.nx, 0, wp.nz],
          width,
          height,
          variant,
        });
      }
    }
    // Companion plants along the inner curved wall between inner artworks
    const innerPlantCount = Math.max(4, Math.floor(innerCount / 2));
    for (let i = 0; i < innerPlantCount; i++) {
      const frac = (i + 0.85) / innerPlantCount;
      const w = sampleWallAtArc(
        this.innerSamples,
        this.innerTotalLen,
        this.innerTotalLen - frac * this.innerTotalLen,
      );
      const nx = -w.nx;
      const nz = -w.nz;
      const variant: "olive" | "fiddle" = i % 2 === 0 ? "fiddle" : "olive";
      const height = variant === "olive" ? 1.54 : 1.42;
      const width = height * 0.66;
      plantPlacements.push({
        pos: [w.wx + nx * 0.42, height / 2, w.wz + nz * 0.42],
        tangent: [-w.tx, 0, -w.tz],
        normal: [nx, 0, nz],
        width,
        height,
        variant,
      });
    }
    this.plants = plantPlacements;

    if (opts.initialFocusSlug) {
      const found = this.paintingStops.findIndex((p) => p.item.slug === opts.initialFocusSlug);
      if (found >= 0) {
        this.focusTargetIndex = found;
        this.walkTarget = this.paintingStops[found]!.s;
        this.walkCurrent = this.walkTarget;
        this.state = "FOCUSED";
        this.transitionProgress = 1;
      }
    } else if (!this.isReduced) {
      const isCompact = (opts.canvas.clientWidth || window.innerWidth || 1024) < 768;
      this.introActive = true;
      this.introElapsed = 0;
      this.introDuration = isCompact ? 1.45 : 3.6;
      // Smooth glide-in: lighter shorter sweep on mobile so touch devices stay silky at 60fps
      this.introEndS = 0;
      this.introStartS = this.totalLen * (isCompact ? 0.16 : 0.96);
      this.walkCurrent = this.introStartS;
      this.walkTarget = this.introEndS;
      this.introEyeLiftM = isCompact ? -0.34 : -0.82;
      this.introLateralShiftM = isCompact ? -0.52 : -1.6;
    }

    this.resize();
    this.emitTelemetry(performance.now());
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public setAppearance(nightMode: boolean): void {
    if (this.nightMode === nightMode) return;
    this.nightMode = nightMode;
    this.gl.deleteTexture(this.wallTex);
    this.gl.deleteTexture(this.floorTex);
    this.gl.deleteTexture(this.glowTex);
    this.gl.deleteTexture(this.shadowTex);
    this.gl.deleteTexture(this.poolTex);
    this.wallTex = buildWallTexture(this.gl, nightMode);
    this.floorTex = buildFloorTexture(this.gl, nightMode);
    this.glowTex = buildArchGlowTexture(this.gl, nightMode);
    this.shadowTex = buildShadowTexture(this.gl, nightMode);
    this.poolTex = buildFloorPoolTexture(this.gl, nightMode);
  }

  private cancelIntro(): void {
    if (!this.introActive) return;
    this.introActive = false;
    const wrapped = ((this.walkCurrent % this.totalLen) + this.totalLen) % this.totalLen;
    this.walkCurrent = wrapped;
    this.walkTarget = wrapped;
    this.introEyeLiftM = 0;
    this.introLateralShiftM = 0;
    this.rollCurrent = 0;
    this.yawCurrent = 0;
    this.pitchCurrent = 0;
  }

  public setReducedMotion(isReduced: boolean): void {
    this.isReduced = isReduced;
    if (isReduced) {
      this.cancelIntro();
      this.yawCurrent = 0;
      this.pitchCurrent = 0;
      this.rollCurrent = 0;
    }
  }

  public setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
      return;
    }
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public resize(): void {
    const isCompact = this.isTouch || (this.canvas.clientWidth || 1024) < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.0 : 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  private canStepInFocus(now: number): boolean {
    if (this.state === "UNFOCUSING") return false;
    if (
      this.state === "FOCUSING" &&
      this.transitionProgress < GALLERY_MOTION.focus.stepUnlockProgress
    ) {
      return false;
    }
    return now - this.lastFocusStepTime >= GALLERY_MOTION.focus.stepLockMs;
  }

  public onWheel(deltaY: number): void {
    this.cancelIntro();
    if (this.state === "WALKING") {
      const isNarrowViewport = (this.canvas.clientWidth || 1024) < 768;
      const wheelScale = isNarrowViewport ? 1.15 : 1.0;
      const maxDelta = GALLERY_MOTION.hallway.maxStepDeltaPerWheel * wheelScale;
      const stepDelta = clamp(
        deltaY * GALLERY_MOTION.hallway.wheelSensitivity * wheelScale,
        -maxDelta,
        maxDelta,
      );
      this.walkTarget += stepDelta * SCROLL_FORWARD_SIGN;
      return;
    }
    if (this.state === "FOCUSED" || this.state === "FOCUSING") {
      const absDelta = Math.abs(deltaY);
      if (absDelta < GALLERY_MOTION.focus.wheelMinDelta) return;
      const now = performance.now();
      const inMomentumTail =
        now - this.lastFocusWheelTailTime < GALLERY_MOTION.focus.wheelMomentumTailMs &&
        absDelta <= this.lastFocusWheelAbsDelta * 1.15;
      if (!this.canStepInFocus(now) || inMomentumTail) {
        this.lastFocusWheelTailTime = now;
        this.lastFocusWheelAbsDelta = absDelta;
        return;
      }
      this.lastFocusWheelTailTime = now;
      this.lastFocusWheelAbsDelta = absDelta;
      this.step(deltaY > 0 ? 1 : -1);
    }
  }

  public onPointerDown(clientX: number, clientY: number, isTouchPointer: boolean): void {
    this.cancelIntro();
    this.isTouch = isTouchPointer;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNx = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
    this.pointerNy = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
    this.lastPointerMove = performance.now();
    if (this.state === "FOCUSING" || this.state === "UNFOCUSING") return;
    this.dragging = true;
    this.dragMoved = false;
    this.dragStartX = clientX;
    this.dragStartY = clientY;
    this.dragTotalX = 0;
    this.dragTotalY = 0;
    this.dragDownTime = performance.now();
    this.dragVelocity = 0;
  }

  public onPointerMove(clientX: number, clientY: number, isTouchPointer: boolean): void {
    this.isTouch = isTouchPointer;
    const rect = this.canvas.getBoundingClientRect();
    const nx = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
    const ny = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1, -1, 1);
    this.pointerNx = nx;
    this.pointerNy = ny;
    this.lastPointerMove = performance.now();

    if (this.dragging) {
      const dx = clientX - this.dragStartX;
      const dy = clientY - this.dragStartY;
      this.dragTotalX += dx;
      this.dragTotalY += dy;
      if (Math.hypot(this.dragTotalX, this.dragTotalY) >= GALLERY_MOTION.pointer.clickMaxMovePx) {
        this.dragMoved = true;
      }
      if (this.state === "WALKING") {
        // Support both horizontal grab-and-pull along the curved wall AND vertical touch/pointer forward scroll.
        // Give mobile touch responsive stride & glide across narrow viewports so walking feels brisk.
        const isCompact = isTouchPointer || (this.canvas.clientWidth || 1024) < 768;
        const speedScale = isTouchPointer ? 1.65 : isCompact ? 1.35 : 1.0;
        const useVertical = isTouchPointer && Math.abs(dy) > Math.abs(dx);
        const rawDelta = useVertical
          ? dy * GALLERY_MOTION.hallway.dragSensitivity
          : -dx * GALLERY_MOTION.hallway.dragSensitivity;
        const delta = rawDelta * speedScale;
        const maxVel = GALLERY_MOTION.hallway.maxDragVelocity * (isTouchPointer ? 1.5 : speedScale);
        this.walkTarget += delta;
        this.dragVelocity = clamp(delta, -maxVel, maxVel);
      }
      this.dragStartX = clientX;
      this.dragStartY = clientY;
    } else if (!isTouchPointer) {
      const hit = this.pickStopAtNdc(nx, -ny);
      this.hoveredStop = hit;
    }
  }

  public onPointerUp(clientX: number, clientY: number): void {
    const dt = performance.now() - this.dragDownTime;
    const wasClick = !this.dragMoved && dt < GALLERY_MOTION.pointer.clickMaxDurationMs;
    const totalX = this.dragTotalX;
    this.dragging = false;
    this.dragTotalX = 0;
    this.dragTotalY = 0;
    if (!wasClick) {
      if (
        this.state === "FOCUSED" &&
        Math.abs(totalX) >= GALLERY_MOTION.focus.swipeThresholdPx
      ) {
        this.step(totalX < 0 ? 1 : -1);
      }
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const ndcX = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
    const ndcY = clamp(-(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1), -1, 1);
    const hit = this.pickStopAtNdc(ndcX, ndcY);

    if (hit && hit.item.kind === "series-card") {
      this.onOpenRoom?.(hit.item.seriesId);
      return;
    }

    if (this.state === "WALKING" && hit) {
      const idx = this.paintingStops.indexOf(hit);
      if (idx >= 0) this.focusPainting(idx);
    } else if (this.state === "FOCUSED") {
      if (hit) {
        const idx = this.paintingStops.indexOf(hit);
        if (idx === this.focusTargetIndex) {
          this.onOpenItem(hit.item);
        } else if (idx >= 0) {
          this.focusPainting(idx);
        }
      } else {
        this.unfocus();
      }
    }
  }

  public step(dir: -1 | 1): void {
    this.cancelIntro();
    if (this.paintingStops.length === 0) return;
    if ((this.state === "FOCUSED" || this.state === "FOCUSING") && this.focusTargetIndex !== null) {
      const now = performance.now();
      if (!this.canStepInFocus(now)) return;
      this.lastFocusStepTime = now;
      const next =
        (this.focusTargetIndex + dir + this.paintingStops.length) % this.paintingStops.length;
      this.focusPainting(next);
    } else if (this.state === "WALKING") {
      this.dragVelocity = 0;
      const walkStops =
        this.outerPaintingStops.length > 0 ? this.outerPaintingStops : this.paintingStops;
      const nearestIdx = this.findNearestStopIndex(walkStops, this.walkTarget);
      const targetIdx = (nearestIdx + dir + walkStops.length) % walkStops.length;
      const targetS = walkStops[targetIdx]!.s;
      let delta = targetS - this.walkTarget;
      if (delta > this.totalLen / 2) delta -= this.totalLen;
      if (delta < -this.totalLen / 2) delta += this.totalLen;
      this.walkTarget += delta;
    }
  }

  public focusNearest(): void {
    const idx = this.findNearestPaintingIndex(this.walkCurrent);
    if (idx >= 0) this.focusPainting(idx);
  }

  public focusCurrentArtwork(): GalleryArtworkItem | null {
    if (this.focusTargetIndex === null) return null;
    return this.paintingStops[this.focusTargetIndex]?.item ?? null;
  }

  public unfocus(): void {
    if (this.state !== "FOCUSED" && this.state !== "FOCUSING") return;
    if (this.isReduced) {
      this.state = "WALKING";
      this.walkTarget = this.returnPose.walk;
      this.walkCurrent = this.returnPose.walk;
      this.focusTargetIndex = null;
      this.onFocusRouteChange(null);
      return;
    }
    const poseNow = this.computeCurrentPose();
    this.focusFromPos = poseNow.eye;
    this.focusFromLook = poseNow.look;
    this.focusFromUp = poseNow.up;
    this.transitionMode = "unfocus";
    this.transitionProgress = 0;
    this.transitionDuration = GALLERY_MOTION.focus.exitDurationSec;
    this.state = "UNFOCUSING";
    this.onFocusRouteChange(null);
  }

  private focusPainting(idx: number): void {
    this.cancelIntro();
    const targetStop = this.paintingStops[idx];
    if (!targetStop) return;

    if (this.state === "WALKING") {
      this.returnPose = {
        walk: this.walkCurrent,
        yaw: this.yawCurrent,
        pitch: this.pitchCurrent,
      };
    }

    const poseNow = this.computeCurrentPose();
    this.focusFromPos = poseNow.eye;
    this.focusFromLook = poseNow.look;
    this.focusFromUp = poseNow.up;
    this.focusTargetIndex = idx;

    let diff = targetStop.s - this.walkCurrent;
    if (diff > this.totalLen / 2) diff -= this.totalLen;
    if (diff < -this.totalLen / 2) diff += this.totalLen;
    this.walkFocusStart = this.walkCurrent;
    this.walkTarget = this.walkCurrent + diff;

    if (this.isReduced) {
      this.walkCurrent = this.walkTarget;
      this.state = "FOCUSED";
      this.transitionProgress = 1;
      this.lastFocusStepTime = performance.now();
      this.onFocusRouteChange(targetStop.item.slug);
      return;
    }

    const isSwitch = this.state === "FOCUSED" || this.state === "FOCUSING";
    this.transitionMode = isSwitch ? "switch" : "focus";
    this.transitionProgress = 0;
    this.transitionDuration = isSwitch
      ? GALLERY_MOTION.focus.cardGlideDurationSec
      : GALLERY_MOTION.focus.enterDurationSec;
    this.lastFocusStepTime = performance.now();
    this.state = "FOCUSING";
    this.onFocusRouteChange(targetStop.item.slug);
  }

  private findNearestStopIndex(list: StopGeometry[], s: number): number {
    let best = 0;
    let bestDist = Infinity;
    const mod = ((s % this.totalLen) + this.totalLen) % this.totalLen;
    for (let i = 0; i < list.length; i++) {
      let d = Math.abs(list[i]!.s - mod);
      if (d > this.totalLen / 2) d = this.totalLen - d;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  private findNearestPaintingIndex(s: number): number {
    return this.findNearestStopIndex(this.paintingStops, s);
  }

  private pickStopAtNdc(ndcX: number, ndcY: number): StopGeometry | null {
    const aspect = Math.max(0.4, this.canvas.width / Math.max(1, this.canvas.height));
    const vfov = (VFOV_DEG * Math.PI) / 180;
    const tanHalfV = Math.tan(vfov / 2);
    const { eye, look, up } = this.computeCurrentPose();

    let fx = look[0] - eye[0];
    let fy = look[1] - eye[1];
    let fz = look[2] - eye[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl;
    fy /= fl;
    fz /= fl;

    let rx = fy * up[2] - fz * up[1];
    let ry = fz * up[0] - fx * up[2];
    let rz = fx * up[1] - fy * up[0];
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl;
    ry /= rl;
    rz /= rl;

    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    const dx = fx + rx * (ndcX * aspect * tanHalfV) + ux * (ndcY * tanHalfV);
    const dy = fy + ry * (ndcX * aspect * tanHalfV) + uy * (ndcY * tanHalfV);
    const dz = fz + rz * (ndcX * aspect * tanHalfV) + uz * (ndcY * tanHalfV);
    const dl = Math.hypot(dx, dy, dz) || 1;
    const ray: Vec3 = [dx / dl, dy / dl, dz / dl];

    let closestT = Infinity;
    let winner: StopGeometry | null = null;
    for (const stop of this.stops) {
      const n = stop.normal;
      const denom = ray[0] * n[0] + ray[1] * n[1] + ray[2] * n[2];
      if (denom >= -0.05) continue;
      const t =
        ((stop.pos[0] - eye[0]) * n[0] +
          (stop.pos[1] - eye[1]) * n[1] +
          (stop.pos[2] - eye[2]) * n[2]) /
        denom;
      if (t <= 0.2 || t > closestT) continue;
      const hit: Vec3 = [eye[0] + ray[0] * t, eye[1] + ray[1] * t, eye[2] + ray[2] * t];
      const rel: Vec3 = [hit[0] - stop.pos[0], hit[1] - stop.pos[1], hit[2] - stop.pos[2]];
      const localU = rel[0] * stop.tangent[0] + rel[2] * stop.tangent[2];
      const localV = rel[1];
      if (Math.abs(localU) <= stop.width * 0.54 && Math.abs(localV) <= stop.height * 0.56) {
        closestT = t;
        winner = stop;
      }
    }
    return winner;
  }

  private getWalkingPoseAt(s: number, yawDeg: number, pitchDeg: number): { eye: Vec3; look: Vec3; up: Vec3 } {
    const wp = sampleWallAtArc(this.samples, this.totalLen, s);
    const parallaxScale = 0.12;
    const activeNx = this.pointerOverride ? this.pointerOverride.nx : this.pointerNx;
    const px = -activeNx * parallaxScale * wp.tx;
    const pz = -activeNx * parallaxScale * wp.tz;
    const camOffset = CAM_OFFSET + this.introLateralShiftM;
    const eye: Vec3 = [
      wp.wx + wp.nx * camOffset + px,
      EYE_HEIGHT + this.introEyeLiftM + (this.isReduced || this.frozen ? 0 : Math.sin(s * 1.4) * 0.008),
      wp.wz + wp.nz * camOffset + pz,
    ];

    // Rotate tangent INWARD across the circular bowl by DEFAULT_YAW_DEG + cursor yaw (T1)
    const inwardAngle = ((DEFAULT_YAW_DEG + yawDeg) * Math.PI) / 180;
    const fwdFlat: Vec3 = [
      wp.tx * Math.cos(inwardAngle) + wp.nx * Math.sin(inwardAngle),
      Math.tan((pitchDeg * Math.PI) / 180),
      wp.tz * Math.cos(inwardAngle) + wp.nz * Math.sin(inwardAngle),
    ];
    const look: Vec3 = [eye[0] + fwdFlat[0] * 6, eye[1] + fwdFlat[1] * 6, eye[2] + fwdFlat[2] * 6];
    const rollRad = (this.rollCurrent * Math.PI) / 180;
    const up = rotateAroundAxis([0, 1, 0], fwdFlat, rollRad);
    return { eye, look, up };
  }

  private getFocusedPoseFor(stop: StopGeometry): { eye: Vec3; look: Vec3; up: Vec3 } {
    const vfov = (VFOV_DEG * Math.PI) / 180;
    const tanHalfV = Math.tan(vfov / 2);
    const vw = Math.max(320, this.canvas.clientWidth || 390);
    const vh = Math.max(480, this.canvas.clientHeight || 844);
    const isMobile = vw < 640;
    const aspect = Math.max(0.4, vw / Math.max(1, vh));
    const tanHalfH = tanHalfV * aspect;

    // Reserve clean clearance below Header + gallery top bar, and above bottom HUD + controls
    const navBottom = isMobile ? 124 : 96;
    const eyebrowTop = isMobile ? Math.min(vh * 0.65, vh - 224) : vh * 0.705;
    const topPad = isMobile ? 14 : 24;
    const botPad = isMobile ? 14 : 20;

    // T5 runtime formula: ensure painting + 5% plaque gap + 15% plaque height clear HUD above eyebrowTop
    const available = Math.max(160, (eyebrowTop - botPad - (navBottom + topPad)) / 1.22);
    const paintingHeightPx = Math.min((isMobile ? 0.46 : 0.55) * vh, available);
    const heightFraction = paintingHeightPx / vh;
    const distByHeight = stop.height / (heightFraction * 2 * tanHalfV);

    // Fit horizontally as well so focused artworks never clip off narrow mobile viewports
    const widthFraction = isMobile ? 0.84 : 0.7;
    const distByWidth = stop.width / (widthFraction * 2 * tanHalfH);

    // Keep camera inside corridor clearance so the opposite curved wall never occludes the view
    const dist = Math.min(Math.max(distByHeight, distByWidth), CORRIDOR_WIDTH - 0.22);
    const visibleHeight = 2 * dist * tanHalfV;
    const actualPaintingPx = (stop.height / visibleHeight) * vh;
    const actualBlockWithPlaquePx = actualPaintingPx * 1.2;

    const bandTop = navBottom + topPad;
    const bandBottom = eyebrowTop - botPad;
    const bandCenterY = (bandTop + bandBottom) * 0.5;
    const paintingCenterY = bandCenterY - (actualBlockWithPlaquePx - actualPaintingPx) * 0.5;
    const centerYPct = clamp(paintingCenterY / vh, 0.24, 0.52);
    const verticalOffset = (0.5 - centerYPct) * visibleHeight;

    const activeNx = this.pointerOverride ? this.pointerOverride.nx : this.pointerNx;
    const activeNy = this.pointerOverride ? this.pointerOverride.ny : this.pointerNy;
    const tiltYaw = (activeNx * 3 * Math.PI) / 180;
    // Slight -2.2 deg floor-sliver downward pitch plus residual +/-2 deg pointer pitch (T5)
    const tiltPitch = ((-2.2 - activeNy * 2) * Math.PI) / 180;
    const camDir: Vec3 = [
      stop.normal[0] * Math.cos(tiltYaw) + stop.tangent[0] * Math.sin(tiltYaw),
      Math.sin(tiltPitch),
      stop.normal[2] * Math.cos(tiltYaw) + stop.tangent[2] * Math.sin(tiltYaw),
    ];
    const eye: Vec3 = [
      stop.pos[0] + camDir[0] * dist,
      stop.pos[1] + camDir[1] * dist - verticalOffset,
      stop.pos[2] + camDir[2] * dist,
    ];
    const look: Vec3 = [stop.pos[0], stop.pos[1] - verticalOffset - dist * 0.04, stop.pos[2]];
    return { eye, look, up: [0, 1, 0] };
  }

  private computeCurrentPose(): { eye: Vec3; look: Vec3; up: Vec3 } {
    if (this.state === "WALKING" || this.focusTargetIndex === null) {
      return this.getWalkingPoseAt(this.walkCurrent, this.yawCurrent, this.pitchCurrent);
    }
    const targetStop = this.paintingStops[this.focusTargetIndex]!;
    const focused = this.getFocusedPoseFor(targetStop);
    if (this.state === "FOCUSED") return focused;

    const p = this.transitionProgress;
    if (this.state === "UNFOCUSING") {
      const e = easeSoftStartGentleSettle(p);
      const ret = this.getWalkingPoseAt(this.returnPose.walk, this.yawCurrent, this.pitchCurrent);
      return {
        eye: [
          this.focusFromPos[0] + (ret.eye[0] - this.focusFromPos[0]) * e,
          this.focusFromPos[1] + (ret.eye[1] - this.focusFromPos[1]) * e,
          this.focusFromPos[2] + (ret.eye[2] - this.focusFromPos[2]) * e,
        ],
        look: [
          this.focusFromLook[0] + (ret.look[0] - this.focusFromLook[0]) * e,
          this.focusFromLook[1] + (ret.look[1] - this.focusFromLook[1]) * e,
          this.focusFromLook[2] + (ret.look[2] - this.focusFromLook[2]) * e,
        ],
        up: ret.up,
      };
    }

    // FOCUSING: soft-start/gentle-settle zoom for focus entry, graceful single-card glide for switches
    const e =
      this.transitionMode === "switch"
        ? easeFocusedCardGlide(p)
        : easeSoftStartGentleSettle(p);
    const ux = this.focusFromUp[0] + (focused.up[0] - this.focusFromUp[0]) * e;
    const uy = this.focusFromUp[1] + (focused.up[1] - this.focusFromUp[1]) * e;
    const uz = this.focusFromUp[2] + (focused.up[2] - this.focusFromUp[2]) * e;
    const ul = Math.hypot(ux, uy, uz) || 1;
    return {
      eye: [
        this.focusFromPos[0] + (focused.eye[0] - this.focusFromPos[0]) * e,
        this.focusFromPos[1] + (focused.eye[1] - this.focusFromPos[1]) * e,
        this.focusFromPos[2] + (focused.eye[2] - this.focusFromPos[2]) * e,
      ],
      look: [
        this.focusFromLook[0] + (focused.look[0] - this.focusFromLook[0]) * e,
        this.focusFromLook[1] + (focused.look[1] - this.focusFromLook[1]) * e,
        this.focusFromLook[2] + (focused.look[2] - this.focusFromLook[2]) * e,
      ],
      up: [ux / ul, uy / ul, uz / ul],
    };
  }

  private stepSimulation(dt: number, now: number): void {
    if (
      !this.dragging &&
      Math.abs(this.dragVelocity) > GALLERY_MOTION.hallway.inertiaStopEpsilon &&
      this.state === "WALKING"
    ) {
      this.walkTarget += this.dragVelocity;
      this.dragVelocity *= Math.pow(GALLERY_MOTION.hallway.inertiaDecayPerFrame, dt * 60);
    } else if (!this.dragging) {
      this.dragVelocity = 0;
    }

    if (this.introActive && this.state === "WALKING") {
      this.introElapsed += dt;
      const t = clamp(this.introElapsed / this.introDuration, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3.8);
      this.walkCurrent = this.introStartS + (this.introEndS - this.introStartS) * ease;
      this.walkTarget = this.introEndS;
      const rem = 1 - ease;
      const isCompact = (this.canvas.clientWidth || 1024) < 768;
      // Sweep rising smoothly from bottom-left curve into calm eye-level corridor composition
      this.introEyeLiftM = (isCompact ? -0.34 : -0.82) * rem;
      this.introLateralShiftM = (isCompact ? -0.52 : -1.6) * rem;
      this.yawCurrent = (isCompact ? -12 : -26) * rem;
      this.pitchCurrent = (isCompact ? 3.2 : 6.5) * rem;
      this.rollCurrent = (isCompact ? -1.8 : -4.2) * Math.sin(Math.PI * t) * Math.pow(1 - t, 0.8);
      if (t >= 1) {
        this.introActive = false;
        this.walkCurrent = this.introEndS;
        this.walkTarget = this.introEndS;
        this.introEyeLiftM = 0;
        this.introLateralShiftM = 0;
        this.rollCurrent = 0;
        this.yawCurrent = 0;
        this.pitchCurrent = 0;
      }
    } else if (this.state === "WALKING") {
      this.walkCurrent +=
        (this.walkTarget - this.walkCurrent) *
        (1 - Math.exp(-dt * GALLERY_MOTION.hallway.walkSmoothingRate));
    } else if (this.state === "FOCUSING") {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / this.transitionDuration);
      const e =
        this.transitionMode === "switch"
          ? easeFocusedCardGlide(this.transitionProgress)
          : easeSoftStartGentleSettle(this.transitionProgress);
      this.walkCurrent = this.walkFocusStart + (this.walkTarget - this.walkFocusStart) * e;
      if (this.transitionProgress >= 1) {
        this.walkCurrent = this.walkTarget;
        this.state = "FOCUSED";
      }
    } else if (this.state === "UNFOCUSING") {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt / this.transitionDuration);
      if (this.transitionProgress >= 1) {
        this.state = "WALKING";
        this.walkCurrent = this.returnPose.walk;
        this.walkTarget = this.returnPose.walk;
        this.focusTargetIndex = null;
      }
    }

    // Pointer & touch camera look-around (gentler 0.42x parallax on touch/mobile so it stays subtle & interactive)
    const isNarrowViewport = (this.canvas.clientWidth || 1024) < 768;
    const isTouchOrCompact = this.isTouch || isNarrowViewport;
    const idleTimeoutMs = this.isTouch ? 950 : GALLERY_MOTION.pointer.idleResetMs;
    const idle =
      !this.pointerOverride &&
      (!this.dragging && now - this.lastPointerMove > idleTimeoutMs || this.isReduced);
    const activeNx = this.pointerOverride ? this.pointerOverride.nx : this.pointerNx;
    const activeNy = this.pointerOverride ? this.pointerOverride.ny : this.pointerNy;
    const touchLookScale = isTouchOrCompact ? 0.42 : 1.0;
    const tiltFactor =
      (this.state === "FOCUSED" ? GALLERY_MOTION.focus.pointerTiltScale : 1.0) * touchLookScale;
    const targetYaw = idle ? 0 : activeNx * GALLERY_MOTION.hallway.pointerYawMaxDeg * tiltFactor;
    const targetPitch = idle
      ? 0
      : -activeNy * GALLERY_MOTION.hallway.pointerPitchMaxDeg * tiltFactor;
    const targetRoll = idle
      ? 0
      : activeNx *
        GALLERY_MOTION.hallway.pointerRollMaxDeg *
        (isTouchOrCompact ? 0.25 : 1.0) *
        (this.state === "FOCUSED" ? GALLERY_MOTION.focus.pointerTiltScale : 1.0);
    if (this.introActive) {
      // Bank and inward yaw driven smoothly by the full-ring fly-through intro above
    } else if (this.frozen && this.pointerOverride) {
      this.yawCurrent = targetYaw;
      this.pitchCurrent = targetPitch;
      this.rollCurrent = targetRoll;
    } else if (!this.frozen) {
      const smooth = 1 - Math.exp(-dt * GALLERY_MOTION.pointer.tiltSmoothingRate);
      this.yawCurrent += (targetYaw - this.yawCurrent) * smooth;
      this.pitchCurrent += (targetPitch - this.pitchCurrent) * smooth;
      this.rollCurrent += (targetRoll - this.rollCurrent) * smooth;
    }

    for (const stop of this.stops) {
      const targetHover = stop === this.hoveredStop && !this.isReduced ? 1 : 0;
      stop.hoverAmount +=
        (targetHover - stop.hoverAmount) *
        (1 - Math.exp(-dt * GALLERY_MOTION.pointer.hoverSmoothingRate));
    }
  }

  private renderScene(): void {
    const gl = this.gl;
    this.resize();
    const w = this.canvas.width;
    const h = this.canvas.height;
    const aspect = Math.max(0.4, w / Math.max(1, h));

    const { eye, look, up } = this.computeCurrentPose();
    setPerspective(this.projMat, (VFOV_DEG * Math.PI) / 180, aspect, 0.1, 90);
    setLookAt(this.viewMat, eye, look, up);
    mulMat4(this.projMat, this.viewMat, this.currentVp);

    gl.depthMask(true);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.bgProg);
    const uTop = gl.getUniformLocation(this.bgProg, "uTopColor");
    const uBot = gl.getUniformLocation(this.bgProg, "uBottomColor");
    if (this.nightMode) {
      // Auréve dark mode: deep purple-burgundy void above the curved wall
      gl.uniform3f(uTop, 0.11, 0.022, 0.07);
      gl.uniform3f(uBot, 0.16, 0.032, 0.095);
    } else {
      // Default light mode: clean bright warm-stone gallery ceiling/sky (#EBEAE6 -> #E2E1DC)
      gl.uniform3f(uTop, 0.898, 0.894, 0.878);
      gl.uniform3f(uBot, 0.933, 0.929, 0.914);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.meshProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.meshProg, "uViewProj"), false, this.currentVp);

    const fogColor: Vec3 = this.nightMode ? [0.16, 0.035, 0.095] : [0.945, 0.941, 0.925];
    const floorFogColor: Vec3 = this.nightMode ? [0.1, 0.02, 0.06] : [0.82, 0.816, 0.8];
    const uFogColor = gl.getUniformLocation(this.meshProg, "uFogColor");
    gl.uniform3fv(uFogColor, fogColor);
    gl.uniform1f(gl.getUniformLocation(this.meshProg, "uFogStart"), 7.5);
    gl.uniform1f(gl.getUniformLocation(this.meshProg, "uFogEnd"), 18.5);

    const uMap = gl.getUniformLocation(this.meshProg, "uMap");
    const uBright = gl.getUniformLocation(this.meshProg, "uBrightness");
    const uOpac = gl.getUniformLocation(this.meshProg, "uOpacity");
    const uFogStr = gl.getUniformLocation(this.meshProg, "uFogStrength");
    gl.uniform1i(uMap, 0);

    // 1. Floor (honed travertine in day mode, dark stone in night mode)
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.floorVao);
    gl.bindTexture(gl.TEXTURE_2D, this.floorTex);
    gl.uniform1f(uBright, 1);
    gl.uniform1f(uOpac, 1);
    gl.uniform3fv(uFogColor, floorFogColor);
    gl.uniform1f(uFogStr, this.nightMode ? 0.65 : 0.42);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 2. Curved ribbon wall (warm alabaster/limestone in day mode, dark maroon in night mode)
    gl.bindVertexArray(this.wallVao);
    gl.bindTexture(gl.TEXTURE_2D, this.wallTex);
    gl.uniform3fv(uFogColor, fogColor);
    gl.uniform1f(uFogStr, this.state === "WALKING" ? 0.24 : 0.08);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.wallVertCount);

    // 2b. Inner wall of the hallway (the near side you walk past)
    gl.bindVertexArray(this.innerWallVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.innerWallVertCount);

    // 3. Decals, Floor Pools, Arch Niches, Sconces, Paintings, Plaques & Potted Plants
    gl.bindVertexArray(this.quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.depthMask(false);
    gl.enable(gl.BLEND);

    // Additive floor pools under each painting (skip extra full-ring additive pass on mobile GPUs)
    const isCompactGpu = this.isTouch || (this.canvas.clientWidth || 1024) < 768;
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (!isCompactGpu) {
      gl.bindTexture(gl.TEXTURE_2D, this.poolTex);
      for (const stop of this.stops) {
        if (stop.item.kind !== "painting") continue;
        const poolCenter: Vec3 = [
          stop.pos[0] + stop.normal[0] * 0.72,
          0.008,
          stop.pos[2] + stop.normal[2] * 0.72,
        ];
        const verts = makeFloorQuadVertices(poolCenter, stop.tangent, stop.normal, stop.width * 1.3, 1.35);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts);
        gl.uniform1f(uBright, 1);
        gl.uniform1f(uOpac, this.nightMode ? 0.9 : 0.85);
        gl.uniform1f(uFogStr, 0.25);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }

    // Additive museum arch spotlights behind every painting
    gl.bindTexture(gl.TEXTURE_2D, this.glowTex);
    for (const stop of this.stops) {
      const glowPos: Vec3 = [
        stop.pos[0] + stop.normal[0] * -0.02,
        EYE_HEIGHT - stop.height * 0.04,
        stop.pos[2] + stop.normal[2] * -0.02,
      ];
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        makeQuadVertices(glowPos, stop.tangent, stop.normal, stop.width * 1.45, stop.height * 1.9),
      );
      gl.uniform1f(uBright, 1);
      gl.uniform1f(uOpac, 1);
      gl.uniform1f(uFogStr, this.state === "WALKING" ? 0.18 : 0.05);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // Standard alpha blending for soft contact shadows, artworks, plaques, sconces, and architectural plants
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const stop of this.stops) {
      const hoverScale = 1 + stop.hoverAmount * 0.015;
      const hoverBright = 1 + stop.hoverAmount * 0.05;

      // Soft contact shadow under artwork
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
      const shadPos: Vec3 = [
        stop.pos[0] + stop.normal[0] * -0.01,
        stop.pos[1] - 0.05,
        stop.pos[2] + stop.normal[2] * -0.01,
      ];
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        makeQuadVertices(shadPos, stop.tangent, stop.normal, stop.width * 1.1, stop.height * 1.1),
      );
      gl.uniform1f(uBright, 1);
      gl.uniform1f(uOpac, 1);
      gl.uniform1f(uFogStr, this.state === "WALKING" ? 0.18 : 0.04);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Painting / series divider plane
      gl.bindTexture(gl.TEXTURE_2D, stop.artTex);
      if (stop.isInner) {
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          makeCurvedQuadVertices(stop.pos, stop.width * hoverScale, stop.height * hoverScale, 0.008, 6),
        );
        gl.uniform1f(uBright, hoverBright);
        gl.uniform1f(uOpac, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 36);
      } else {
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          makeQuadVertices(
            stop.pos,
            stop.tangent,
            stop.normal,
            stop.width * hoverScale,
            stop.height * hoverScale,
          ),
        );
        gl.uniform1f(uBright, hoverBright);
        gl.uniform1f(uOpac, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }

      // Child museum caption plaque + warm brass wall sconce light fixture above paintings
      if (stop.item.kind === "painting") {
        gl.bindTexture(gl.TEXTURE_2D, stop.plaqueTex);
        if (stop.isInner) {
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            0,
            makeCurvedQuadVertices(stop.plaquePos, stop.plaqueWidth, stop.plaqueHeight, 0.01, 4),
          );
          gl.uniform1f(uBright, 1);
          gl.uniform1f(uOpac, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 24);
        } else {
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            0,
            makeQuadVertices(
              stop.plaquePos,
              stop.tangent,
              stop.normal,
              stop.plaqueWidth,
              stop.plaqueHeight,
            ),
          );
          gl.uniform1f(uBright, 1);
          gl.uniform1f(uOpac, 1);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  private emitTelemetry(now: number): void {
    const activeStop =
      (this.state === "FOCUSED" || this.state === "FOCUSING") && this.focusTargetIndex !== null
        ? this.paintingStops[this.focusTargetIndex]!
        : this.paintingStops[this.findNearestPaintingIndex(this.walkCurrent)] ?? this.stops[0]!;
    const rect = this.canvas.getBoundingClientRect();
    const activeNx = this.pointerOverride ? this.pointerOverride.nx : this.pointerNx;
    const activeNy = this.pointerOverride ? this.pointerOverride.ny : this.pointerNy;

    this.onTelemetry({
      state: this.state,
      progress: Number((((this.walkCurrent % this.totalLen) + this.totalLen) % this.totalLen).toFixed(2)),
      yawDeg: Number((DEFAULT_YAW_DEG + this.yawCurrent).toFixed(1)),
      pitchDeg: Number(this.pitchCurrent.toFixed(1)),
      pointerNx: Number(activeNx.toFixed(3)),
      pointerNy: Number(activeNy.toFixed(3)),
      fps: this.currentFps,
      activeSlug: activeStop.item.slug,
      activeSeriesId: activeStop.item.seriesId,
      activeSeriesName: activeStop.item.seriesName,
      focusedArtworkId:
        this.state === "FOCUSED" || this.state === "FOCUSING"
          ? this.paintingStops[this.focusTargetIndex ?? 0]?.item.id ?? null
          : null,
      hoveredArtworkId: this.hoveredStop?.item.id ?? null,
      hoveredScreenX: rect.left + ((this.pointerNx + 1) * 0.5) * rect.width,
      hoveredScreenY: rect.top + ((this.pointerNy + 1) * 0.5) * rect.height,
    });
    this.lastTelemetryEmit = now;
  }

  public setProgress(progress: number): void {
    this.state = "WALKING";
    this.focusTargetIndex = null;
    this.walkTarget = progress;
    this.walkCurrent = progress;
    this.dragVelocity = 0;
    this.renderScene();
    this.emitTelemetry(performance.now());
  }

  public setPointerOverride(nx: number, ny: number | null): void {
    if (ny === null) {
      this.pointerOverride = null;
    } else {
      const clampedNx = clamp(nx, -1, 1);
      const clampedNy = clamp(ny, -1, 1);
      this.pointerOverride = { nx: clampedNx, ny: clampedNy };
      this.pointerNx = clampedNx;
      this.pointerNy = clampedNy;
      const tiltFactor = this.state === "FOCUSED" ? GALLERY_MOTION.focus.pointerTiltScale : 1.0;
      this.yawCurrent = clampedNx * GALLERY_MOTION.hallway.pointerYawMaxDeg * tiltFactor;
      this.pitchCurrent = -clampedNy * GALLERY_MOTION.hallway.pointerPitchMaxDeg * tiltFactor;
      this.rollCurrent = clampedNx * GALLERY_MOTION.hallway.pointerRollMaxDeg * tiltFactor;
    }
    this.renderScene();
    this.emitTelemetry(performance.now());
  }

  public setFrozen(frozen: boolean): void {
    this.frozen = frozen;
    this.renderScene();
  }

  public focusBySlug(slug: string): void {
    const idx = this.paintingStops.findIndex((p) => p.item.slug === slug);
    if (idx >= 0) {
      if (
        this.focusTargetIndex === idx &&
        (this.state === "FOCUSED" || this.state === "FOCUSING")
      ) {
        return;
      }
      this.focusPainting(idx);
    }
  }

  private projectWorldPoint(pt: Vec3): ScreenPoint & { inFront: boolean } {
    const vp = this.currentVp;
    const x = vp[0]! * pt[0] + vp[4]! * pt[1] + vp[8]! * pt[2] + vp[12]!;
    const y = vp[1]! * pt[0] + vp[5]! * pt[1] + vp[9]! * pt[2] + vp[13]!;
    const w = vp[3]! * pt[0] + vp[7]! * pt[1] + vp[11]! * pt[2] + vp[15]!;
    const rect = this.canvas.getBoundingClientRect();
    if (w <= 0.05) {
      return { x: -9999, y: -9999, inFront: false };
    }
    const ndcX = x / w;
    const ndcY = y / w;
    return {
      x: rect.left + (ndcX * 0.5 + 0.5) * rect.width,
      y: rect.top + (0.5 - ndcY * 0.5) * rect.height,
      inFront: true,
    };
  }

  private computeRectFromPoints(points: ScreenPoint[]): ScreenRect {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  public projectSlug(slug: string): ProjectedStopMetrics | null {
    const stop = this.stops.find((st) => st.item.slug === slug);
    if (!stop) return null;
    const hw = stop.width / 2;
    const hh = stop.height / 2;
    const p3d: [Vec3, Vec3, Vec3, Vec3] = [
      [stop.pos[0] - stop.tangent[0] * hw, stop.pos[1] + hh, stop.pos[2] - stop.tangent[2] * hw],
      [stop.pos[0] + stop.tangent[0] * hw, stop.pos[1] + hh, stop.pos[2] + stop.tangent[2] * hw],
      [stop.pos[0] + stop.tangent[0] * hw, stop.pos[1] - hh, stop.pos[2] + stop.tangent[2] * hw],
      [stop.pos[0] - stop.tangent[0] * hw, stop.pos[1] - hh, stop.pos[2] - stop.tangent[2] * hw],
    ];
    const projected = p3d.map((pt) => this.projectWorldPoint(pt));
    const visible = projected.every((pt) => pt.inFront);
    const corners: [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint] = [
      { x: projected[0]!.x, y: projected[0]!.y },
      { x: projected[1]!.x, y: projected[1]!.y },
      { x: projected[2]!.x, y: projected[2]!.y },
      { x: projected[3]!.x, y: projected[3]!.y },
    ];
    const phw = stop.plaqueWidth / 2;
    const phh = stop.plaqueHeight / 2;
    const plaquePts = [
      [stop.plaquePos[0] - stop.tangent[0] * phw, stop.plaquePos[1] + phh, stop.plaquePos[2] - stop.tangent[2] * phw] as Vec3,
      [stop.plaquePos[0] + stop.tangent[0] * phw, stop.plaquePos[1] + phh, stop.plaquePos[2] + stop.tangent[2] * phw] as Vec3,
      [stop.plaquePos[0] + stop.tangent[0] * phw, stop.plaquePos[1] - phh, stop.plaquePos[2] + stop.tangent[2] * phw] as Vec3,
      [stop.plaquePos[0] - stop.tangent[0] * phw, stop.plaquePos[1] - phh, stop.plaquePos[2] - stop.tangent[2] * phw] as Vec3,
    ].map((pt) => this.projectWorldPoint(pt));
    return {
      slug,
      visible,
      corners,
      rect: this.computeRectFromPoints(corners),
      plaqueRect: this.computeRectFromPoints(plaquePts),
    };
  }

  public getDebugState(): GalleryTelemetry & { frozen: boolean; totalLen: number; slugs: string[] } {
    const activeStop =
      (this.state === "FOCUSED" || this.state === "FOCUSING") && this.focusTargetIndex !== null
        ? this.paintingStops[this.focusTargetIndex]!
        : this.paintingStops[this.findNearestPaintingIndex(this.walkCurrent)] ?? this.stops[0]!;
    const rect = this.canvas.getBoundingClientRect();
    const activeNx = this.pointerOverride ? this.pointerOverride.nx : this.pointerNx;
    const activeNy = this.pointerOverride ? this.pointerOverride.ny : this.pointerNy;
    return {
      state: this.state,
      progress: Number((((this.walkCurrent % this.totalLen) + this.totalLen) % this.totalLen).toFixed(2)),
      yawDeg: Number((DEFAULT_YAW_DEG + this.yawCurrent).toFixed(1)),
      pitchDeg: Number(this.pitchCurrent.toFixed(1)),
      pointerNx: Number(activeNx.toFixed(3)),
      pointerNy: Number(activeNy.toFixed(3)),
      fps: this.currentFps,
      activeSlug: activeStop.item.slug,
      activeSeriesId: activeStop.item.seriesId,
      activeSeriesName: activeStop.item.seriesName,
      focusedArtworkId:
        this.state === "FOCUSED" || this.state === "FOCUSING"
          ? this.paintingStops[this.focusTargetIndex ?? 0]?.item.id ?? null
          : null,
      hoveredArtworkId: this.hoveredStop?.item.id ?? null,
      hoveredScreenX: rect.left + ((this.pointerNx + 1) * 0.5) * rect.width,
      hoveredScreenY: rect.top + ((this.pointerNy + 1) * 0.5) * rect.height,
      frozen: this.frozen,
      totalLen: this.totalLen,
      slugs: this.paintingStops.map((p) => p.item.slug),
    };
  }

  private loop = (now: number): void => {
    if (this.disposed || this.paused) return;
    const dt = clamp((now - this.lastTime) / 1000, 0.001, 0.05);
    this.lastTime = now;

    this.fpsFrames += 1;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    this.stepSimulation(dt, now);
    this.renderScene();

    if (now - this.lastTelemetryEmit > GALLERY_MOTION.pointer.telemetryIntervalMs) {
      this.emitTelemetry(now);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    for (const img of this.pendingImages) {
      img.onload = null;
      img.onerror = null;
    }
    this.pendingImages = [];
    const gl = this.gl;
    gl.deleteProgram(this.bgProg);
    gl.deleteProgram(this.meshProg);
    gl.deleteTexture(this.wallTex);
    gl.deleteTexture(this.floorTex);
    gl.deleteTexture(this.glowTex);
    gl.deleteTexture(this.shadowTex);
    gl.deleteTexture(this.poolTex);
    gl.deleteTexture(this.sconceTex);
    gl.deleteTexture(this.plantOliveTex);
    gl.deleteTexture(this.plantFiddleTex);
    gl.deleteTexture(this.plantShadowTex);
    for (const st of this.stops) {
      gl.deleteTexture(st.artTex);
      gl.deleteTexture(st.plaqueTex);
    }
    // Release the GPU WebGL2 context immediately on route unmount so navigating
    // repeatedly between Home's gallery and /visualise never hits Chromium's context cap.
    try {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      // Ignore if context is already lost
    }
  }
}

export const CURVED_GALLERY_DEFAULT_SPACING = ARC_SPACING;
