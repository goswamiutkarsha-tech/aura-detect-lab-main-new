import { useEffect, useRef, useState } from "react";
import { Maximize2, Minus, Plus, RefreshCw } from "lucide-react";
import type { DerivedKey } from "@/lib/imageProcessing";

interface Props {
  baseUrl: string;
  overlayUrl?: string | null;
  overlayLabel?: string;
  activeKey: DerivedKey;
  onError?: () => void;
  highlight?: { x: number; y: number; w: number; h: number } | null;
}

export function LayeredViewer({ baseUrl, overlayUrl, overlayLabel, activeKey, onError, highlight }: Props) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0.75);
  const [imgError, setImgError] = useState(false);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Reset transform when the displayed primary changes
  useEffect(() => { setScale(1); setOffset({ x: 0, y: 0 }); setImgError(false); }, [activeKey, baseUrl]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const next = Math.min(5, Math.max(1, scale + (e.deltaY < 0 ? 0.15 : -0.15)));
    setScale(next);
    if (next === 1) setOffset({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.x),
      y: dragRef.current.oy + (e.clientY - dragRef.current.y),
    });
  };
  const onPointerUp = () => { dragRef.current = null; };

  const reset = () => { setScale(1); setOffset({ x: 0, y: 0 }); };

  const showOverlay = !!overlayUrl && overlayUrl !== baseUrl;

  return (
    <div className="rounded-xl border border-border bg-background/60 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-border/70">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Viewing: <span className="text-foreground">{activeKey}</span>
          {showOverlay && overlayLabel && (
            <span className="text-muted-foreground/80">· overlay: {overlayLabel}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <ZoomBtn onClick={() => setScale((s) => Math.max(1, s - 0.25))}><Minus className="h-3.5 w-3.5" /></ZoomBtn>
          <span className="text-[11px] font-mono w-10 text-center text-muted-foreground">{Math.round(scale * 100)}%</span>
          <ZoomBtn onClick={() => setScale((s) => Math.min(5, s + 0.25))}><Plus className="h-3.5 w-3.5" /></ZoomBtn>
          <ZoomBtn onClick={reset} title="Reset view"><RefreshCw className="h-3.5 w-3.5" /></ZoomBtn>
          <ZoomBtn onClick={() => wrapRef.current?.requestFullscreen?.()} title="Fullscreen"><Maximize2 className="h-3.5 w-3.5" /></ZoomBtn>
        </div>
      </div>

      {/* Image stage */}
      <div
        ref={wrapRef}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className="relative h-[460px] md:h-[560px] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.04),transparent_60%)] overflow-hidden select-none"
        style={{ cursor: scale > 1 ? (dragRef.current ? "grabbing" : "grab") : "default" }}
      >
        {imgError ? (
          <Fallback onRetry={() => setImgError(false)} />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
            style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
          >
            <div className="relative">
              <img
                key={baseUrl}
                src={baseUrl}
                alt="Primary"
                onError={() => { setImgError(true); onError?.(); }}
                className="max-h-[460px] md:max-h-[560px] max-w-full object-contain block animate-fade-in"
                draggable={false}
              />
              {showOverlay && (
                <img
                  key={overlayUrl}
                  src={overlayUrl!}
                  alt="Overlay"
                  className="absolute inset-0 max-h-[460px] md:max-h-[560px] max-w-full object-contain block pointer-events-none transition-opacity duration-300"
                  style={{ opacity, mixBlendMode: "screen" }}
                  draggable={false}
                />
              )}
              {highlight && (
                <div
                  className="absolute pointer-events-none ring-2 ring-primary rounded-md transition-all duration-300"
                  style={{
                    left: `${highlight.x}%`,
                    top: `${highlight.y}%`,
                    width: `${highlight.w}%`,
                    height: `${highlight.h}%`,
                    boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Overlay opacity */}
      {showOverlay && (
        <div className="px-4 py-2.5 border-t border-border/70 flex items-center gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground w-20">Overlay</span>
          <input
            type="range" min={0} max={1} step={0.01}
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            className="flex-1 accent-primary"
          />
          <span className="text-[11px] font-mono w-10 text-right text-muted-foreground">{Math.round(opacity * 100)}%</span>
        </div>
      )}
    </div>
  );
}

function ZoomBtn({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/40 inline-flex items-center justify-center transition"
    />
  );
}

function Fallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6">
      <div className="h-12 w-12 rounded-full bg-destructive/15 border border-destructive/40 flex items-center justify-center text-destructive">!</div>
      <p className="text-sm">Image failed to load.</p>
      <button onClick={onRetry} className="text-xs px-3 py-1.5 rounded-md bg-secondary/50 hover:bg-secondary/70">Retry</button>
    </div>
  );
}