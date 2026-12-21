import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { writeFile, mkdir } from "node:fs/promises";
const chrome = await launch({
  chromePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  chromeFlags: ["--headless=new", "--no-first-run"],
});
await mkdir("docs/measurements", { recursive: true });
const samples = [];
try {
  for (let run = 0; run < 3; run++)
    for (const variant of run % 2
      ? ["optimized", "baseline"]
      : ["baseline", "optimized"]) {
      const result = await lighthouse(
        `http://127.0.0.1:${variant === "baseline" ? 4175 : 4174}`,
        {
          port: chrome.port,
          output: ["json", "html"],
          onlyCategories: ["performance"],
          logLevel: "error",
          formFactor: "desktop",
          screenEmulation: {
            mobile: false,
            width: 1440,
            height: 1100,
            deviceScaleFactor: 1,
            disabled: false,
          },
          throttlingMethod: "simulate",
          throttling: {
            rttMs: 40,
            throughputKbps: 10240,
            cpuSlowdownMultiplier: 4,
            requestLatencyMs: 0,
            downloadThroughputKbps: 0,
            uploadThroughputKbps: 0,
          },
        },
      );
      if (result.lhr.runtimeError)
        throw Error(JSON.stringify(result.lhr.runtimeError));
      await writeFile(
        `docs/measurements/lighthouse-${variant}-${run + 1}.json`,
        result.report[0],
      );
      await writeFile(
        `docs/measurements/lighthouse-${variant}-${run + 1}.html`,
        result.report[1],
      );
      const a = result.lhr.audits;
      const sample = {
        variant,
        run: run + 1,
        score: result.lhr.categories.performance.score * 100,
        fcpMs: a["first-contentful-paint"].numericValue,
        lcpMs: a["largest-contentful-paint"].numericValue,
        tbtMs: a["total-blocking-time"].numericValue,
        cls: a["cumulative-layout-shift"].numericValue,
        speedIndexMs: a["speed-index"].numericValue,
      };
      samples.push(sample);
      console.log(JSON.stringify(sample));
    }
  await writeFile(
    "docs/measurements/lighthouse-summary.json",
    JSON.stringify(
      {
        version: (
          await import("lighthouse/package.json", { with: { type: "json" } })
        ).default.version,
        samples,
      },
      null,
      2,
    ),
  );
} finally {
  await chrome.kill();
}
