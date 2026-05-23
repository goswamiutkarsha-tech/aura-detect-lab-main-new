interface Props {
  label: string;
  value: number; // 0-100
  // When true, a HIGH value is BAD (e.g. AI / Manipulation). When false (default),
  // a HIGH value is GOOD (e.g. Authenticity).
  inverse?: boolean;
  size?: number;
}

export function ScoreRadial({ label, value, inverse = false, size = 96 }: Props) {
  const v = Math.max(0, Math.min(100, value));
  // Map to tone: authenticity high=good; AI/manip high=bad
  const effective = inverse ? 100 - v : v;
  const tone =
    effective >= 70 ? "success" :
    effective >= 40 ? "warning" : "destructive";

  const color =
    tone === "success" ? "var(--color-success)" :
    tone === "warning" ? "var(--color-warning)" : "var(--color-destructive)";

  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-border)" strokeWidth="6" fill="none" />
          <circle
            cx={size / 2} cy={size / 2} r={r}
            stroke={color} strokeWidth="6" fill="none"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c}`}
            style={{ transition: "stroke-dasharray 700ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold font-mono" style={{ color }}>{Math.round(v)}</span>
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">/ 100</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium leading-tight">{label}</p>
        <p className="text-xs text-muted-foreground mt-1 capitalize">
          {tone === "success" ? "Safe" : tone === "warning" ? "Suspicious" : "High risk"}
        </p>
      </div>
    </div>
  );
}