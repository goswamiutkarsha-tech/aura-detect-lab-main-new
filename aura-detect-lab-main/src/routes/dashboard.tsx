import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";
import { useEffect, useState } from "react";
import { type AnalysisResult } from "@/lib/truthlens";
import { listResults } from "@/lib/storage";
import { ImageOff, ScanSearch } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — TruthLens AI" },
      { name: "description", content: "Your scan history and detection insights." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  useEffect(() => { listResults().then(setHistory).catch(() => setHistory([])); }, []);

  const total = history.length;
  const flagged = history.filter((h) => h.verdict !== "authentic").length;
  const aiCount = history.filter((h) => h.verdict === "ai-generated").length;

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 mx-auto max-w-7xl w-full px-6 py-12">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-primary mb-2">Operations</p>
            <h1 className="text-3xl md:text-4xl font-semibold">Detection dashboard</h1>
          </div>
          <Link to="/analyze" className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 inline-flex items-center gap-2">
            <ScanSearch className="h-4 w-4" /> New scan
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Total scans" value={String(total)} />
          <Stat label="Flagged" value={String(flagged)} tone="warning" />
          <Stat label="AI-generated" value={String(aiCount)} tone="accent" />
          <Stat label="Authentic" value={String(total - flagged)} tone="success" />
        </div>

        <h2 className="mt-12 text-lg font-semibold">Recent activity</h2>
        {history.length === 0 ? (
          <div className="mt-6 glass rounded-2xl p-16 text-center">
            <ImageOff className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">No scans yet. Upload an image to populate your dashboard.</p>
            <Link to="/analyze" className="mt-6 inline-block text-primary hover:underline">Run first scan →</Link>
          </div>
        ) : (
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {history.map((h) => (
              <Link
                key={h.id}
                to="/results/$id"
                params={{ id: h.id }}
                className="glass rounded-xl overflow-hidden hover:border-primary/50 transition group"
              >
                <div className="aspect-video bg-background/40 overflow-hidden">
                  <img src={h.imageUrl} alt={h.fileName} className="w-full h-full object-cover group-hover:scale-105 transition" />
                </div>
                <div className="p-4">
                  <p className="font-medium text-sm truncate">{h.fileName}</p>
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-mono text-muted-foreground">{new Date(h.createdAt).toLocaleDateString()}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-medium ${
                      h.verdict === "authentic" ? "bg-success/15 text-success" :
                      h.verdict === "ai-generated" ? "bg-accent/15 text-accent" :
                      h.verdict === "manipulated" ? "bg-destructive/15 text-destructive" :
                      "bg-warning/15 text-warning"
                    }`}>{h.verdict}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warning" | "accent" | "success" }) {
  const c = tone === "warning" ? "text-warning" : tone === "accent" ? "text-accent" : tone === "success" ? "text-success" : "text-gradient";
  return (
    <div className="glass rounded-xl p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${c}`}>{value}</p>
    </div>
  );
}
