import { build } from "vite";
process.env.REACT_PROFILING = "true";
for (const variant of ["baseline", "optimized"])
  await build({ mode: variant, build: { outDir: `dist/profile-${variant}` } });
