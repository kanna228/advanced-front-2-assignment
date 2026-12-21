import type {
  Source,
  AssessedSource,
  Status,
} from "@/entities/source/model/types";
import { assess } from "@/entities/source/lib/temporal";
import { metrics } from "@/shared/lib/instrumentation";
export type Sort = "title" | "newest" | "oldest";
export function derive(
  sources: Source[],
  query: string,
  status: string,
  category: string,
  sort: Sort,
  asOf: string,
): AssessedSource[] {
  const t = performance.now();
  metrics.derivations++;
  const q = query.trim().toLocaleLowerCase();
  const rows = sources
    .map((s) => ({
      ...s,
      ...assess(s, asOf),
      ageDays: Math.max(
        0,
        Math.floor((Date.parse(asOf) - Date.parse(s.publishedAt)) / 86400000),
      ),
    }))
    .filter(
      (s) =>
        (!q ||
          `${s.title} ${s.category} ${s.owner} ${s.text}`
            .toLocaleLowerCase()
            .includes(q)) &&
        (status === "all" || s.status === status) &&
        (category === "all" || s.category === category),
    );
  rows.sort((a, b) =>
    sort === "title"
      ? a.title.localeCompare(b.title)
      : sort === "newest"
        ? b.id - a.id
        : a.id - b.id,
  );
  metrics.derivationMs += performance.now() - t;
  return rows;
}
export function summarize(rows: AssessedSource[]): Record<Status, number> {
  const counts = { current: 0, outdated: 0, uncertain: 0, not_yet_valid: 0 };
  rows.forEach((s) => counts[s.status]++);
  return counts;
}
