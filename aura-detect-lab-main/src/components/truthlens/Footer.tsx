export function Footer() {
  return (
    <footer className="border-t border-border/60 mt-24">
      <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} TruthLens AI — Detect. Verify. Trust.</p>
        <p className="font-mono text-xs">v0.1.0 · forensic-pipeline online</p>
      </div>
    </footer>
  );
}
