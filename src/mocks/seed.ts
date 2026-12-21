import type { Source } from "@/entities/source/model/types";
export const RECORD_COUNT = 3000;
const categories = [
  "Research",
  "API reference",
  "Policy",
  "Engineering",
  "Product",
];
const subjects = [
  "Retrieval evaluation",
  "Context window policy",
  "Embedding model guide",
  "Knowledge refresh protocol",
  "Citation quality benchmark",
  "Temporal reasoning notes",
  "Source ingestion standard",
  "Document lifecycle review",
  "Evidence ranking method",
  "RAG pipeline specification",
];
const owners = ["D. Abdimanap", "M. Chen", "A. Kim", "S. Wilson", "R. Patel"];
export function createSources(count = RECORD_COUNT): Source[] {
  return Array.from({ length: count }, (_, i) => {
    const type = i % 10;
    return {
      id: i + 1,
      title: `${subjects[i % subjects.length]} ${String(Math.floor(i / 10) + 1).padStart(4, "0")}`,
      category: categories[Math.floor(i / 10) % 5],
      owner: owners[Math.floor(i / 50) % 5],
      publishedAt: "2025-01-01",
      validFrom: type === 9 ? "2027-01-01" : "2025-01-01",
      validUntil: type < 2 ? "2026-10-01" : null,
      supersededAt: type === 2 ? "2026-11-01" : null,
      reviewedAt: type === 3 ? null : type === 4 ? "2026-01-01" : "2026-12-01",
      text: `Synthetic knowledge source ${i + 1}. Versioned evidence for lightweight temporal verification in retrieval augmented generation.`,
    };
  });
}
export const SOURCES = createSources();
