import { chromium } from "@playwright/test";
const url = "http://localhost:3000";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-gl=angle","--use-angle=swiftshader","--enable-webgl"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
p.on("pageerror", (e) => errors.push(String(e)));

// 1. Home -> Search Modal (CommandPalette)
await p.goto(url + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(1800);
await p.keyboard.press("Control+k");
await p.waitForSelector('[role="dialog"]', { timeout: 10000 });
await p.waitForTimeout(400);
const dialogRect = await p.locator('[role="dialog"]').boundingBox();
await p.screenshot({ path: "verify/v2/search-modal.png" });
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// 2. DesignDrawer ("Your design") scroll isolation + human-readable labels
await p.getByRole("button", { name: /My design/i }).click();
await p.waitForSelector('[role="dialog"]', { timeout: 10000 });
await p.waitForTimeout(400);
const drawerText = await p.locator('[role="dialog"]').innerText();
const hasRawIds = /\b(mat_|itm_)[a-z0-9_]+\b/i.test(drawerText);
await p.mouse.move(1220, 450);
await p.mouse.wheel(0, 400);
await p.waitForTimeout(300);
const bgScrollY = await p.evaluate(() => window.scrollY);
await p.screenshot({ path: "verify/v2/design-drawer.png" });
await p.keyboard.press("Escape");
await p.waitForTimeout(300);

// 3. Collection Clothesline infinite horizontal scroll
await p.getByRole("button", { name: /ENTER THE COLLECTION/i }).click();
await p.waitForSelector('[data-testid="collection-sheet-0"]', { timeout: 15000 });
await p.waitForTimeout(1000);
const leftSheetPresent = await p.evaluate(() => {
  const s5 = document.querySelector('[data-testid="collection-sheet-5"]');
  if (!s5) return false;
  const r = s5.getBoundingClientRect();
  return r.right > 0 && r.left < window.innerWidth / 2;
});
await p.screenshot({ path: "verify/v2/clothesline-infinite.png" });

// 4. /visualise -> Living Room + no Explore section + floating ContextInspector
await p.goto(url + "/visualise#theme=japandi&room=living-01", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2400);
const studioMetrics = await p.evaluate(() => ({
  hasExploreHeading: /Explore the Abuja Living Room/i.test(document.body.innerText),
  scrollHeight: document.documentElement.scrollHeight,
  innerHeight: window.innerHeight,
}));
await p.screenshot({ path: "verify/v2/studio-living.png" });

// Open inspector via #focus=sofa_main or click center canvas (sofa)
await p.goto(url + "/visualise#theme=japandi&room=living-01&focus=sofa_main", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2000);
await p.screenshot({ path: "verify/v2/studio-inspector.png" });

// 5. Switch to Kitchen, Bedroom, Dining Studio
await p.getByRole("button", { name: /^Kitchen$/i }).click();
await p.waitForTimeout(1800);
await p.screenshot({ path: "verify/v2/studio-kitchen.png" });

await p.getByRole("button", { name: /Bedroom/i }).first().click();
await p.waitForTimeout(1800);
await p.screenshot({ path: "verify/v2/studio-bedroom.png" });

await p.getByRole("button", { name: /Dining/i }).first().click();
await p.waitForTimeout(1800);
await p.screenshot({ path: "verify/v2/studio-dining.png" });

console.log(JSON.stringify({ dialogRect, hasRawIds, bgScrollY, leftSheetPresent, studioMetrics, errorCount: errors.length, errors }, null, 2));
await b.close();
