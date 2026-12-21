import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
for (const variant of ["baseline", "optimized"]) {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 1050 },
  });
  page.setDefaultTimeout(120000);
  await page.goto(
    `http://127.0.0.1:${variant === "baseline" ? 5175 : 5174}/scripts/devtools.html`,
    { waitUntil: "networkidle" },
  );
  await page.frameLocator("#target").locator("[data-row-id]").first().waitFor();
  await page.waitForFunction(() => window.devtoolsStore?.profilerStore != null);
  await page.evaluate(() =>
    window.devtoolsStore.profilerStore.startProfiling(),
  );
  await page.waitForTimeout(150);
  await page
    .frameLocator("#target")
    .locator("#research-note")
    .fill("React DevTools recorded observation");
  await page.waitForTimeout(300);
  await page.evaluate(() => window.devtoolsStore.profilerStore.stopProfiling());
  await page.waitForTimeout(1200);
  console.log(
    variant,
    (await page.locator("#tools").innerText()).slice(0, 1800),
  );
  await page
    .locator("#tools")
    .screenshot({ path: `docs/screenshots/react-profiler-${variant}.png` });
  // React DevTools 7 uses export format v5; verified by importing it back below.
  const exported = await page.evaluate(() => {
    const data = window.devtoolsStore.profilerStore.profilingData;
    if (data.timelineData.length)
      throw new Error(
        "Unexpected timeline data; update the exporter before dropping it.",
      );
    return {
      version: 5,
      timelineData: [],
      dataForRoots: [...data.dataForRoots.values()].map((root) => ({
        displayName: root.displayName,
        rootID: root.rootID,
        operations: root.operations,
        snapshots: [...root.snapshots],
        initialTreeBaseDurations: [...root.initialTreeBaseDurations],
        commitData: root.commitData.map((c) => ({
          ...c,
          changeDescriptions: c.changeDescriptions
            ? [...c.changeDescriptions]
            : null,
          fiberActualDurations: [...c.fiberActualDurations],
          fiberSelfDurations: [...c.fiberSelfDurations],
        })),
      })),
    };
  });
  const profilePath = `docs/measurements/react-devtools-${variant}.json`;
  await writeFile(profilePath, JSON.stringify(exported, null, 2));
  await page.locator('#tools input[type="file"]').setInputFiles(profilePath);
  await page.waitForTimeout(300);
  if ((await page.locator("#tools").innerText()).includes("Import failed"))
    throw new Error("DevTools export did not round trip");
  console.log("Verified importable DevTools profile", variant);
  await page.close();
}
await browser.close();
