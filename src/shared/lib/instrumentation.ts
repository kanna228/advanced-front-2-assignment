import type { ProfilerOnRenderCallback } from "react";
interface Commit {
  id: string;
  phase: string;
  actualDuration: number;
  baseDuration: number;
  startTime: number;
  commitTime: number;
}
export const metrics = {
  rowRenders: 0,
  derivations: 0,
  derivationMs: 0,
  commits: [] as Commit[],
  reset() {
    this.rowRenders = 0;
    this.derivations = 0;
    this.derivationMs = 0;
    this.commits = [];
  },
};
export const onRender: ProfilerOnRenderCallback = (
  id,
  phase,
  actualDuration,
  baseDuration,
  startTime,
  commitTime,
) => {
  metrics.commits.push({
    id,
    phase,
    actualDuration,
    baseDuration,
    startTime,
    commitTime,
  });
  if (metrics.commits.length > 500) metrics.commits.shift();
};
declare global {
  interface Window {
    __chronicle: typeof metrics;
  }
}
window.__chronicle = metrics;
