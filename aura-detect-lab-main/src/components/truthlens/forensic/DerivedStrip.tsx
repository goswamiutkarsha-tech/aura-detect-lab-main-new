import type { DerivedImages, DerivedKey } from "@/lib/imageProcessing";

const ORDER: { key: DerivedKey; label: string; hint: string }[] = [
  { key: "original", label: "Original", hint: "Source image" },
  { key: "heatmap", label: "Heatmap", hint: "Suspect-region intensity" },
  { key: "regions", label: "Regions", hint: "Bounding boxes" },
  { key: "ela", label: "ELA", hint: "Error level analysis" },
  { key: "edges", label: "Edges", hint: "Sobel gradient" },
  { key: "fft", label: "FFT", hint: "Frequency spectrum" },
  { key: "noise", label: "Noise", hint: "High-pass residual" },
];

interface Props {
  derived?: DerivedImages;
  active: DerivedKey;
  onSelect: (k: DerivedKey) => void;
}

export function DerivedStrip({ derived, active, onSelect }: Props) {
  return (
    <div className="mt-4 rounded-xl border border-border bg-background/40">
      <div className="px-4 py-2 border-b border-border/70 flex items-center justify-between">
        <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">Derived visualizations</span>
        <span className="text-[10px] font-mono text-muted-foreground/70">Click to inspect</span>
      </div>
      <div className="flex gap-3 overflow-x-auto p-3 scroll-smooth">
        {ORDER.map(({ key, label, hint }) => {
          const url = derived?.[key];
          const isActive = active === key;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              disabled={!url}
              title={hint}
              className={`group shrink-0 w-28 rounded-lg border overflow-hidden text-left transition ${
                isActive ? "border-primary shadow-[0_0_0_1px_var(--color-primary)]" : "border-border hover:border-primary/50"
              } ${!url ? "opacity-40" : ""}`}
            >
              <div className="aspect-square bg-secondary/30 relative overflow-hidden">
                {url ? (
                  <img src={url} alt={label} className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-secondary/30 to-secondary/10" />
                )}
              </div>
              <div className="px-2 py-1.5">
                <p className={`text-[11px] font-medium ${isActive ? "text-primary" : ""}`}>{label}</p>
                <p className="text-[10px] text-muted-foreground truncate">{hint}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}