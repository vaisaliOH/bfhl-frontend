import { useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "https://bfhl-backend.onrender.com/bfhl";
const SAMPLE_INPUT = "A->B, A->C, B->D, C->E, F->G";

function parseEdges(value) {
  return value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatLabel(value) {
  return String(value).replaceAll("_", " ");
}

function countNodes(tree) {
  if (!tree || typeof tree !== "object") return 0;

  return Object.entries(tree).reduce(
    (total, [, children]) => total + 1 + countNodes(children),
    0
  );
}

function TreeNode({ name, childrenMap }) {
  const entries = Object.entries(childrenMap || {});

  return (
    <li className="tree-node">
      <div className="node-pill">
        <span className="node-dot" />
        <span>{name}</span>
      </div>
      {entries.length > 0 && (
        <ul>
          {entries.map(([childName, grandChildren]) => (
            <TreeNode
              key={`${name}-${childName}`}
              name={childName}
              childrenMap={grandChildren}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function TreeView({ tree }) {
  const roots = Object.entries(tree || {});

  if (roots.length === 0) {
    return <p className="empty-copy">No hierarchy available.</p>;
  }

  return (
    <ul className="tree">
      {roots.map(([root, children]) => (
        <TreeNode key={root} name={root} childrenMap={children} />
      ))}
    </ul>
  );
}

function App() {
  const [input, setInput] = useState(SAMPLE_INPUT);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const parsedEdges = useMemo(() => parseEdges(input), [input]);
  const hierarchyCount = result?.hierarchies?.length || 0;
  const invalidCount = result?.invalid_entries?.length || 0;
  const duplicateCount = result?.duplicate_edges?.length || 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (parsedEdges.length === 0) {
      setError("Enter at least one node relationship before submitting.");
      setResult(null);
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/bfhl`, {
        data: parsedEdges,
      });
      setResult(response.data);
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.message ||
        "The API request failed. Check that the backend is running.";
      setError(message);
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="app-shell">
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">BFHL visualizer</span>
         <div className="text-center mt-6">
  <h1 className="text-3xl font-bold">
    Hierarchy Intelligence Console
  </h1>
</div>
        </div>
      
      </section>

      <section className="workspace-grid">
        <form className="input-panel" onSubmit={handleSubmit}>
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Input</span>
              <h2>Node List</h2>
            </div>
            <span className="edge-count">{parsedEdges.length} edges</span>
          </div>

          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="A->B, A->C, B->D"
            spellCheck="false"
          />

          {error && <div className="error-banner">{error}</div>}

          <div className="action-row">
            <button className="secondary-button" type="button" onClick={() => setInput(SAMPLE_INPUT)}>
              Load Sample
            </button>
            <button className="primary-button" type="submit" disabled={isLoading}>
              {isLoading ? "Analyzing..." : "Submit to /bfhl"}
            </button>
          </div>
        </form>

        <section className="summary-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Response</span>
              <h2>Summary</h2>
            </div>
          </div>

          <div className="metric-grid">
            <article className="metric-card">
              <span>Total Trees</span>
              <strong>{result?.summary?.total_trees ?? 0}</strong>
            </article>
            <article className="metric-card">
              <span>Total Cycles</span>
              <strong>{result?.summary?.total_cycles ?? 0}</strong>
            </article>
            <article className="metric-card">
              <span>Largest Root</span>
              <strong>{result?.summary?.largest_tree_root || "--"}</strong>
            </article>
            <article className="metric-card">
              <span>Hierarchies</span>
              <strong>{hierarchyCount}</strong>
            </article>
          </div>

          <div className="status-grid">
            <div>
              <span>Invalid</span>
              <strong>{invalidCount}</strong>
            </div>
            <div>
              <span>Duplicates</span>
              <strong>{duplicateCount}</strong>
            </div>
          </div>
        </section>
      </section>

      <section className="results-section">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Tree view</span>
            <h2>Hierarchy Output</h2>
          </div>
        </div>

        {result ? (
          <div className="hierarchy-grid">
            {result.hierarchies?.map((hierarchy) => {
              const nodeTotal = countNodes(hierarchy.tree);

              return (
                <article className="hierarchy-card" key={hierarchy.root}>
                  <div className="card-title-row">
                    <div>
                      <span className="root-label">Root</span>
                      <h3>{hierarchy.root}</h3>
                    </div>
                    <span className={hierarchy.has_cycle ? "cycle-badge" : "ok-badge"}>
                      {hierarchy.has_cycle ? "Cycle" : `Depth ${hierarchy.depth}`}
                    </span>
                  </div>
                  <div className="mini-stats">
                    <span>{nodeTotal} nodes</span>
                    <span>{hierarchy.has_cycle ? "Needs review" : "Valid tree"}</span>
                  </div>
                  <TreeView tree={hierarchy.tree} />
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <strong>Ready for your API response</strong>
            <span>Submit a node list to render hierarchy cards here.</span>
          </div>
        )}
      </section>

      {result && (
        <section className="details-grid">
          <article className="detail-panel">
            <h2>Invalid Entries</h2>
            <div className="chip-list">
              {result.invalid_entries?.length ? (
                result.invalid_entries.map((entry, index) => (
                  <span className="warning-chip" key={`${entry}-${index}`}>
                    {String(entry)}
                  </span>
                ))
              ) : (
                <span className="success-chip">None</span>
              )}
            </div>
          </article>

          <article className="detail-panel">
            <h2>Duplicate Edges</h2>
            <div className="chip-list">
              {result.duplicate_edges?.length ? (
                result.duplicate_edges.map((entry) => (
                  <span className="warning-chip" key={entry}>
                    {entry}
                  </span>
                ))
              ) : (
                <span className="success-chip">None</span>
              )}
            </div>
          </article>

          <article className="detail-panel raw-panel">
            <h2>Structured JSON</h2>
            <dl>
              {Object.entries(result.summary || {}).map(([key, value]) => (
                <div key={key}>
                  <dt>{formatLabel(key)}</dt>
                  <dd>{String(value || "--")}</dd>
                </div>
              ))}
            </dl>
          </article>
        </section>
      )}
    </main>
  );
}

export default App;
