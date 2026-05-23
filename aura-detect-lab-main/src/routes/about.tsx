import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";
import { Brain, Lock, Sparkles } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — TruthLens AI" },
      { name: "description", content: "Why we built TruthLens and how the forensic pipeline works." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 mx-auto max-w-4xl w-full px-6 py-20">
        <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Mission</p>
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight">
          Rebuilding trust in <span className="text-gradient">what we see</span>.
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl">
          Generative models can fabricate any reality. TruthLens AI is a forensic platform that helps
          journalists, researchers, and investigators tell what's real — with evidence, not vibes.
        </p>

        <div className="mt-16 grid md:grid-cols-3 gap-4">
          {[
            { icon: Brain, title: "Hybrid models", desc: "CNN + Vision Transformer + frequency analysis fused into one verdict." },
            { icon: Sparkles, title: "Explainable", desc: "Every flag points to a region and a reason — no black boxes." },
            { icon: Lock, title: "Privacy-first", desc: "Images are processed in-memory and discarded after analysis." },
          ].map((c) => (
            <div key={c.title} className="glass rounded-xl p-6">
              <c.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-4 font-semibold">{c.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{c.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 glass-strong rounded-2xl p-10 text-center">
          <h2 className="text-2xl font-semibold">Try the forensic engine</h2>
          <p className="mt-2 text-muted-foreground">No signup. Runs entirely in your browser for the demo.</p>
          <Link to="/analyze" className="mt-6 inline-block px-6 py-3 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90">
            Open the scanner
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
