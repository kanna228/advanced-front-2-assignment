import { memo, useRef, useEffect } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { AssessedSource } from "@/entities/source/model/types";
import { MemoSourceRow, SourceRow } from "./SourceRow";
interface Props {
  rows: AssessedSource[];
  selected: number | null;
  onSelect: (id: number) => void;
}
export function GridHeader() {
  return (
    <div role="row" aria-rowindex={1} className="grid-header">
      <span role="columnheader">Source name</span>
      <span role="columnheader">Collection</span>
      <span role="columnheader">Temporal status</span>
      <span role="columnheader">Owner</span>
      <span role="columnheader">Last reviewed</span>
      <span role="columnheader" />
    </div>
  );
}
export function BaselineGrid({ rows, selected, onSelect }: Props) {
  return (
    <div className="grid-scroll" data-testid="grid-scroll">
      <div role="rowgroup">
        {rows.map((s, index) => (
          <SourceRow
            key={s.id}
            source={s}
            rowIndex={index + 2}
            selected={selected === s.id}
            onSelect={(id) => onSelect(id)}
          />
        ))}
      </div>
    </div>
  );
}
export const VirtualGrid = memo(function VirtualGrid({
  rows,
  selected,
  onSelect,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => ref.current,
    estimateSize: () => 68,
    overscan: 6,
    getItemKey: (i) => rows[i].id,
  });
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [rows]);
  return (
    <div
      ref={ref}
      className="grid-scroll"
      data-testid="grid-scroll"
      tabIndex={0}
      aria-label="Scrollable sources"
    >
      <div
        role="rowgroup"
        style={{ height: virtual.getTotalSize(), position: "relative" }}
      >
        {virtual.getVirtualItems().map((item) => (
          <div
            key={item.key}
            role="presentation"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: item.size,
              transform: `translateY(${item.start}px)`,
            }}
          >
            <MemoSourceRow
              source={rows[item.index]}
              rowIndex={item.index + 2}
              selected={selected === rows[item.index].id}
              onSelect={onSelect}
            />
          </div>
        ))}
      </div>
    </div>
  );
});
