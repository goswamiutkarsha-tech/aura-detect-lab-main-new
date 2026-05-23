import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Nav } from "@/components/truthlens/Nav";
import { Footer } from "@/components/truthlens/Footer";
import { useCallback, useRef, useState } from "react";
import { Upload, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { STAGES, simulateAnalysis, type AnalysisStage } from "@/lib/truthlens";
import { buildDerived, fileToImage, urlToImage } from "@/lib/imageProcessing";
import { saveResult } from "@/lib/storage";
import sample from "@/assets/sample-portrait.jpg";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const Route = createFileRoute("/analyze")({
  head: () => ({
    meta: [
      { title: "Analyze image — TruthLens AI" },
      { name: "description", content: "Drop an image and watch the forensic pipeline in real time." },
    ],
  }),
  component: AnalyzePage,
});

function AnalyzePage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<{ name: string; size: number; url: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [stage, setStage] = useState<AnalysisStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onPick = (f: File) => {
    const url = URL.createObjectURL(f);
    setFile({ name: f.name, size: f.size, url });
    setError(null);
  };

  const useSample = () => {
    setFile({ name: "sample-portrait.jpg", size: 142_300, url: sample });
    setError(null);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith("image/")) onPick(f);
  }, []);

  const startScan = async () => {
    if (!file) return;
    setScanning(true);
    setError(null);
    try {
      // 1. metadata + persistent data url
      setStage("metadata");
      const isBlob = file.url.startsWith("blob:") || file.url.startsWith("data:");
      let dataUrl: string;
      if (isBlob && inputRef.current?.files?.[0]) {
        dataUrl = (await fileToImage(inputRef.current.files[0])).dataUrl;
      } else if (file.url.startsWith("data:") || file.url.startsWith("blob:")) {
        // sample is an import URL — fall through to urlToImage
        dataUrl = (await urlToImage(file.url)).dataUrl;
      } else {
        dataUrl = (await urlToImage(file.url)).dataUrl;
      }

      // 2. forensics + scores (simulated for now)
      setStage("forensics");
      const result = simulateAnalysis({ name: file.name, size: file.size, url: dataUrl });
      await wait(420);

      // 3. anomalies
      setStage("anomalies");
      await wait(420);

      // 4. derived visualizations (real canvas pipeline)
      setStage("derived");
      result.derivedImages = await buildDerived(dataUrl, result.regions);

      // 5. finalize
      setStage("report");
      await saveResult(result);
      await wait(250);

      navigate({ to: "/results/$id", params: { id: result.id } });
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Scan failed");
      setScanning(false);
      setStage(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 mx-auto max-w-5xl w-full px-6 py-16">
        <p className="text-xs font-mono uppercase tracking-widest text-primary mb-3">Step 01 · Upload</p>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
          Submit an image for <span className="text-gradient">forensic scan</span>
        </h1>
        <p className="mt-3 text-muted-foreground max-w-xl">
          Drop a JPG, PNG, or WebP. We never store your image — analysis runs on demand and the result lives in your browser history.
        </p>

        <div className="mt-10 grid lg:grid-cols-[1.2fr_1fr] gap-6">
          {/* Dropzone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={`relative rounded-2xl glass overflow-hidden transition ${drag ? "border-primary neon-border" : ""}`}
          >
            {file ? (
              <div className={`relative ${scanning ? "scanline" : ""}`}>
                <img src={file.url} alt="upload preview" className="w-full max-h-[480px] object-contain bg-background/40" />
                {!scanning && (
                  <button
                    onClick={() => setFile(null)}
                    className="absolute top-3 right-3 h-8 w-8 rounded-md glass-strong flex items-center justify-center hover:text-destructive"
                    aria-label="Remove"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={() => inputRef.current?.click()}
                className="w-full p-16 flex flex-col items-center justify-center text-center gap-4 hover:bg-secondary/20 transition"
              >
                <div className="h-16 w-16 rounded-full bg-primary/10 border border-primary/40 flex items-center justify-center float">
                  <Upload className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Drop your image or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP up to 20 MB</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); useSample(); }}
                  className="mt-2 text-xs font-mono text-primary hover:underline"
                >
                  or use a sample image →
                </button>
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && onPick(e.target.files[0])}
            />
          </div>

          {/* Side panel */}
          <div className="glass rounded-2xl p-6 flex flex-col">
            <h3 className="font-semibold flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary" /> Pipeline
            </h3>
            <ol className="mt-5 space-y-3 flex-1">
              {STAGES.map((s, i) => {
                const idx = stage ? STAGES.findIndex((x) => x.id === stage) : -1;
                const curIdx = STAGES.findIndex((x) => x.id === s.id);
                const done = scanning && curIdx < idx;
                const active = scanning && curIdx === idx;
                return (
                  <li key={s.id} className="flex items-center gap-3 text-sm">
                    <span className={`h-6 w-6 rounded-full flex items-center justify-center font-mono text-xs border ${
                      done ? "bg-success/20 border-success text-success" :
                      active ? "bg-primary/20 border-primary text-primary" :
                      "border-border text-muted-foreground"
                    }`}>
                      {active ? <Loader2 className="h-3 w-3 animate-spin" /> : i + 1}
                    </span>
                    <span className={active ? "text-foreground" : done ? "text-muted-foreground line-through" : "text-muted-foreground"}>
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>

            <button
              onClick={startScan}
              disabled={!file || scanning}
              className="mt-6 w-full px-5 py-3 rounded-md bg-primary text-primary-foreground font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition"
            >
              {scanning ? "Scanning…" : "Run forensic scan"}
            </button>
            {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
            <p className="mt-3 text-[11px] text-muted-foreground font-mono">
              Pipeline runs entirely in your browser. Derived images use canvas-based detection (Sobel, ELA, FFT proxy, high-pass).
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
