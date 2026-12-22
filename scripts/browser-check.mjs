import { chromium } from "playwright";
import { writeFile, mkdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
await mkdir("work", { recursive: true });
await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const results = [];
const errors = [];
for (const variant of ["baseline", "optimized"]) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
    acceptDownloads: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  page.on("pageerror", (e) => errors.push(String(e)));
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(`http://127.0.0.1:${variant === "baseline" ? 4175 : 4174}`, {
    waitUntil: "networkidle",
  });
  await page.locator("[data-row-id]").first().waitFor();
  assert.equal(
    await page.locator("[role=table]").getAttribute("aria-rowcount"),
    "3001",
  );
  assert.equal(
    await page.locator("[data-row-id]").count(),
    variant === "baseline" ? 3000 : 12,
  );
  assert.equal(
    await page.locator("[data-row-id]").first().getAttribute("aria-rowindex"),
    "2",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `docs/screenshots/${variant}-catalog.png`,
    fullPage: true,
  });
  await page.getByLabel("Search sources", { exact: true }).fill("benchmark");
  assert.equal(
    await page.locator("[role=table]").getAttribute("aria-rowcount"),
    "301",
  );
  await page.getByLabel("Clear search").click();
  await page.getByLabel("Filter status").selectOption("current");
  assert.equal(
    await page.locator("[role=table]").getAttribute("aria-rowcount"),
    "1201",
  );
  await page.getByLabel("Filter collection").selectOption("Policy");
  assert.equal(
    await page.locator("[role=table]").getAttribute("aria-rowcount"),
    "241",
  );
  await page.getByLabel("Filter status").selectOption("all");
  await page.getByLabel("Filter collection").selectOption("all");
  await page.getByLabel("Sort sources").selectOption("newest");
  assert.equal(
    await page.locator("[data-row-id]").first().getAttribute("data-row-id"),
    "3000",
  );
  await page
    .locator("[data-testid=grid-scroll]")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.waitForTimeout(150);
  assert.equal(
    await page.locator("[data-row-id]").last().getAttribute("data-row-id"),
    "1",
  );
  assert.equal(
    await page.locator("[data-row-id]").last().getAttribute("aria-rowindex"),
    "3001",
  );
  await page.getByLabel("Sort sources").selectOption("oldest");
  await page
    .locator("[data-testid=grid-scroll]")
    .evaluate((el) => (el.scrollTop = 0));
  await page.waitForTimeout(100);
  await page.locator("[data-row-id] .check").first().click();
  await page.getByRole("dialog").waitFor();
  assert.equal(
    await page
      .locator("dialog")
      .evaluate(
        (el) => el.matches(":modal") && el.contains(document.activeElement),
      ),
    true,
  );
  await page.locator("#research-note").evaluate((el) => el.focus());
  assert.equal(
    await page
      .locator("dialog")
      .evaluate((el) => el.contains(document.activeElement)),
    true,
  );
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  assert.equal(
    await page
      .locator("[data-row-id] .check")
      .first()
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page.locator("[data-row-id] .check").first().click();
  await page.getByRole("dialog").waitFor();
  await page.getByLabel("Close source details").click();
  assert.equal(
    await page
      .locator("[data-row-id] .check")
      .first()
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page.getByLabel("Search sources", { exact: true }).fill("zz-no-match");
  assert.equal(
    await page.getByText("No matching sources", { exact: true }).count(),
    1,
  );
  await page.getByLabel("Clear search").click();
  await page.getByLabel("Filter collection").selectOption("Product");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloadEvent;
  await download.saveAs(`work/${variant}-export.csv`);
  const csv = await readFile(`work/${variant}-export.csv`, "utf8");
  assert.equal(csv.trim().split("\n").length, 601);
  await page.getByLabel("Filter collection").selectOption("all");
  await page.getByLabel("Sort sources").selectOption("title");
  const before = [...requests].filter((x) => x.endsWith(".js"));
  assert.equal(
    before.some((x) => x.includes("AnalyticsPage")),
    false,
  );
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await page.locator(".recharts-wrapper").first().waitFor();
  await page.waitForTimeout(500);
  const after = [...requests].filter((x) => x.endsWith(".js"));
  assert.equal(
    after.some((x) => x.includes("AnalyticsPage")),
    variant === "optimized",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `docs/screenshots/${variant}-analytics.png`,
    fullPage: true,
  });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator(".recharts-wrapper").count(), 2);
  await page
    .getByRole("button", { name: "Knowledge base", exact: false })
    .click();
  await page.getByLabel("Assessment date").fill("2027-01-02");
  const summary = () =>
    page
      .locator(".stats article strong")
      .evaluateAll((nodes) =>
        nodes.map((el) =>
          Number(el.childNodes[0].textContent.replace(/\D/g, "")),
        ),
      );
  assert.deepEqual(await summary(), [3000, 1500, 900, 600]);
  await page.getByLabel("Assessment date").fill("");
  assert.equal(
    await page.getByLabel("Assessment date").inputValue(),
    "2027-01-02",
  );
  assert.deepEqual(await summary(), [3000, 1500, 900, 600]);
  results.push({
    variant,
    checks: [
      "3000 records",
      "keyword filter",
      "status filter",
      "combined collection filter",
      "sort",
      "scroll to last record",
      "selection details",
      "native modal focus, Escape and return focus",
      "logical row indices after virtual scrolling",
      "empty state",
      "full CSV export: 600 records",
      "analytics hash reload",
      "future assessment date totals: 3000/1500/900/600",
      "empty date rejected, totals preserved",
    ],
    initialJsRequests: before,
    requestsAfterAnalytics: after,
  });
  await context.close();
}
// Mobile: horizontal scrolling is contained in the table, not the entire screen.
const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
});
await mobile.goto("http://127.0.0.1:4174", { waitUntil: "networkidle" });
await mobile.screenshot({
  path: "docs/screenshots/mobile.png",
  fullPage: true,
});
assert.equal(
  await mobile.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  ),
  true,
);
await mobile.close();
await writeFile(
  "docs/measurements/browser-checks.json",
  JSON.stringify(
    { results, errors, mobile: "390x844, no document horizontal overflow" },
    null,
    2,
  ),
);
// Separate diagnostic trace with no contribution to numeric repetitions.
for (const variant of ["baseline", "optimized"]) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  await page.goto(`http://127.0.0.1:${variant === "baseline" ? 4275 : 4274}`, {
    waitUntil: "networkidle",
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Tracing.start", {
    categories: "devtools.timeline,v8,blink.user_timing",
    transferMode: "ReturnAsStream",
  });
  await page.locator("#research-note").fill("Separate Chrome trace");
  await page.waitForTimeout(100);
  const done = new Promise((resolve) =>
    cdp.once("Tracing.tracingComplete", resolve),
  );
  await cdp.send("Tracing.end");
  const { stream } = await done;
  let trace = "";
  while (true) {
    const part = await cdp.send("IO.read", { handle: stream });
    trace += part.data;
    if (part.eof) break;
  }
  await cdp.send("IO.close", { handle: stream });
  await writeFile(
    `docs/measurements/${variant}-chrome-trace.json.gz`,
    gzipSync(trace),
  );
  await context.close();
}
const proof = results.find((r) => r.variant === "optimized");
const proofPage = await browser.newPage({
  viewport: { width: 1440, height: 620 },
});
await proofPage.setContent(
  `<html><head><style>body{margin:0;background:#f7f8f5;color:#26372d;font:18px 'Segoe UI',sans-serif;padding:35px 50px}h1{font-size:26px}p{color:#81916e;font-size:15px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:30px}section{border:1px solid #dae2d1;background:#fff;border-radius:12px;padding:25px}h2{font-size:20px}code{font-size:13px}li{line-height:2.2}strong{color:#618149}.foot{font-size:13px;color:#88947a;margin-top:30px}</style></head><body><p>CHRONICLE STUDIO · PRODUCTION NETWORK EVIDENCE</p><h1>Analytics is requested only when it is opened</h1><div class="cols"><section><h2>01 Initial source library</h2><ul>${proof.initialJsRequests.map((u) => `<li><code>${u.split("/").at(-1)}</code></li>`).join("")}</ul><p>AnalyticsPage request: <strong>absent</strong></p></section><section><h2>02 After clicking Analytics</h2><ul>${proof.requestsAfterAnalytics.map((u) => `<li><code>${u.split("/").at(-1)}</code></li>`).join("")}</ul><p>AnalyticsPage request: <strong>present</strong></p></section></div><p class="foot">Captured from real Playwright request events. Full URLs and assertions: docs/measurements/browser-checks.json.<br>This evidence view summarizes captured requests; it is not a screenshot of the Chrome Network panel.</p></body></html>`,
);
await proofPage.screenshot({ path: "docs/screenshots/network-lazy.png" });
await browser.close();
assert.equal(errors.length, 0);
console.log(
  "Browser checks passed for both variants and mobile. Separate Chrome traces saved.",
);
