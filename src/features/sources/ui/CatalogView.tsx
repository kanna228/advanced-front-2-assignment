import type { ReactNode } from "react";
import {
  Search,
  Download,
  ArrowDownUp,
  ArrowRight,
  Database,
  ShieldCheck,
  TriangleAlert,
  Clock3,
  X,
} from "lucide-react";
import type { AssessedSource, Status } from "@/entities/source/model/types";
import { statusLabels } from "@/entities/source/model/types";
import type { Sort } from "../lib/derive";
import { GridHeader } from "./SourceGrid";
interface Props {
  rows: AssessedSource[];
  counts: Record<Status, number>;
  query: string;
  onQuery: (v: string) => void;
  status: string;
  onStatus: (v: string) => void;
  category: string;
  onCategory: (v: string) => void;
  sort: Sort;
  onSort: (v: Sort) => void;
  selected: AssessedSource | undefined;
  onClose: () => void;
  children: ReactNode;
}
export function CatalogView({
  rows,
  counts,
  query,
  onQuery,
  status,
  onStatus,
  category,
  onCategory,
  sort,
  onSort,
  selected,
  onClose,
  children,
}: Props) {
  const exportCsv = () => {
    const quote = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      "id,title,category,status",
      ...rows.map((s) =>
        [s.id, quote(s.title), quote(s.category), s.status].join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "chronicle-sources.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <div className="stats">
        <article>
          <span className="stat-label">
            Total sources
            <Database size={16} />
          </span>
          <strong>3,000</strong>
          <small>
            <span className="tiny-dot" />
            Across 5 collections
          </small>
        </article>
        <article>
          <span className="stat-label">
            Current evidence
            <ShieldCheck size={16} />
          </span>
          <strong>
            {counts.current.toLocaleString()}
            <em>{Math.round(counts.current / 30)}%</em>
          </strong>
          <small>Ready for context screening</small>
        </article>
        <article>
          <span className="stat-label">
            Outdated sources
            <TriangleAlert size={16} />
          </span>
          <strong>
            {counts.outdated.toLocaleString()}
            <em className="orange">Needs attention</em>
          </strong>
          <small>Expired or superseded evidence</small>
        </article>
        <article>
          <span className="stat-label">
            Awaiting review
            <Clock3 size={16} />
          </span>
          <strong>{counts.uncertain.toLocaleString()}</strong>
          <small>Review policy is 90 days</small>
        </article>
      </div>
      <div className="insight">
        <span className="insight-icon">
          <ShieldCheck size={21} />
        </span>
        <div>
          <strong>Good context starts with timely evidence.</strong>
          <p>
            Temporal rules help flag outdated sources before they reach your
            language model.
          </p>
        </div>
        <span>
          metadata-rules-v1
          <ArrowRight size={16} />
        </span>
      </div>
      <section className="catalog">
        <div className="catalog-title">
          <div>
            <h2>
              Source library <span>3,000</span>
            </h2>
            <p>Your evidence, organized and assessed against time.</p>
          </div>
          <button className="export-button" onClick={exportCsv}>
            <Download size={15} />
            Export CSV
          </button>
        </div>
        <div className="filters">
          <label className="search-box">
            <Search size={17} />
            <input
              aria-label="Search sources"
              placeholder="Search sources, owners, or keywords…"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
            {query && (
              <button onClick={() => onQuery("")} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
            <kbd>⌕</kbd>
          </label>
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => onStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {Object.entries(statusLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter collection"
            value={category}
            onChange={(e) => onCategory(e.target.value)}
          >
            <option value="all">All collections</option>
            {[
              "Research",
              "API reference",
              "Policy",
              "Engineering",
              "Product",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className="sort">
            <ArrowDownUp size={14} />
            <select
              aria-label="Sort sources"
              value={sort}
              onChange={(e) => onSort(e.target.value as Sort)}
            >
              <option value="title">Source name</option>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>
        <div
          role="table"
          aria-label="Knowledge sources"
          aria-rowcount={rows.length + 1}
        >
          <GridHeader />
          {rows.length ? (
            children
          ) : (
            <div className="empty">
              <Search size={28} />
              <h3>No matching sources</h3>
              <p>Try a different keyword, collection, or status.</p>
            </div>
          )}
        </div>
        <div className="table-footer">
          <span>
            <span className="tiny-dot" />
            {rows.length.toLocaleString()} sources match your filters
          </span>
          <span>
            {__VARIANT__ === "optimized"
              ? "Virtualized viewport"
              : "All rows rendered"}
            <span className="footer-sep">·</span> Scroll to explore
          </span>
        </div>
      </section>
      {selected && (
        <aside
          className="detail-panel"
          role="dialog"
          aria-modal="true"
          aria-label="Source details"
        >
          <button
            className="close-detail"
            onClick={onClose}
            aria-label="Close source details"
          >
            <X />
          </button>
          <p className="eyebrow">SOURCE DETAILS</p>
          <h2>{selected.title}</h2>
          <span className={`status ${selected.status}`}>
            <i />
            {statusLabels[selected.status]}
          </span>
          <p>{selected.text}</p>
          <dl>
            <dt>Collection</dt>
            <dd>{selected.category}</dd>
            <dt>Owner</dt>
            <dd>{selected.owner}</dd>
            <dt>Valid from</dt>
            <dd>{selected.validFrom}</dd>
            <dt>Valid until</dt>
            <dd>{selected.validUntil ?? "Open ended"}</dd>
            <dt>Last reviewed</dt>
            <dd>{selected.reviewedAt ?? "Not reviewed"}</dd>
          </dl>
          <h3>Assessment reason</h3>
          <p>{selected.reason}</p>
          <p className="limitation">
            This checks metadata. It does not establish the factual truth of the
            source.
          </p>
        </aside>
      )}
    </>
  );
}
