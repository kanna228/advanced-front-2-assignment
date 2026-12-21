import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
export default defineConfig(({ mode }) => {
  const variant = mode === "baseline" ? "baseline" : "optimized";
  const profiling = process.env.REACT_PROFILING === "true";
  // Keep React production profiling separate from Vite's build-tool CPU profiler.
  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
        "@variant": fileURLToPath(
          new URL(
            variant === "baseline"
              ? "./src/app/BaselineApp.tsx"
              : "./src/app/OptimizedApp.tsx",
            import.meta.url,
          ),
        ),
        ...(profiling ? { "react-dom/client": "react-dom/profiling" } : {}),
      },
    },
    define: {
      __VARIANT__: JSON.stringify(variant),
      __PROFILING__: JSON.stringify(profiling || mode === "development"),
    },
    build: { outDir: `dist/${variant}`, manifest: true, sourcemap: true },
    server: {
      strictPort: true,
      watch: { ignored: ["**/docs/**", "**/dist/**", "**/work/**"] },
    },
    preview: { strictPort: true },
  };
});
