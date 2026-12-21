import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Foundation smoke, SEO, security & a11y tests (TESTING.md §6–§7)", () => {
  test("Home renders without three.js, has security headers, and passes axe", async ({ page }) => {
    const loadedUrls: string[] = [];
    page.on("request", (req) => loadedUrls.push(req.url()));

    const response = await page.goto("/");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "We design the feeling of home.",
    );

    const hasThree = loadedUrls.some((u) => u.includes("three"));
    expect(hasThree).toBe(false);

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
  });

  test("Visualise renders theme picker, crawlable copy, and passes axe", async ({ page }) => {
    await page.goto("/visualise");
    await expect(page.getByRole("heading", { name: "Choose a theme to begin" })).toBeVisible();
    await expect(page.getByText(/Abuja Living Room/i)).toBeVisible();

    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
  });

  test("Shared design and admin routes carry noindex", async ({ page }) => {
    await page.goto("/d/demo");
    const dRobots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(dRobots).toContain("noindex");

    await page.goto("/admin");
    const adminRobots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(adminRobots).toContain("noindex");
  });
});
