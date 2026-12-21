export type Status = "current" | "outdated" | "uncertain" | "not_yet_valid";
export interface Source {
  id: number;
  title: string;
  category: string;
  owner: string;
  publishedAt: string;
  validFrom: string;
  validUntil: string | null;
  reviewedAt: string | null;
  supersededAt: string | null;
  text: string;
}
export interface AssessedSource extends Source {
  status: Status;
  reason: string;
  ageDays: number;
}
export const statusLabels: Record<Status, string> = {
  current: "Current",
  outdated: "Outdated",
  uncertain: "Needs review",
  not_yet_valid: "Upcoming",
};
