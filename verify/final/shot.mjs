import { chromium } from "@playwright/test";
const url = "http://localhost:3000";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-gl=angle","--use-angle=swiftshader","--enable-webgl"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
p.on("pageerror", (e) => errors.push(String(e)));

// 1. Pristine sunlit hallway + glassmorphic transparent nav
await p.goto(url + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2400);
await p.screenshot({ path: "verify/final/home-pristine-hallway.png" });

// 2. Direct into 3D Living Room
await p.goto(url + "/visualise#theme=japandi", { waitUntil: "domcontentloaded", timeout: 60000 });
await p.waitForSelector("canvas", { timeout: 30000 });
await p.waitForTimeout(2400);
await p.screenshot({ path: "verify/final/room-living.png" });

// 3. Switch to Kitchen
await p.getByRole("button", { name: /Kitchen/i }).first().click();
await p.waitForTimeout(1600);
await p.screenshot({ path: "verify/final/room-kitchen.png" });

// 4. Switch to Single Bedroom
await p.getByRole("button", { name: /Single Bedroom|Bedroom/i }).first().click();
await p.waitForTimeout(1600);
await p.screenshot({ path: "verify/final/room-bedroom.png" });

// 5. Switch to Dining Studio
await p.getByRole("button", { name: /Dining/i }).first().click();
await p.waitForTimeout(1600);
await p.screenshot({ path: "verify/final/room-dining.png" });

console.log(JSON.stringify({ ok: true, errorCount: errors.length, errors }));
await b.close();
