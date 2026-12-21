import { chromium } from "@playwright/test";
const url = "http://localhost:3000";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-gl=angle","--use-angle=swiftshader","--enable-webgl"] });
const p = await b.newPage({ viewport: { width: 1917, height: 1078 } });
await p.goto(url + "/?debug=1", { waitUntil: "domcontentloaded", timeout: 90000 });
await p.waitForFunction(() => Boolean(window.__hall), null, { timeout: 90000 });
await p.waitForTimeout(2000);
await p.evaluate(() => { window.__hall.freeze(true); window.__hall.setPointer(0,0); });
await p.evaluate(() => window.__hall.setProgress(0));
await p.waitForTimeout(500);
await p.screenshot({ path: "verify/hallway/walk-0.png" });

// Test drag right -> forward (progress decreases)
await p.evaluate(() => { window.__hall.freeze(false); window.__hall.setProgress(20); });
await p.waitForTimeout(200);
const beforeDrag = await p.evaluate(() => window.__hall.state().progress);
await p.mouse.move(960, 540);
await p.mouse.down();
await p.mouse.move(1160, 540, { steps: 6 });
await p.mouse.up();
await p.waitForTimeout(600);
const afterDragRight = await p.evaluate(() => window.__hall.state().progress);

// Test focused view on 2-line series (PERSONALISED LIFESTYLE: ART) + wheel step in focused view
await p.evaluate(() => { window.__hall.focus("lifestyle-art-2"); });
await p.waitForFunction(() => window.__hall.state().state === "FOCUSED", null, { timeout: 25000 });
await p.evaluate(() => { window.__hall.freeze(true); window.__hall.setPointer(0,0); });
await p.waitForTimeout(400);
await p.screenshot({ path: "verify/hallway/focus-art.png" });
const beforeSlug = await p.evaluate(() => window.__hall.state().activeSlug);
await p.evaluate(() => window.__hall.freeze(false));
await p.mouse.move(960, 540);
await p.mouse.wheel(0, 120);
await p.waitForFunction((prev) => window.__hall.state().activeSlug !== prev, beforeSlug, { timeout: 10000 });
const afterWheelSlug = await p.evaluate(() => window.__hall.state().activeSlug);

// Test collection clothesline view
await p.getByRole("button", { name: /ENTER THE COLLECTION/i }).click();
await p.waitForFunction(() => Boolean(window.__line), null, { timeout: 15000 });
await p.waitForTimeout(1000);
await p.evaluate(() => window.__line.freeze(true));
await p.waitForTimeout(300);
await p.screenshot({ path: "verify/hallway/collection.png" });

console.log(JSON.stringify({ beforeDrag, afterDragRight, beforeSlug, afterWheelSlug }));
await b.close();
