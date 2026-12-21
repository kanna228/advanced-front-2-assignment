import { preview } from "vite";
for (const [variant, port] of [
  ["baseline", 4175],
  ["optimized", 4174],
  ["profile-baseline", 4275],
  ["profile-optimized", 4274],
]) {
  await preview({
    configFile: false,
    build: { outDir: `dist/${variant}` },
    preview: { host: "127.0.0.1", port, strictPort: true },
  });
  console.log(`${variant}: http://127.0.0.1:${port}`);
}
