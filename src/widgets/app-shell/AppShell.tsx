import type { ReactNode } from "react";
import {
  BookOpen,
  ChartNoAxesCombined,
  Layers3,
  Search,
  ArrowUpRight,
  PanelLeftClose,
  Clock3,
  Command,
  SlidersHorizontal,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
interface Props {
  children: ReactNode;
  tab: string;
  onTab: (tab: string) => void;
  note: string;
  onNote: (note: string) => void;
  asOf: string;
  onAsOf: (date: string) => void;
}
export function AppShell({
  children,
  tab,
  onTab,
  note,
  onNote,
  asOf,
  onAsOf,
}: Props) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <a className="brand" href="/#sources">
          <span className="brand-icon">
            <Clock3 size={24} />
          </span>
          chronicle<span className="brand-period">.</span>
        </a>
        <div className="workspace">
          <span className="workspace-icon">C</span>
          <span>
            Research workspace<small>Personal project</small>
          </span>
          <Command size={14} />
        </div>
        <p className="nav-label">WORKSPACE</p>
        <nav>
          <button
            className={tab === "sources" ? "active" : ""}
            onClick={() => onTab("sources")}
          >
            <BookOpen size={18} />
            Knowledge base<span className="nav-count">3k</span>
          </button>
          <button
            className={tab === "analytics" ? "active" : ""}
            onClick={() => onTab("analytics")}
          >
            <ChartNoAxesCombined size={18} />
            Analytics
            <ArrowUpRight size={14} />
          </button>
        </nav>
        <div className="sidebar-project">
          <p className="nav-label">RESEARCH PROJECT</p>
          <span className="project-dot" />
          Temporal RAG verification
          <p>A lightweight approach to keeping retrieved knowledge relevant.</p>
          <span className="project-tag">Master’s dissertation</span>
        </div>
        <div className="sidebar-bottom">
          <span className="avatar large">DA</span>
          <span>
            Dias Abdimanap<small>Researcher</small>
          </span>
          <PanelLeftClose size={18} />
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div>
            <Layers3 size={16} />
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>
              {tab === "sources" ? "Knowledge base" : "Analytics"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="live-dot" />
            Local demo
            <span className={`version-pill ${__VARIANT__}`}>
              {__VARIANT__ === "optimized" ? "Optimized" : "Baseline"}
            </span>
            <span className="avatar">DA</span>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <p className="eyebrow">YOUR KNOWLEDGE OBSERVATORY</p>
              <h1>
                {tab === "sources"
                  ? "A clearer view of your knowledge."
                  : "Evidence behind the overview."}
              </h1>
              <p>
                Track source validity. Surface stale evidence. Build a more
                reliable RAG context.
              </p>
            </div>
            <div className="date-picker">
              <Clock3 size={16} />
              <label>
                Assess as of
                <input
                  aria-label="Assessment date"
                  type="date"
                  value={asOf}
                  required
                  onChange={(e) => {
                    if (e.target.value) onAsOf(e.target.value);
                  }}
                />
              </label>
            </div>
          </div>
          {children}
          <footer>
            <span>
              <ShieldCheck size={14} /> Metadata screening · synthetic dataset
            </span>
            <span>
              Chronicle Studio / Assignment 02{" "}
              <span className="footer-sep">·</span> 3,000 sources
            </span>
          </footer>
          <section className="research-note">
            <label htmlFor="research-note">
              <SlidersHorizontal size={15} />
              Research note{" "}
              <small>Independent UI state for the rendering experiment</small>
            </label>
            <input
              id="research-note"
              value={note}
              onChange={(e) => onNote(e.target.value)}
              placeholder="Add a private observation…"
              maxLength={200}
            />
            <span>{note.length}/200</span>
          </section>
        </main>
      </div>
    </div>
  );
}
export { Search };
