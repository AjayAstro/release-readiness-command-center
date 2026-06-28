/**
 * Captures real screenshots from the running application for the README and
 * social preview. Start the app first (npm run build && npm run start) then run
 * `npm run screenshots`. Images are written to docs/assets.
 */
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { loadAllReleaseBundles } from "@/db/queries";

const BASE = process.env.SHOT_BASE_URL ?? "http://127.0.0.1:3100";
const OUT = resolve(process.cwd(), "docs/assets");
const EXECUTABLE = process.env.PW_EXECUTABLE; // optional override

async function main() {
  mkdirSync(OUT, { recursive: true });
  const bundles = await loadAllReleaseBundles();
  const current = bundles.find((b) => b.release.version === "2.4.0") ?? bundles[0];
  const notReady = bundles.find((b) => b.release.version === "2.5.0") ?? bundles[0];

  const browser = await chromium.launch({
    executablePath: EXECUTABLE,
    args: ["--force-color-profile=srgb"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 2,
    colorScheme: "dark",
  });
  const page = await context.newPage();

  async function shot(path: string, file: string, opts?: { fullPage?: boolean; height?: number }) {
    if (opts?.height) {
      await page.setViewportSize({ width: 1440, height: opts.height });
    } else {
      await page.setViewportSize({ width: 1440, height: 960 });
    }
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: resolve(OUT, file),
      fullPage: opts?.fullPage ?? false,
    });
    console.log(`captured ${file}`);
  }

  await shot("/", "dashboard.png", { height: 980 });
  await shot(`/releases/${current.release.id}`, "release-workspace.png", { height: 1120 });
  await shot(`/releases/${current.release.id}/risk`, "risk-review.png", { height: 1180 });
  await shot(`/releases/${current.release.id}/tests`, "test-execution.png", { height: 1080 });
  await shot(`/releases/${current.release.id}/defects`, "defect-tracking.png", { height: 980 });
  await shot(`/releases/${notReady.release.id}/summary`, "release-summary.png", {
    fullPage: true,
  });

  // Exactly 1280x640 social preview from the live dashboard hero, captured at
  // device scale 1 so the output matches the GitHub social image dimensions.
  const socialContext = await browser.newContext({
    viewport: { width: 1280, height: 640 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });
  const socialPage = await socialContext.newPage();
  await socialPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await socialPage.waitForTimeout(600);
  await socialPage.screenshot({
    path: resolve(OUT, "social-preview.png"),
    clip: { x: 0, y: 0, width: 1280, height: 640 },
  });
  await socialContext.close();
  console.log("captured social-preview.png");

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
