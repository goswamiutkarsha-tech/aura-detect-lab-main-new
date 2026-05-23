import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";
import { useEffect, useMemo, useState } from "react";
import type { AnalysisResult } from "@/lib/truthlens";
import { getResult } from "@/lib/storage";
import { LayeredViewer } from "@/components/truthlens/forensic/LayeredViewer";
import { DerivedStrip } from "@/components/truthlens/forensic/DerivedStrip";
import { ScoreRadial } from "@/components/truthlens/forensic/ScoreRadial";
import type { DerivedKey } from "@/lib/imageProcessing";
import { AlertTriangle, ArrowLeft, CheckCircle2, Download, Layers, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/results/$id")({
  head: () => ({ meta: [{ title: "Forensic report — TruthLens AI" }] }),
  component: ResultsPage,
});

type LoadState = "loading" | "ready" | "missing" | "error";

function ResultsPage() {
  const { id } = useParams({ from: "/results/$id" });
  const [state, setState] = useState<LoadState>("loading");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [active, setActive] = useState<DerivedKey>("original");
  const [overlay, setOverlay] = useState<DerivedKey | null>("heatmap");
  const [focusSignal, setFocusSignal] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setState("loading");
    getResult(id)
      .then((r) => {
        if (!alive) return;
        if (!r) { setState("missing"); return; }
        setResult(r);
        setState("ready");
      })
      .catch(() => alive && setState("error"));
    return () => { alive = false; };
  }, [id]);

  const derived = result?.derivedImages;
  const baseUrl = derived?.[active] ?? result?.imageUrl ?? "";
  const overlayUrl = overlay && derived ? derived[overlay] : undefined;

  const focusedRegion = useMemo(() => {
    if (!result || !focusSignal) return null;
    const sig = result.signals.find((s) => s.id === focusSignal);
    if (!sig || sig.regionIndex == null) return null;
    const r = result.regions[sig.regionIndex];
    return r ?? null;
  }, [result, focusSignal]);

  // ----- Loading / missing / error states -----
  if (state === "loading") return <Shell><Skeleton /></Shell>;
  if (state === "missing") {
    return (
      <Shell>
        <div className="glass rounded-xl p-10 text-center max-w-md mx-auto">
          <ShieldAlert className="h-10 w-10 mx-auto text-warning" />
          <p className="mt-4 text-muted-foreground">No report found for this ID.</p>
          <Link to="/analyze" className="mt-4 inline-block text-primary hover:underline">Run a new scan →</Link>
        </div>
      </Shell>
    );
  }
  if (state === "error" || !result) {
    return (
      <Shell>
        <div className="glass rounded-xl p-10 text-center max-w-md mx-auto">
          <AlertTriangle className="h-10 w-10 mx-auto text-destructive" />
          <p className="mt-4">Failed to load report from local storage.</p>
        </div>
      </Shell>
    );
  }

  const verdictMeta = {
    "authentic":     { label: "Likely Authentic",        cls: "text-success border-success/40 bg-success/10",       Icon: CheckCircle2 },
    "suspicious":    { label: "Suspicious — Review",     cls: "text-warning border-warning/40 bg-warning/10",        Icon: AlertTriangle },
    "manipulated":   { label: "Manipulation Detected",   cls: "text-destructive border-destructive/40 bg-destructive/10", Icon: AlertTriangle },
    "ai-generated":  { label: "AI-Generated",            cls: "text-accent border-accent/40 bg-accent/10",          Icon: AlertTriangle },
  }[result.verdict];

  return (
    <Shell>
      {/* Header strip */}
      <Link to="/analyze" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Scan another
      </Link>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-widest text-primary mb-1.5">Forensic workspace</p>
          <h1 className="text-2xl md:text-3xl font-semibold truncate max-w-[640px]">{result.fileName}</h1>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            ID {result.id.slice(0, 8)} · {new Date(result.createdAt).toLocaleString()}
          </p>
        </div>
        <div className={`px-3.5 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 ${verdictMeta.cls}`}>
          <verdictMeta.Icon className="h-3.5 w-3.5" />
          {verdictMeta.label}
        </div>
      </div>

      {/* Workspace grid: 70/30 */}
      <div className="mt-6 grid lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-5">
        {/* LEFT — image stage */}
        <section className="min-w-0">
          <LayeredViewer
            baseUrl={baseUrl}
            overlayUrl={overlay ? overlayUrl : null}
            overlayLabel={overlay ?? undefined}
            activeKey={active}
            highlight={focusedRegion}
          />

          {/* Overlay toggles */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Overlay
            </span>
            {(["heatmap", "regions", "edges"] as DerivedKey[]).map((k) => {
              const isOn = overlay === k;
              const sameAsBase = active === k;
              return (
                <button
                  key={k}
                  onClick={() => setOverlay(isOn ? null : k)}
                  disabled={sameAsBase}
                  className={`text-[11px] font-mono px-2.5 py-1 rounded-md border transition ${
                    isOn ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground hover:text-foreground"
                  } ${sameAsBase ? "opacity-40 cursor-not-allowed" : ""}`}
                  title={sameAsBase ? "Currently the primary layer" : ""}
                >
                  {k}
                </button>
              );
            })}
            <button
              onClick={() => setOverlay(null)}
              className="ml-auto text-[11px] text-muted-foreground hover:text-foreground"
            >Clear overlay</button>
          </div>

          <DerivedStrip
            derived={derived}
            active={active}
            onSelect={(k) => { setActive(k); if (overlay === k) setOverlay(null); }}
          />
        </section>

        {/* RIGHT — insights */}
        <aside className="space-y-4 min-w-0">
          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4">Scores</h2>
            <div className="space-y-5">
              <ScoreRadial label="Authenticity" value={result.authenticity} />
              <ScoreRadial label="AI generation probability" value={result.aiGenerated} inverse />
              <ScoreRadial label="Manipulation probability" value={result.manipulation} inverse />
            </div>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-3 flex items-center justify-between">
              Signal breakdown
              <span className="text-[10px] font-mono text-muted-foreground">{result.signals.length} detected</span>
            </h2>
            <ul className="space-y-2">
              {result.signals.map((s) => {
                const isActive = focusSignal === s.id;
                const dot =
                  s.severity === "high" ? "bg-destructive" :
                  s.severity === "med"  ? "bg-warning" : "bg-success";
                const badge =
                  s.severity === "high" ? "text-destructive border-destructive/40 bg-destructive/10" :
                  s.severity === "med"  ? "text-warning border-warning/40 bg-warning/10" :
                                          "text-success border-success/40 bg-success/10";
                return (
                  <li key={s.id}>
                    <button
                      onClick={() => setFocusSignal(isActive ? null : s.id)}
                      className={`w-full text-left rounded-lg border p-3 transition ${
                        isActive ? "border-primary bg-primary/5" : "border-border/70 hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dot}`} />
                        <p className="text-sm font-medium leading-tight truncate">{s.label}</p>
                        <span className={`ml-auto text-[10px] font-mono uppercase border rounded px-1.5 py-0.5 ${badge}`}>
                          {s.severity}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1 flex-1 bg-secondary/40 rounded-full overflow-hidden">
                          <div className={`h-full ${dot}`} style={{ width: `${s.confidence}%` }} />
                        </div>
                        <span className="text-[10px] font-mono text-muted-foreground w-8 text-right">{s.confidence}%</span>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground leading-snug">{s.detail}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="glass rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-3">Metadata</h2>
            <dl className="divide-y divide-border/60">
              {Object.entries(result.metadata).map(([k, v]) => {
                const flagged = result.metadataFlags?.includes(k);
                return (
                  <div key={k} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <dt className="text-muted-foreground inline-flex items-center gap-1.5">
                      {flagged && <AlertTriangle className="h-3 w-3 text-warning" />}
                      {k}
                    </dt>
                    <dd className={`font-mono text-[11px] text-right truncate max-w-[60%] ${flagged ? "text-warning" : ""}`}>{v}</dd>
                  </div>
                );
              })}
            </dl>
          </div>

          <button
            onClick={() => window.print()}
            className="w-full px-4 py-2.5 rounded-md border border-border hover:bg-secondary/30 transition inline-flex items-center justify-center gap-2 text-sm"
          >
            <Download className="h-4 w-4" /> Export PDF report
          </button>
        </aside>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 mx-auto max-w-[1400px] w-full px-5 md:px-8 py-10">{children}</main>
      <Footer />
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-8 w-64 rounded bg-secondary/40" />
      <div className="grid lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-5">
        <div className="h-[560px] rounded-xl bg-secondary/30" />
        <div className="space-y-4">
          <div className="h-64 rounded-xl bg-secondary/30" />
          <div className="h-40 rounded-xl bg-secondary/30" />
        </div>
      </div>
    </div>
  );
}