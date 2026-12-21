import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("window", {});
const { assess } = await import("../entities/source/lib/temporal");
const { createSources } = await import("../mocks/seed");
const { derive, summarize } = await import("../features/sources/lib/derive");
const sources = createSources(10000);
const source = sources[5];
describe("Temporal policy", () => {
  it("accepts effective reviewed evidence", () =>
    expect(assess(source, "2026-12-21").status).toBe("current"));
  it("excludes the exact validUntil boundary", () =>
    expect(
      assess({ ...source, validUntil: "2026-12-21" }, "2026-12-21").status,
    ).toBe("outdated"));
  it("excludes a superseded source at the replacement boundary", () =>
    expect(
      assess({ ...source, supersededAt: "2026-12-21" }, "2026-12-21").status,
    ).toBe("outdated"));
  it("treats future evidence as upcoming", () =>
    expect(
      assess({ ...source, validFrom: "2027-01-01" }, "2026-12-21").status,
    ).toBe("not_yet_valid"));
  it("keeps missing review distinct from expiry", () =>
    expect(assess({ ...source, reviewedAt: null }, "2026-12-21").status).toBe(
      "uncertain",
    ));
  it("does not confuse publication age with staleness", () =>
    expect(
      assess({ ...source, publishedAt: "2010-01-01" }, "2026-12-21").status,
    ).toBe("current"));
  it("keeps the inclusive 90 day review boundary", () => {
    expect(
      assess({ ...source, reviewedAt: "2026-09-22" }, "2026-12-21").status,
    ).toBe("current");
    expect(
      assess({ ...source, reviewedAt: "2026-09-21" }, "2026-12-21").status,
    ).toBe("uncertain");
  });
});
describe("Complete dataset semantics", () => {
  it("processes 10,000 unique records with known totals", () => {
    const rows = derive(sources, "", "all", "all", "title", "2026-12-21");
    expect(rows).toHaveLength(10000);
    expect(new Set(rows.map((s) => s.id)).size).toBe(10000);
    expect(summarize(rows)).toEqual({
      current: 4000,
      outdated: 3000,
      uncertain: 2000,
      not_yet_valid: 1000,
    });
  });
  it("combines status and collection filters", () =>
    expect(
      derive(sources, "", "outdated", "Policy", "title", "2026-12-21"),
    ).toHaveLength(600));
  it("sorts without mutating the input", () => {
    const rows = derive(sources, "", "all", "all", "newest", "2026-12-21");
    expect(rows[0].id).toBe(10000);
    expect(rows[9999].id).toBe(1);
    expect(sources[0].id).toBe(1);
  });
  it("returns no result for an unknown term", () =>
    expect(
      derive(sources, "zz-no-match", "all", "all", "title", "2026-12-21"),
    ).toEqual([]));
  it("searches all records case insensitively", () =>
    expect(
      derive(sources, "RETRIEVAL", "all", "all", "title", "2026-12-21"),
    ).toHaveLength(10000));
});
