import { Link, useRouterState } from "@tanstack/react-router";
import { Shield } from "lucide-react";

const links = [
  { to: "/", label: "Home" },
  { to: "/analyze", label: "Analyze" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/api-docs", label: "API" },
  { to: "/about", label: "About" },
];

export function Nav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 backdrop-blur-xl bg-background/60">
      <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative">
            <Shield className="h-6 w-6 text-primary" />
            <div className="absolute inset-0 blur-md bg-primary/40 group-hover:bg-primary/60 transition-colors" />
          </div>
          <span className="font-semibold tracking-tight">
            TruthLens<span className="text-gradient"> AI</span>
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => {
            const active = l.to === "/" ? path === "/" : path.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  active
                    ? "text-foreground bg-secondary/50"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <Link
          to="/analyze"
          className="text-xs font-medium px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition pulse-glow"
        >
          Launch Scan
        </Link>
      </div>
    </header>
  );
}
