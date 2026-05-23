import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";

export const Route = createFileRoute("/api-docs")({
  head: () => ({
    meta: [
      { title: "API — TruthLens AI" },
      { name: "description", content: "REST endpoints for image authenticity analysis." },
    ],
  }),
  component: ApiDocs,
});

const reqExample = `curl -X POST https://api.truthlens.ai/v1/analyze-image \\
  -H "Authorization: Bearer $TRUTHLENS_KEY" \\
  -F "image=@./photo.jpg"`;

const resExample = `{
  "id": "scan_8f3a...",
  "verdict": "ai-generated",
  "scores": {
    "authenticity": 22,
    "ai_generated": 87,
    "manipulation": 41
  },
  "regions": [
    { "x": 32, "y": 18, "w": 24, "h": 28, "score": 91 }
  ],
  "signals": [
    { "label": "Diffusion fingerprint", "severity": "high" }
  ],
  "report_url": "https://api.truthlens.ai/v1/reports/scan_8f3a.pdf"
}`;

function ApiDocs() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 mx-auto max-w-5xl w-full px-6 py-16">
        <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Developer</p>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">API reference</h1>
        <p className="mt-3 text-muted-foreground max-w-2xl">
          Programmatic access to the TruthLens forensic engine. JSON in, JSON out — with optional PDF reports.
        </p>

        <section className="mt-12 grid md:grid-cols-3 gap-4">
          {[
            { k: "Auth", v: "Bearer token" },
            { k: "Rate limit", v: "60 req / min" },
            { k: "Max image", v: "20 MB" },
          ].map((i) => (
            <div key={i.k} className="glass rounded-xl p-5">
              <p className="text-xs text-muted-foreground">{i.k}</p>
              <p className="mt-1 font-mono text-sm">{i.v}</p>
            </div>
          ))}
        </section>

        <section className="mt-12 glass rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 rounded text-xs font-mono bg-primary/20 text-primary border border-primary/40">POST</span>
            <code className="font-mono text-sm">/v1/analyze-image</code>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Submit an image (multipart) and receive a forensic verdict with explainable signals.
          </p>
          <h3 className="mt-6 text-sm font-semibold">Request</h3>
          <pre className="mt-2 p-4 rounded-lg bg-background/60 border border-border overflow-x-auto text-xs font-mono">
{reqExample}
          </pre>
          <h3 className="mt-6 text-sm font-semibold">Response</h3>
          <pre className="mt-2 p-4 rounded-lg bg-background/60 border border-border overflow-x-auto text-xs font-mono text-primary">
{resExample}
          </pre>
        </section>

        <section className="mt-8 glass rounded-2xl p-6">
          <h2 className="font-semibold">Endpoints</h2>
          <ul className="mt-4 divide-y divide-border/60 text-sm">
            {[
              ["POST", "/v1/analyze-image", "Run full forensic pipeline"],
              ["GET", "/v1/scans/:id", "Retrieve a previous scan"],
              ["GET", "/v1/reports/:id.pdf", "Download PDF report"],
              ["POST", "/v1/batch", "Batch analyze up to 50 images"],
            ].map(([m, p, d]) => (
              <li key={p} className="py-3 flex items-center gap-3">
                <span className={`px-2 py-0.5 rounded text-[10px] font-mono w-14 text-center ${
                  m === "GET" ? "bg-success/15 text-success" : "bg-primary/20 text-primary"
                }`}>{m}</span>
                <code className="font-mono text-xs">{p}</code>
                <span className="text-muted-foreground ml-auto text-xs">{d}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
