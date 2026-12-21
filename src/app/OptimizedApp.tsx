import {
  Profiler,
  useState,
  useEffect,
  useMemo,
  useCallback,
  lazy,
  Suspense,
} from "react";
import { SOURCES } from "@/mocks/seed";
import { AS_OF } from "@/entities/source/lib/temporal";
import { derive, summarize, type Sort } from "@/features/sources/lib/derive";
import { VirtualGrid } from "@/features/sources/ui/SourceGrid";
import { CatalogView } from "@/features/sources/ui/CatalogView";
import { AppShell } from "@/widgets/app-shell/AppShell";
import { ErrorBoundary } from "@/shared/ui/ErrorBoundary";
import { onRender } from "@/shared/lib/instrumentation";
const AnalyticsPage = lazy(
  () => import("@/features/analytics/ui/AnalyticsPage"),
);
export default function App() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("title");
  const [asOf, setAsOf] = useState(AS_OF);
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [tab, setTab] = useState(
    window.location.hash === "#analytics" ? "analytics" : "sources",
  );
  useEffect(() => {
    const change = () =>
      setTab(window.location.hash === "#analytics" ? "analytics" : "sources");
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const changeTab = (value: string) => {
    window.location.hash = value;
    setTab(value);
  };
  const rows = useMemo(
    () => derive(SOURCES, query, status, category, sort, asOf),
    [query, status, category, sort, asOf],
  );
  const counts = useMemo(
    () => summarize(derive(SOURCES, "", "all", "all", "title", asOf)),
    [asOf],
  );
  const onSelect = useCallback(
    (id: number) => setSelected((prev) => (prev === id ? null : id)),
    [],
  );
  return (
    <Profiler id="ChronicleApp" onRender={onRender}>
      <AppShell
        tab={tab}
        onTab={changeTab}
        note={note}
        onNote={setNote}
        asOf={asOf}
        onAsOf={setAsOf}
      >
        <ErrorBoundary>
          {tab === "analytics" ? (
            <Suspense
              fallback={
                <div className="loading" role="status">
                  Loading analytics module…
                </div>
              }
            >
              <AnalyticsPage asOf={asOf} />
            </Suspense>
          ) : (
            <Profiler id="Catalog" onRender={onRender}>
              <CatalogView
                rows={rows}
                counts={counts}
                query={query}
                onQuery={setQuery}
                status={status}
                onStatus={setStatus}
                category={category}
                onCategory={setCategory}
                sort={sort}
                onSort={setSort}
                selected={rows.find((s) => s.id === selected)}
                onClose={() => setSelected(null)}
              >
                <VirtualGrid
                  rows={rows}
                  selected={selected}
                  onSelect={onSelect}
                />
              </CatalogView>
            </Profiler>
          )}
        </ErrorBoundary>
      </AppShell>
    </Profiler>
  );
}
