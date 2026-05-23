import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";
import heroBg from "@/assets/hero-bg.jpg";
import { Activity, Eye, FileSearch, Fingerprint, Layers, ScanSearch, ShieldCheck, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TruthLens AI — Detect AI-generated & manipulated images" },
      { name: "description", content: "Forensic-grade AI image detection. Spot deepfakes, GAN art, and edited photos with explainable heatmaps and full reports." },
    ],
  }),
  component: Home,
});

const features = [
  { icon: ScanSearch, title: "AI & Deepfake Detection", desc: "GAN, diffusion, and face-swap classifiers fused into one verdict." },
  { icon: Layers, title: "Region Heatmaps", desc: "Pixel-level localization of manipulated zones with confidence overlays." },
  { icon: Fingerprint, title: "Explainable Signals", desc: "Frequency, noise, and compression analysis in plain language." },
  { icon: FileSearch, title: "Metadata Forensics", desc: "EXIF audit flags suspicious software, devices, and timestamps." },
  { icon: ShieldCheck, title: "Forensic Reports", desc: "Court-ready PDF summaries with every signal we surfaced." },
  { icon: Activity, title: "Real-time Pipeline", desc: "Stream scan stages live as the neural pipeline processes your image." },
];

const stats = [
  { v: "98.4%", k: "Detection accuracy" },
  { v: "1.8s", k: "Avg. analysis time" },
  { v: "12M+", k: "Images scanned" },
  { v: "47", k: "Forensic signals" },
];

function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <img
          src={heroBg}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-40"
          width={1920}
          height={1088}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
        <div className="absolute inset-0 grid-bg opacity-40" />

        <div className="relative mx-auto max-w-7xl px-6 pt-24 pb-32">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs font-mono text-muted-foreground mb-8">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Forensic engine online · v0.1.0
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl leading-[1.05]">
            Expose synthetic reality.
            <br />
            <span className="text-gradient">In seconds.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            TruthLens AI inspects images at the pixel level — surfacing deepfakes, AI generations,
            and edits with explainable evidence trusted by newsrooms and investigators.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/analyze"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition pulse-glow"
            >
              <Zap className="h-4 w-4" /> Scan an image
            </Link>
            <Link
              to="/api-docs"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md glass hover:bg-secondary/40 transition"
            >
              <Eye className="h-4 w-4" /> View API
            </Link>
          </div>

          {/* stats */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((s) => (
              <div key={s.k} className="glass rounded-xl p-5">
                <div className="text-3xl font-semibold text-gradient">{s.v}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.k}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative mx-auto max-w-7xl px-6 py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Capabilities</p>
          <h2 className="text-3xl md:text-4xl font-semibold">A complete forensic pipeline</h2>
          <p className="mt-3 text-muted-foreground">
            One upload triggers six layers of analysis — from sensor noise to diffusion fingerprints —
            then explains every flag in language you can publish.
          </p>
        </div>
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.title} className="glass rounded-xl p-6 hover:border-primary/50 transition group">
              <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground mt-2">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trusted by */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-center text-xs font-mono uppercase tracking-widest text-muted-foreground mb-8">
          Built for newsrooms, agencies, and research labs
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-muted-foreground/60 font-semibold">
          {["NEWSROOM 24", "VERIFY.IO", "FORENSIQ", "MEDIA TRUST", "OSINT LAB", "FACTLINE"].map((n) => (
            <span key={n} className="text-sm tracking-wider">{n}</span>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="glass-strong rounded-2xl p-10 md:p-16 text-center relative overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-30" />
          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-semibold">Don't trust. Verify.</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Run your first forensic scan now — no signup required for the demo.
            </p>
            <Link
              to="/analyze"
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition pulse-glow"
            >
              <ScanSearch className="h-4 w-4" /> Start scanning
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
