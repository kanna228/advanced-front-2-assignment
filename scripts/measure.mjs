import { chromium } from "playwright";
import { writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import assert from "node:assert/strict";
let browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
await mkdir("docs/measurements", { recursive: true });
await mkdir("docs/screenshots", { recursive: true });
const samples = [],
  errors = [];
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
try {
  for (let round = 0; round < 5; round++)
    for (const variant of round % 2
      ? ["optimized", "baseline"]
      : ["baseline", "optimized"]) {
      console.log("Starting", round + 1, variant);
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1100 },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(180000);
      page.on("pageerror", (e) => errors.push(String(e)));
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await cdp.send("Performance.enable");
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      const start = performance.now();
      await page.goto(
        `http://127.0.0.1:${variant === "baseline" ? 4275 : 4274}`,
        { waitUntil: "networkidle", timeout: 120000 },
      );
      await page.locator("[data-row-id]").first().waitFor({ timeout: 120000 });
      console.log("Ready", variant);
      const readyMs = performance.now() - start;
      const mount = await page.evaluate(() => ({
        rows: document.querySelectorAll("[data-row-id]").length,
        nodes: document.getElementsByTagName("*").length,
        root: window.__chronicle.commits
          .filter((c) => c.id === "Root" && c.phase === "mount")
          .reduce((a, b) => a + b.actualDuration, 0),
      }));
      console.log("Mounted", variant, mount);
      assert.equal(
        (await page.locator(".version-pill").innerText()).toLowerCase(),
        variant,
        "Wrong build variant on this port",
      );
      assert.ok(
        mount.root > 0,
        "React production profiling must be enabled; run npm run build:profile",
      );
      assert.ok(
        variant === "baseline"
          ? mount.rows === 3000
          : mount.rows > 0 && mount.rows < 30,
        "Unexpected rendered dataset or missing virtualization",
      );
      assert.equal(
        await page.locator('[role="table"]').getAttribute("aria-rowcount"),
        "3001",
      );
      await page.evaluate(() => window.__chronicle.reset());
      await page.locator("#research-note").fill("Measured observation");
      await page.waitForTimeout(100);
      console.log("Note updated", variant);
      const note = await page.evaluate(() => ({
        rows: window.__chronicle.rowRenders,
        derivations: window.__chronicle.derivations,
        reactMs: window.__chronicle.commits
          .filter((c) => c.id === "Root")
          .reduce((a, b) => a + b.actualDuration, 0),
      }));
      await page.evaluate(() => window.__chronicle.reset());
      await page.locator("[data-row-id] .check").first().click();
      await page.waitForTimeout(80);
      console.log("Selected", variant);
      const selection = await page.evaluate(() => ({
        rows: window.__chronicle.rowRenders,
        derivations: window.__chronicle.derivations,
        reactMs: window.__chronicle.commits
          .filter((c) => c.id === "Root")
          .reduce((a, b) => a + b.actualDuration, 0),
      }));
      await page.getByLabel("Close source details").click();
      await page.evaluate(() => window.__chronicle.reset());
      await page
        .getByLabel("Search sources", { exact: true })
        .fill("benchmark");
      await page.waitForTimeout(100);
      const filter = await page.evaluate(() => ({
        rows: window.__chronicle.rowRenders,
        derivations: window.__chronicle.derivations,
        reactMs: window.__chronicle.commits
          .filter((c) => c.id === "Root")
          .reduce((a, b) => a + b.actualDuration, 0),
        count: document
          .querySelector('[role="table"]')
          .getAttribute("aria-rowcount"),
      }));
      const perf = await cdp.send("Performance.getMetrics");
      const heapBytes = perf.metrics.find(
        (m) => m.name === "JSHeapUsedSize",
      ).value;
      const sample = {
        round: round + 1,
        variant,
        readyMs,
        mount,
        note,
        selection,
        filter,
        heapBytes,
      };
      samples.push(sample);
      console.log(JSON.stringify(sample));
      await writeFile(
        "docs/measurements/rendering-partial.json",
        JSON.stringify(samples, null, 2),
      );
      await context.close();
      await browser.close();
      browser = await chromium.launch({
        executablePath:
          process.env.CHROME_PATH ??
          "C:/Program Files/Google/Chrome/Application/chrome.exe",
        headless: true,
      });
    }
  const summary = {};
  for (const variant of ["baseline", "optimized"]) {
    const s = samples.filter((s) => s.variant === variant);
    summary[variant] = {
      mountedRows: median(s.map((s) => s.mount.rows)),
      domNodes: median(s.map((s) => s.mount.nodes)),
      mountReactMs: median(s.map((s) => s.mount.root)),
      noteReactMs: median(s.map((s) => s.note.reactMs)),
      noteRowRenders: median(s.map((s) => s.note.rows)),
      noteDerivations: median(s.map((s) => s.note.derivations)),
      selectionRowRenders: median(s.map((s) => s.selection.rows)),
      filterReactMs: median(s.map((s) => s.filter.reactMs)),
      heapBytes: median(s.map((s) => s.heapBytes)),
      readyMs: median(s.map((s) => s.readyMs)),
    };
  }
  await writeFile(
    "docs/measurements/rendering.json",
    JSON.stringify(
      {
        environment: {
          timestamp: new Date().toISOString(),
          browser: browser.version(),
          os: `${os.type()} ${os.release()}`,
          cpu: os.cpus()[0].model,
          logicalCpus: os.cpus().length,
          totalMemoryGB: os.totalmem() / 1024 ** 3,
          viewport: "1440x1100",
          cpuSlowdown: 4,
          runs: 5,
          build: "production profiling",
          cache: "disabled, fresh context per run",
          readyMsCaveat:
            "Includes Playwright and networkidle overhead; not a web vital.",
        },
        summary,
        samples,
        errors,
      },
      null,
      2,
    ),
  );
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
