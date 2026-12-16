import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 640 },
  { name: "mobile-375", width: 375, height: 812 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1280", width: 1280, height: 800 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "monitor-1920", width: 1920, height: 1080 },
];

test.describe("CampusFix Core UI, i18n, Accessibility & Responsiveness", () => {
  test("Landing page renders, switches EN/HI, toggles accessibility, and passes axe WCAG AA", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toContainText("Real change.");

    // Language switch in navbar
    await page.getByRole("button", { name: /switch to hindi/i }).first().click();
    await expect(page.locator("h1")).toContainText("वास्तविक बदलाव.");

    await page.reload();
    await expect(page.locator("h1")).toContainText("वास्तविक बदलाव.");

    await page
      .getByRole("button", { name: /अंग्रेज़ी में बदलें|switch to english/i })
      .first()
      .click();
    await expect(page.locator("h1")).toContainText("Real change.");

    // Accessibility controls
    await page.getByRole("button", { name: "Accessibility controls" }).first().click();
    await page.getByRole("button", { name: "Increase text size" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-font-scale", "lg");

    await page.getByRole("button", { name: "Low-Data Mode" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-low-data", "true");

    // Axe WCAG 2.2 AA check (Light mode)
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);

    // Axe WCAG 2.2 AA check (Dark mode)
    await page.getByRole("button", { name: "Dark" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const darkResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(darkResults.violations).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`No horizontal overflow at ${vp.name} (${vp.width}px)`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/", { waitUntil: "networkidle" });
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(hasOverflow).toBe(false);
    });
  }

  test("Multipage navigation works cleanly across public routes and 404", async ({
    page,
  }) => {
    for (const path of ["/analytics", "/about", "/help", "/contact", "/privacy", "/login", "/register"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
    }

    const notFoundRes = await page.goto("/non-existent-campus-page");
    expect(notFoundRes?.status()).toBe(404);
    await expect(page.locator("h1")).toContainText("Page Not Found");
  });

  test("Landing page hides real campus issue feed from unauthenticated public visitors", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(
      page.getByText(/Campus reports are private to verified institution members/i)
    ).toBeVisible();
  });

  test("Protected routes redirect guests to login and private APIs return 401", async ({
    page,
    request,
  }) => {
    for (const protectedPath of ["/dashboard", "/report", "/explore", "/map", "/admin", "/staff"]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login/);
    }

    const issuesRes = await request.get("/api/issues");
    expect(issuesRes.status()).toBe(401);

    const exportRes = await request.get("/api/admin/export");
    expect(exportRes.status()).toBe(401);
  });
});
