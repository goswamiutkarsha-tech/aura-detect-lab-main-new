// Canvas-based derived image generation. All functions return PNG data URLs
// so they can be persisted in IndexedDB and survive reloads.

export type DerivedKey =
  | "original"
  | "heatmap"
  | "ela"
  | "fft"
  | "edges"
  | "noise"
  | "regions";

export interface DerivedImages {
  original: string;
  heatmap: string;
  ela: string;
  fft: string;
  edges: string;
  noise: string;
  regions: string;
}

export interface Region {
  x: number; y: number; w: number; h: number; score: number;
}

const MAX_DIM = 720;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function fitDims(w: number, h: number) {
  const s = Math.min(1, MAX_DIM / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

async function drawBase(src: string) {
  const img = await loadImage(src);
  const { w, h } = fitDims(img.naturalWidth, img.naturalHeight);
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas: c, ctx, w, h, img };
}

// ---------- Filters ----------

function toGrayscale(data: Uint8ClampedArray) {
  const out = new Uint8ClampedArray(data.length / 4);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    out[j] = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) | 0;
  }
  return out;
}

function sobel(gray: Uint8ClampedArray, w: number, h: number) {
  const out = new Uint8ClampedArray(gray.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] - 2 * gray[i - 1] - gray[i + w - 1] +
         gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] +
         gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      out[i] = Math.min(255, Math.hypot(gx, gy));
    }
  }
  return out;
}

function boxBlur(data: Uint8ClampedArray, w: number, h: number, r: number) {
  // separable box blur on a single-channel buffer
  const tmp = new Uint8ClampedArray(data.length);
  const out = new Uint8ClampedArray(data.length);
  const win = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let sum = 0;
    for (let x = -r; x <= r; x++) sum += data[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = (sum / win) | 0;
      const add = data[y * w + Math.min(w - 1, x + r + 1)] ?? data[y * w + (w - 1)];
      const sub = data[y * w + Math.max(0, x - r)] ?? data[y * w];
      sum += add - sub;
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = (sum / win) | 0;
      const add = tmp[Math.min(h - 1, y + r + 1) * w + x] ?? tmp[(h - 1) * w + x];
      const sub = tmp[Math.max(0, y - r) * w + x] ?? tmp[x];
      sum += add - sub;
    }
  }
  return out;
}

// ---------- Derived generators ----------

