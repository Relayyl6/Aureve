import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3001";
const OUT_ROOT = path.resolve("verify");

for (const dir of ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"]) {
  fs.mkdirSync(path.join(OUT_ROOT, dir), { recursive: true });
}

async function run() {
  const browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
  });

  const consoleErrors = [];
  const summary = { baseUrl: BASE_URL, checks: {}, consoleErrors };

  try {
    const ctx = await browser.newContext({
      viewport: { width: 1917, height: 1078 },
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(
      () => Boolean(window.__hall && window.__hall.state().slugs.length > 0),
      { timeout: 30000 },
    );

    // --- T1 & T2: Walking View (1917x1078) ---
    await page.evaluate(() => {
      window.__hall.freeze(true);
      window.__hall.setProgress(0);
      window.__hall.setPointer(0, 0);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_ROOT, "t1", "after-o1-center.png") });

    await page.evaluate(() => {
      window.__hall.setPointer(-0.4, 0);
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT_ROOT, "t1", "after-o1-left.png") });

    const t1Metrics = await page.evaluate(() => {
      const st = window.__hall.state();
      const visible = st.slugs
        .map((slug) => window.__hall.project(slug))
        .filter((p) => p && p.visible && p.rect.right > 0 && p.rect.left < 1917)
        .map((p) => ({
          slug: p.slug,
          leftPct: +((p.rect.left / 1917) * 100).toFixed(1),
          rightPct: +((p.rect.right / 1917) * 100).toFixed(1),
          widthPct: +((p.rect.width / 1917) * 100).toFixed(1),
          heightPct: +((p.rect.height / 1078) * 100).toFixed(1),
          centerYPct: +((((p.rect.top + p.rect.bottom) / 2) / 1078) * 100).toFixed(1),
        }));
      return { state: st.state, totalLen: +st.totalLen.toFixed(2), fps: st.fps, visible };
    });
    summary.checks.t1 = t1Metrics;

    // --- T4: Hero 100svh & HUD DOM Rects (1917x1078) ---
    const t4Rects = await page.evaluate(() => {
      const hero = document.querySelector('section[aria-label="Gallery of theme rooms"]');
      const hud = document.querySelector('[data-testid="hall-bottom-hud"]');
      const eyebrow = hud?.querySelector("p:first-of-type");
      const headline = hud?.querySelector("p:nth-of-type(2)");
      const cta = hud?.querySelector("button");
      const prevBtn = document.querySelector('button[aria-label="Previous theme room"]');
      const nextBtn = document.querySelector('button[aria-label="Next theme room"]');
      const r = (el) => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return {
          left: Math.round(b.left),
          top: Math.round(b.top),
          right: Math.round(b.right),
          bottom: Math.round(b.bottom),
          width: Math.round(b.width),
          height: Math.round(b.height),
          centerY: Math.round((b.top + b.bottom) / 2),
        };
      };
      return {
        heroHeight: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
        eyebrow: r(eyebrow),
        headline: r(headline),
        cta: r(cta),
        prevBtn: r(prevBtn),
        nextBtn: r(nextBtn),
      };
    });
    fs.writeFileSync(path.join(OUT_ROOT, "t4", "hud-rects.json"), JSON.stringify(t4Rects, null, 2));
    summary.checks.t4 = t4Rects;

    // --- T5 & T6: Focus Transition Trace, Portrait & Landscape Focus, Keystone & Chip ---
    await page.evaluate(() => {
      window.__hall.freeze(false);
      window.__hall.setPointer(0, 0);
    });
    const slugs = await page.evaluate(() => window.__hall.state().slugs);
    const portraitSlug = slugs[0]; // aspect 0.78
    const landscapeSlug = slugs[1]; // aspect 1.28

    // Record 50ms transition trace
    await page.evaluate((slug) => window.__hall.focus(slug), portraitSlug);
    const focusTrace = [];
    for (let i = 0; i < 28; i++) {
      await page.waitForTimeout(50);
      const sample = await page.evaluate((slug) => {
        const st = window.__hall.state();
        const proj = window.__hall.project(slug);
        return {
          tMs: Math.round(performance.now()),
          state: st.state,
          progress: st.progress,
          heightPx: proj && proj.visible ? Math.round(proj.rect.height) : 0,
          topPx: proj && proj.visible ? Math.round(proj.rect.top) : 0,
        };
      }, portraitSlug);
      focusTrace.push(sample);
      if (sample.state === "FOCUSED" && i > 18) break;
    }
    fs.writeFileSync(
      path.join(OUT_ROOT, "t5", "focus-trace.json"),
      JSON.stringify(focusTrace, null, 2),
    );
    await page.waitForFunction(() => window.__hall.state().state === "FOCUSED", { timeout: 6000 });

    await page.evaluate(() => {
      window.__hall.freeze(true);
      window.__hall.setPointer(0.5, -0.3);
    });
    await page.waitForTimeout(200);
    const projPortrait = await page.evaluate((slug) => window.__hall.project(slug), portraitSlug);
    // Check keystone (top edge vs bottom edge width)
    const portraitKeystonePct =
      projPortrait && projPortrait.visible
        ? +(
            ((Math.hypot(
              projPortrait.corners[1].x - projPortrait.corners[0].x,
              projPortrait.corners[1].y - projPortrait.corners[0].y,
            ) /
              Math.max(
                1,
                Math.hypot(
                  projPortrait.corners[2].x - projPortrait.corners[3].x,
                  projPortrait.corners[2].y - projPortrait.corners[3].y,
                ),
              ) -
              1) *
              100)
          ).toFixed(2)
        : 0;
    await page.screenshot({ path: path.join(OUT_ROOT, "t5", "after-o2-portrait.png") });

    // Hover centered painting to verify T6 cursor chip
    await page.mouse.move(958, 410);
    await page.waitForTimeout(250);
    const chipMetrics = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="hall-cursor-chip"]');
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        text: el.textContent?.trim() ?? "",
        width: Math.round(b.width),
        height: Math.round(b.height),
        padLeft: parseFloat(cs.paddingLeft),
        padRight: parseFloat(cs.paddingRight),
      };
    });
    await page.screenshot({ path: path.join(OUT_ROOT, "t6", "after-chip.png") });
    summary.checks.t6 = chipMetrics;

    // Landscape focus check
    await page.evaluate(
      (slug) => {
        window.__hall.freeze(false);
        window.__hall.setPointer(0, 0);
        window.__hall.focus(slug);
      },
      landscapeSlug,
    );
    await page.waitForFunction(() => window.__hall.state().state === "FOCUSED", { timeout: 6000 });
    await page.waitForTimeout(200);
    const projLandscape = await page.evaluate((slug) => window.__hall.project(slug), landscapeSlug);
    await page.screenshot({ path: path.join(OUT_ROOT, "t5", "after-o2-landscape.png") });

    summary.checks.t5 = {
      portraitSlug,
      portraitHeightPct: projPortrait ? +((projPortrait.rect.height / 1078) * 100).toFixed(1) : 0,
      portraitCenterYPct: projPortrait
        ? +((((projPortrait.rect.top + projPortrait.rect.bottom) / 2) / 1078) * 100).toFixed(1)
        : 0,
      portraitKeystonePct,
      plaqueWidthPx: projPortrait ? Math.round(projPortrait.plaqueRect.width) : 0,
      landscapeSlug,
      landscapeHeightPct: projLandscape
        ? +((projLandscape.rect.height / 1078) * 100).toFixed(1)
        : 0,
      traceSamples: focusTrace.length,
    };

    // --- T7 & T8: Collection Clothesline Layout & Pendulum Fling Trace ---
    await page.getByRole("button", { name: /ENTER THE COLLECTION/i }).click();
    await page.waitForFunction(() => Boolean(window.__line), { timeout: 10000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT_ROOT, "t7", "after-o3.png") });

    const t7Metrics = await page.evaluate(() => {
      const header = document.querySelector("header");
      const peg0 = document.querySelector('[data-testid="collection-peg-0"]');
      const sheet0 = document.querySelector('[data-testid="collection-sheet-0"] a');
      const sheet1 = document.querySelector('[data-testid="collection-sheet-1"] a');
      const wire = document.querySelector('[data-testid="collection-wire-path"]');
      const backBottom = Array.from(document.querySelectorAll("button")).find((b) =>
        /BACK TO GALLERY HALL/i.test(b.textContent ?? ""),
      );
      const r = (el) => (el ? el.getBoundingClientRect() : null);
      const hR = r(header);
      const p0 = r(peg0);
      const s0 = r(sheet0);
      const s1 = r(sheet1);
      const wR = r(wire);
      return {
        hasHeaderNav: Boolean(header && hR && hR.height > 40),
        hasDuplicateBottomBack: Boolean(backBottom),
        peg0Top: p0 ? Math.round(p0.top) : 0,
        sheet0Top: s0 ? Math.round(s0.top) : 0,
        sheet0CenterX: s0 ? Math.round((s0.left + s0.right) / 2) : 0,
        sheet0Width: s0 ? Math.round(s0.width) : 0,
        sheet0Height: s0 ? Math.round(s0.height) : 0,
        sheet1Top: s1 ? Math.round(s1.top) : 0,
        centreIsLowest: Boolean(s0 && s1 && s0.top > s1.top),
        pegOverlapsSheet: Boolean(p0 && s0 && p0.bottom > s0.top),
        wireBottom: wR ? Math.round(wR.bottom) : 0,
      };
    });
    fs.writeFileSync(
      path.join(OUT_ROOT, "t7", "layout-rects.json"),
      JSON.stringify(t7Metrics, null, 2),
    );
    summary.checks.t7 = t7Metrics;

    // T8 Fling trace: setVelocity(-2200) -> sample 2.6s every 50ms
    await page.evaluate(() => window.__line.setVelocity(-2200));
    const lineTrace = [];
    for (let i = 0; i < 52; i++) {
      await page.waitForTimeout(50);
      const st = await page.evaluate(() => window.__line.state());
      lineTrace.push({ tMs: i * 50, ...st });
    }
    fs.writeFileSync(
      path.join(OUT_ROOT, "t8", "fling-trace.json"),
      JSON.stringify(lineTrace, null, 2),
    );
    const maxSwayDeg = Math.max(
      ...lineTrace.flatMap((row) => row.perSheetAngle.map((a) => Math.abs(a))),
    );
    const finalLineState = lineTrace[lineTrace.length - 1];
    summary.checks.t8 = {
      maxSwayDeg: +maxSwayDeg.toFixed(2),
      finalActiveIndex: finalLineState.activeIndex,
      finalVelocity: finalLineState.velocity,
      finalSwayFill: finalLineState.swayFill,
    };

    // --- T9: Multi-viewport responsive captures (1440x900, 1280x720, 390x844) ---
    await page.getByRole("button", { name: /ALL COLLECTIONS/i }).click();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(900);

    for (const [w, h] of [
      [1440, 900],
      [1280, 720],
      [390, 844],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(OUT_ROOT, "t9", `viewport-${w}x${h}.png`) });
    }

    // Mobile collection check (390x844)
    const mobileMetrics = await page.evaluate(() => ({
      docOverflowX: document.documentElement.scrollWidth > window.innerWidth,
      hintVisible: Array.from(document.querySelectorAll("p")).some(
        (p) =>
          /SCROLL OR DRAG TO WALK ROUND/i.test(p.textContent ?? "") &&
          getComputedStyle(p).display !== "none",
      ),
    }));
    await page.getByRole("button", { name: /ENTER THE COLLECTION/i }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_ROOT, "t9", "viewport-390x844-collection.png") });
    summary.checks.t9 = mobileMetrics;

    await ctx.close();
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(OUT_ROOT, "summary.json"), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
