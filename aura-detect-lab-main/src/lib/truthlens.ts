import type { DerivedImages } from "./imageProcessing";

export type AnalysisStage =
  | "metadata"
  | "forensics"
  | "anomalies"
  | "derived"
  | "report";

export const STAGES: { id: AnalysisStage; label: string }[] = [
  { id: "metadata", label: "Extracting metadata" },
  { id: "forensics", label: "Running detection models" },
  { id: "anomalies", label: "Detecting anomalies" },
  { id: "derived", label: "Generating visualizations" },
  { id: "report", label: "Finalizing report" },
];

export type Severity = "low" | "med" | "high";

export interface Signal {
  id: string;
  label: string;
  severity: Severity;
  confidence: number; // 0-100
  detail: string;
  regionIndex?: number; // index into regions[]
}

export interface Region {
  x: number; y: number; w: number; h: number; score: number;
}

export interface AnalysisResult {
  id: string;
  fileName: string;
  imageUrl: string;        // primary data-url (original)
  derivedImages?: DerivedImages;
  createdAt: number;
  authenticity: number;
  aiGenerated: number;
  manipulation: number;
  verdict: "authentic" | "suspicious" | "ai-generated" | "manipulated";
  signals: Signal[];
  metadata: Record<string, string>;
  metadataFlags?: string[]; // keys that should be flagged as suspicious
  regions: Region[];
}

// Deterministic hash from string for repeatable demo results
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function simulateAnalysis(file: { name: string; size: number; url: string }): AnalysisResult {
  const seed = hash(file.name + file.size);
  const rand = (n: number) => ((seed >> n) & 0xffff) / 0xffff;

  const ai = Math.round(rand(1) * 100);
  const manip = Math.round(rand(3) * 100);
  const auth = Math.max(0, 100 - Math.round((ai * 0.6 + manip * 0.7) / 1.3));

  let verdict: AnalysisResult["verdict"] = "authentic";
  if (ai > 65) verdict = "ai-generated";
  else if (manip > 60) verdict = "manipulated";
  else if (auth < 70) verdict = "suspicious";

  const allSignals: Omit<Signal, "id" | "confidence">[] = [
    { label: "Frequency-domain inconsistency", severity: "high", detail: "Pattern repetition detected in mid-frequency bands typical of GAN upsampling." },
    { label: "Noise residual mismatch", severity: "med", detail: "PRNU sensor noise pattern differs across image regions." },
    { label: "JPEG quantization anomaly", severity: "med", detail: "Mixed quantization tables suggest re-saving over an edited region." },
    { label: "Compression artifact divergence", severity: "low", detail: "ELA highlights brighter compression error around the subject." },
    { label: "Metadata mismatch", severity: "high", detail: "EXIF software field references generative tooling." },
    { label: "Diffusion fingerprint", severity: "high", detail: "Latent-space watermark consistent with diffusion model output." },
    { label: "Copy-move similarity", severity: "med", detail: "Two non-adjacent regions share near-identical block hashes." },
  ];
  const count = 2 + (seed % 4);

  const regions: Region[] = Array.from({ length: 2 + (seed % 3) }, (_, i) => {
    const r = (n: number) => ((seed >> (n + i * 5)) & 0xff) / 0xff;
    return {
      x: 10 + r(2) * 60,
      y: 10 + r(4) * 60,
      w: 15 + r(6) * 25,
      h: 15 + r(8) * 25,
      score: Math.round(60 + r(10) * 40),
    };
  });

  const signals: Signal[] = allSignals.slice(0, count).map((s, i) => ({
    ...s,
    id: `sig-${i}`,
    confidence: Math.round(55 + ((seed >> (i * 3)) & 0x3f)),
    regionIndex: regions.length ? i % regions.length : undefined,
  }));

  const editingSoftware = ai > 60 ? "Stable Diffusion XL" : manip > 50 ? "Adobe Photoshop 25.0" : "—";
  const metadataFlags: string[] = [];
  if (editingSoftware !== "—") metadataFlags.push("Editing software");
  if (ai > 65) metadataFlags.push("Detected device");

  return {
    id: crypto.randomUUID(),
    fileName: file.name,
    imageUrl: file.url,
    createdAt: Date.now(),
    authenticity: auth,
    aiGenerated: ai,
    manipulation: manip,
    verdict,
    signals,
    metadata: {
      "File name": file.name,
      "File size": `${(file.size / 1024).toFixed(1)} KB`,
      "Detected device": rand(12) > 0.5 ? "Canon EOS R5" : "Unknown",
      "Editing software": editingSoftware,
      "Captured at": new Date(Date.now() - seed % 1e10).toISOString(),
      "Color profile": "sRGB IEC61966-2.1",
      "Compression": "JPEG q=87",
    },
    metadataFlags,
    regions,
  };
}

// Persistence lives in src/lib/storage.ts (IndexedDB). Use saveResult/getResult/listResults.
