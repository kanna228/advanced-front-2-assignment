import { createRoot } from "react-dom/client";
import App from "@variant";
import { Profiler } from "react";
import { onRender } from "@/shared/lib/instrumentation";
import "./app/styles/global.css";
createRoot(document.getElementById("root")!).render(
  <Profiler id="Root" onRender={onRender}>
    <App />
  </Profiler>,
);
