import { memo } from "react";
import { FileText, ArrowUpRight } from "lucide-react";
import {
  statusLabels,
  type AssessedSource,
} from "@/entities/source/model/types";
import { metrics } from "@/shared/lib/instrumentation";
export interface RowProps {
  source: AssessedSource;
  selected: boolean;
  onSelect: (id: number) => void;
  rowIndex: number;
}
export function SourceRow({
  source: s,
  selected,
  onSelect,
  rowIndex,
}: RowProps) {
  /* Diagnostic counter; never drives state. */
  // eslint-disable-next-line react-hooks/immutability
  metrics.rowRenders++;
  return (
    <div
      role="row"
      aria-rowindex={rowIndex}
      className={`source-row ${selected ? "selected" : ""}`}
      data-row-id={s.id}
    >
      <div role="cell" className="source-name">
        <button
          className="check"
          aria-label={`Select ${s.title}`}
          aria-pressed={selected}
          onClick={() => onSelect(s.id)}
        >
          {selected ? "✓" : ""}
        </button>
        <span className="doc-icon">
          <FileText size={17} />
        </span>
        <span>
          <strong>{s.title}</strong>
          <small>
            SRC-{String(s.id).padStart(5, "0")} · v{1 + (s.id % 4)}.0
          </small>
        </span>
      </div>
      <div role="cell">
        <span className="category-tag">{s.category}</span>
      </div>
      <div role="cell">
        <span className={`status ${s.status}`}>
          <i />
          {statusLabels[s.status]}
        </span>
      </div>
      <div role="cell" className="owner-cell">
        <span className="avatar">{s.owner.slice(0, 1)}</span>
        {s.owner}
      </div>
      <div role="cell" className="date-cell">
        {s.reviewedAt ?? "Never reviewed"}
      </div>
      <div role="cell">
        <button
          className="icon-button"
          onClick={() => onSelect(s.id)}
          aria-label={`Inspect ${s.title}`}
        >
          <ArrowUpRight size={17} />
        </button>
      </div>
    </div>
  );
}
export const MemoSourceRow = memo(SourceRow);
