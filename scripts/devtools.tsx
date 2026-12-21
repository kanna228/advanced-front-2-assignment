import { createRoot } from "react-dom/client";
import { initialize as backend, activate } from "react-devtools-inline/backend";
import {
  initialize as frontend,
  createBridge,
  createStore,
} from "react-devtools-inline/frontend";
const iframe = document.querySelector("iframe")!;
const target = iframe.contentWindow!;
// document.open clears listeners. Complete it before installing the backend.
target.document.open();
target.document.write(
  '<!doctype html><html><head><meta charset="UTF-8"/><link rel="stylesheet" href="/src/app/styles/global.css"/></head><body><div id="root"></div></body></html>',
);
target.document.close();
backend(target);
const bridge = createBridge(target);
const store = createStore(bridge);
const DevTools = frontend(target, { bridge, store });
Object.assign(window, { devtoolsStore: store, devtoolsBridge: bridge });
createRoot(document.getElementById("tools")!).render(
  <DevTools defaultTab="profiler" />,
);
activate(target);
const script = target.document.createElement("script");
script.type = "module";
script.textContent =
  'import RefreshRuntime from "/@react-refresh";RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;import("/src/main.tsx");';
target.document.body.appendChild(script);
