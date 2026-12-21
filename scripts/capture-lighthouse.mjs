import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import path from "node:path";
const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
for (const variant of ["baseline", "optimized"]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
  });
  await page.goto(
    pathToFileURL(
      path.resolve(`docs/measurements/lighthouse-${variant}-2.html`),
    ).href,
  );
  await page.waitForTimeout(800);
  await page.screenshot({ path: `docs/screenshots/lighthouse-${variant}.png` });
  await page.close();
}
await browser.close();
