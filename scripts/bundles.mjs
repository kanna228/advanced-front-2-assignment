import { readFile, writeFile, stat, mkdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const results = {};
for (const variant of ["baseline", "optimized"]) {
  const base = `dist/${variant}/`;
  const manifest = JSON.parse(
    await readFile(base + ".vite/manifest.json", "utf8"),
  );
  const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
  const seen = new Set();
  function visit(key) {
    if (seen.has(key)) return;
    seen.add(key);
    for (const imp of manifest[key].imports ?? []) visit(imp);
  }
  visit(entryKey);
  const files = [...seen]
    .map((k) => manifest[k].file)
    .filter((f) => f.endsWith(".js"));
  let raw = 0,
    gzip = 0;
  for (const file of files) {
    const bytes = await readFile(base + file);
    raw += bytes.length;
    gzip += gzipSync(bytes).length;
  }
  const chunks = [];
  for (const [key, item] of Object.entries(manifest))
    chunks.push({
      key,
      file: item.file,
      bytes: (await stat(base + item.file)).size,
      isEntry: !!item.isEntry,
      isDynamicEntry: !!item.isDynamicEntry,
      imports: item.imports ?? [],
      dynamicImports: item.dynamicImports ?? [],
    });
  results[variant] = {
    initialJsRawBytes: raw,
    initialJsGzipBytes: gzip,
    initialFiles: files,
    chunks,
  };
}
await mkdir("docs/measurements", { recursive: true });
await writeFile(
  "docs/measurements/bundles.json",
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
