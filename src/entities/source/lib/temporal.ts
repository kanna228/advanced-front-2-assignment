import type { Source, Status } from "../model/types";
export const AS_OF = "2026-12-21";
export function assess(
  s: Source,
  asOf: string,
): { status: Status; reason: string } {
  if (s.publishedAt > asOf || s.validFrom > asOf)
    return {
      status: "not_yet_valid",
      reason: "Not effective on the assessment date",
    };
  if (
    (s.validUntil && s.validUntil <= asOf) ||
    (s.supersededAt && s.supersededAt <= asOf)
  )
    return {
      status: "outdated",
      reason: "Validity ended or a newer version took effect",
    };
  if (
    !s.reviewedAt ||
    (Date.parse(asOf) - Date.parse(s.reviewedAt)) / 86400000 > 90
  )
    return {
      status: "uncertain",
      reason: "Review missing or older than the 90 day policy",
    };
  return { status: "current", reason: "Metadata passes the temporal policy" };
}
