import { chromium } from "@playwright/test";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-gl=angle","--use-angle=swiftshader","--enable-webgl"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3000/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2400);
await p.screenshot({ path: "verify/v3/hallway-preferences.png" });

// Open List -> click Sports & Football "View collection" so we inspect Sports clothesline directly
await p.getByRole("button", { name: /^List$/i }).click();
await p.waitForTimeout(300);
const sportsRow = p.locator("li", { hasText: /Sports & Football/i }).first();
await sportsRow.getByRole("button", { name: /View collection/i }).click();
await p.waitForSelector('[data-testid="collection-sheet-0"]', { timeout: 15000 });
await p.waitForTimeout(1000);
await p.screenshot({ path: "verify/v3/clothesline-sports.png" });

// Click Shuffle Random and verify templates change
await p.getByRole("button", { name: /Shuffle Random/i }).click();
await p.waitForTimeout(800);
await p.screenshot({ path: "verify/v3/clothesline-shuffle.png" });

// Navigate into /visualise with Sports crimson template accent + focus art_main to verify inspector upload control
await p.goto("http://localhost:3000/visualise#theme=sports&room=living-01&accent=%239E1B24&focus=art_main", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2400);
await p.screenshot({ path: "verify/v3/studio-sports-upload.png" });

await b.close();
console.log("ok");