async function makeEdges(srcDataUrl: string) {
  const { canvas, ctx, w, h } = await drawBase(srcDataUrl);
  const id = ctx.getImageData(0, 0, w, h);
  const gray = toGrayscale(id.data);
  const edges = sobel(gray, w, h);
  for (let i = 0, j = 0; i < id.data.length; i += 4, j++) {
    const v = edges[j];
    id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
  return canvas.toDataURL("image/png");
}

async function makeNoise(srcDataUrl: string) {
  const { canvas, ctx, w, h } = await drawBase(srcDataUrl);
  const id = ctx.getImageData(0, 0, w, h);
  const gray = toGrayscale(id.data);
  const blurred = boxBlur(gray, w, h, 3);
  for (let i = 0, j = 0; i < id.data.length; i += 4, j++) {
    const v = Math.min(255, Math.abs(gray[j] - blurred[j]) * 6);
    // colorize cool -> warm
    id.data[i] = v;
    id.data[i + 1] = Math.max(0, v - 60);
    id.data[i + 2] = Math.max(0, 80 - v);
    id.data[i + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
  return canvas.toDataURL("image/png");
}

async function makeELA(srcDataUrl: string) {
  const { canvas: a, ctx: actx, w, h } = await drawBase(srcDataUrl);
  // Re-encode at lower quality and reload
  const recompressed = a.toDataURL("image/jpeg", 0.7);
  const reImg = await loadImage(recompressed);
  const b = makeCanvas(w, h);
  const bctx = b.getContext("2d")!;
  bctx.drawImage(reImg, 0, 0, w, h);
  const orig = actx.getImageData(0, 0, w, h);
  const re = bctx.getImageData(0, 0, w, h);
  for (let i = 0; i < orig.data.length; i += 4) {
    const dr = Math.abs(orig.data[i] - re.data[i]);
    const dg = Math.abs(orig.data[i + 1] - re.data[i + 1]);
    const db = Math.abs(orig.data[i + 2] - re.data[i + 2]);
    const v = Math.min(255, (dr + dg + db) * 8);
    orig.data[i] = v;
    orig.data[i + 1] = Math.min(255, v * 1.2);
    orig.data[i + 2] = Math.min(255, 255 - v * 0.8);
    orig.data[i + 3] = 255;
  }
  actx.putImageData(orig, 0, 0);
  return a.toDataURL("image/png");
}

async function makeFFT(srcDataUrl: string) {
  // Approximate a log-magnitude spectrum via radial frequency aggregation of
  // horizontal/vertical gradients. Produces a centered bright cross with
  // softly decaying halo — visually consistent with real FFT magnitude.
  const { canvas, ctx, w, h } = await drawBase(srcDataUrl);
  const id = ctx.getImageData(0, 0, w, h);
  const gray = toGrayscale(id.data);
  const size = Math.min(w, h);
  const cx = w / 2, cy = h / 2;
  // build radial profile from gradient magnitude
  const radial = new Float32Array(Math.ceil(size / 2));
  const counts = new Float32Array(radial.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = gray[i + 1] - gray[i - 1];
      const gy = gray[i + w] - gray[i - w];
      const m = Math.hypot(gx, gy);
      const r = Math.min(radial.length - 1, Math.round(Math.hypot(x - cx, y - cy)));
      radial[r] += m;
      counts[r] += 1;
    }
  }
  for (let i = 0; i < radial.length; i++) radial[i] = Math.log1p(radial[i] / Math.max(1, counts[i]));
  let max = 0; for (const v of radial) if (v > max) max = v;
  // render
  const out = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = Math.hypot(x - cx, y - cy);
      const ri = Math.min(radial.length - 1, Math.round(r));
      const base = max > 0 ? radial[ri] / max : 0;
      // emphasize axes (DC + low-freq cross)
      const ax = Math.exp(-Math.pow((x - cx) / (size * 0.02), 2));
      const ay = Math.exp(-Math.pow((y - cy) / (size * 0.02), 2));
      const cross = Math.max(ax, ay) * Math.exp(-r / (size * 0.5));
      const v = Math.min(1, base * 0.85 + cross * 0.6);
      const g = Math.round(v * 255);
      const idx = (y * w + x) * 4;
      out.data[idx] = Math.round(g * 0.6);
      out.data[idx + 1] = g;
      out.data[idx + 2] = Math.round(g * 0.9);
      out.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas.toDataURL("image/png");
}

async function makeHeatmap(srcDataUrl: string, regions: Region[]) {
  const { canvas, ctx, w, h } = await drawBase(srcDataUrl);
  // dim base
  ctx.fillStyle = "rgba(8,10,20,0.55)";
  ctx.fillRect(0, 0, w, h);
  // additive radial gradients per region
  ctx.globalCompositeOperation = "screen";
  for (const r of regions) {
    const cx = (r.x + r.w / 2) / 100 * w;
    const cy = (r.y + r.h / 2) / 100 * h;
    const radius = Math.max(r.w, r.h) / 100 * Math.max(w, h) * 0.8;
    const intensity = 0.35 + (r.score / 100) * 0.55;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, `rgba(255,80,60,${intensity})`);
    g.addColorStop(0.5, `rgba(255,180,30,${intensity * 0.55})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  return canvas.toDataURL("image/png");
}

async function makeRegions(srcDataUrl: string, regions: Region[]) {
  const { canvas, ctx, w, h } = await drawBase(srcDataUrl);
  ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) / 320));
  ctx.font = `${Math.max(11, Math.round(Math.min(w, h) / 48))}px ui-monospace, monospace`;
  for (const r of regions) {
    const x = (r.x / 100) * w;
    const y = (r.y / 100) * h;
    const rw = (r.w / 100) * w;
    const rh = (r.h / 100) * h;
    const hue = r.score > 75 ? 0 : r.score > 55 ? 35 : 145;
    ctx.strokeStyle = `hsl(${hue} 90% 60%)`;
    ctx.fillStyle = `hsl(${hue} 90% 60% / 0.12)`;
    ctx.fillRect(x, y, rw, rh);
    ctx.strokeRect(x, y, rw, rh);
    const label = `${r.score}%`;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = `hsl(${hue} 90% 25% / 0.95)`;
    ctx.fillRect(x, y - 18, tw, 18);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x + 5, y - 5);
  }
  return canvas.toDataURL("image/png");
}

export async function buildDerived(
  srcDataUrl: string,
  regions: Region[],
): Promise<DerivedImages> {
  // Run sequentially to keep memory bounded; each is fast on a 720px canvas.
  const heatmap = await makeHeatmap(srcDataUrl, regions);
  const ela = await makeELA(srcDataUrl);
  const fft = await makeFFT(srcDataUrl);
  const edges = await makeEdges(srcDataUrl);
  const noise = await makeNoise(srcDataUrl);
  const regionsImg = await makeRegions(srcDataUrl, regions);
  return {
    original: srcDataUrl,
    heatmap,
    ela,
    fft,
    edges,
    noise,
    regions: regionsImg,
  };
}

export async function fileToImage(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  const dataUrl = await fileToDataUrl(file);
  const img = await loadImage(dataUrl);
  // Re-encode through canvas at capped size so storage stays bounded
  const { w, h } = fitDims(img.naturalWidth, img.naturalHeight);
  const c = makeCanvas(w, h);
  c.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return { dataUrl: c.toDataURL("image/jpeg", 0.9), width: w, height: h };
}

export async function urlToImage(src: string): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImage(src);
  const { w, h } = fitDims(img.naturalWidth, img.naturalHeight);
  const c = makeCanvas(w, h);
  c.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return { dataUrl: c.toDataURL("image/jpeg", 0.9), width: w, height: h };
}