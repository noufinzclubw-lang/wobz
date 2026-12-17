'use client';

/**
 * /render: turns the three.js story into a WebP image sequence.
 *
 * 1. Drag the slider to check any moment of the story.
 * 2. Pick a preset, press Export: every frame is rendered at a fixed size,
 *    encoded as WebP by the browser (Chrome / Edge) and zipped.
 * 3. Unzip into public/frames/desktop or public/frames/mobile, run `npm run frames`.
 */
import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { createWobzScene, type WobzScene } from '@/lib/wobzScene';
import { SCENES } from '@/lib/scenes';

const PRESETS = {
  desktop: { label: 'Desktop 1600 × 900', w: 1600, h: 900, frames: 240, quality: 0.72 },
  mobile: { label: 'Mobile 900 × 1600', w: 900, h: 1600, frames: 180, quality: 0.68 },
} as const;
type PresetKey = keyof typeof PRESETS;

const toBlob = (c: HTMLCanvasElement, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', q));

export default function FrameExporter() {
  const preview = useRef<HTMLCanvasElement>(null);
  const scene = useRef<WobzScene | null>(null);
  const [p, setP] = useState(0);
  const [preset, setPreset] = useState<PresetKey>('desktop');
  const [frames, setFrames] = useState<number>(PRESETS.desktop.frames);
  const [quality, setQuality] = useState<number>(PRESETS.desktop.quality);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const cancel = useRef(false);

  const cfg = PRESETS[preset];

  // /render/?p=0.6&preset=mobile opens the preview at that moment
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const qp = Number(q.get('p'));
    if (qp >= 0 && qp <= 1) setP(qp);
    if (q.get('preset') === 'mobile') setPreset('mobile');
  }, []);

  // Preview canvas, same aspect as the preset
  useEffect(() => {
    const c = preview.current;
    if (!c) return;
    try {
      scene.current = createWobzScene(c);
    } catch {
      setError('WebGL is not available in this browser.');
      return;
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const s = scene.current;
    const c = preview.current;
    if (!s || !c) return;
    const w = c.clientWidth;
    s.resize(w, Math.round((w * cfg.h) / cfg.w), 1);
    s.render(p);
  }, [p, cfg]);

  useEffect(() => {
    setFrames(cfg.frames);
    setQuality(cfg.quality);
  }, [cfg]);

  async function exportFrames() {
    setBusy(true);
    setError('');
    cancel.current = false;
    const canvas = document.createElement('canvas');
    canvas.width = cfg.w;
    canvas.height = cfg.h;
    let s: WobzScene | null = null;
    try {
      s = createWobzScene(canvas, { preserveDrawingBuffer: true, antialias: true });
      s.resize(cfg.w, cfg.h, 1);
      const zip = new JSZip();
      let bytes = 0;
      for (let i = 0; i < frames; i++) {
        if (cancel.current) throw new Error('Cancelled');
        s.render(frames === 1 ? 0 : i / (frames - 1));
        const blob = await toBlob(canvas, quality);
        if (!blob || blob.type !== 'image/webp') throw new Error('This browser cannot encode WebP. Use Chrome or Edge.');
        bytes += blob.size;
        zip.file(`frame_${String(i + 1).padStart(4, '0')}.webp`, blob);
        if (i % 4 === 0) {
          setStatus(`Frame ${i + 1} of ${frames} · ${(bytes / 1048576).toFixed(1)} MB so far`);
          await new Promise((r) => setTimeout(r));
        }
      }
      setStatus(`Zipping ${frames} frames (${(bytes / 1048576).toFixed(1)} MB)…`);
      const out = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(out);
      a.download = `wobz-frames-${preset}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      setStatus(`Done: ${frames} frames, ${(bytes / 1048576).toFixed(1)} MB. Unzip into public/frames/${preset}/ and run npm run frames.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus('');
    } finally {
      s?.dispose();
      setBusy(false);
    }
  }

  const scene8 = SCENES.findIndex((x) => p >= x.start && p <= x.end) + 1;

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 text-ink">
      <h1 className="font-display text-3xl font-bold">Frame exporter</h1>
      <p className="mt-2 text-muted">Renders the three.js story to a WebP sequence for STORY_RENDERER = &apos;frames&apos; and the low-memory fallback. Use Chrome or Edge.</p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-black">
        <canvas ref={preview} className="block w-full" style={{ aspectRatio: `${cfg.w} / ${cfg.h}`, maxHeight: '70vh' }} />
      </div>

      <label className="mt-6 block text-sm font-semibold" htmlFor="p">
        Preview: progress {p.toFixed(3)} · scene {scene8}
      </label>
      <input id="p" type="range" min={0} max={1} step={0.001} value={p} onChange={(e) => setP(Number(e.target.value))} className="mt-2 w-full accent-[var(--accent)]" />
      <div className="mt-2 flex flex-wrap gap-2">
        {SCENES.map((x, i) => (
          <button key={x.id} type="button" onClick={() => setP((x.start + x.end) / 2)} className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent">
            Scene {i + 1}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 rounded-2xl border border-line bg-panel p-6 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          Preset
          <select className="field mt-2" value={preset} onChange={(e) => setPreset(e.target.value as PresetKey)} disabled={busy}>
            {Object.entries(PRESETS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Frames
          <input className="field mt-2" type="number" min={2} max={600} value={frames} onChange={(e) => setFrames(Math.max(2, Number(e.target.value)))} disabled={busy} />
        </label>
        <label className="text-sm font-semibold">
          WebP quality (0–1)
          <input className="field mt-2" type="number" min={0.3} max={1} step={0.02} value={quality} onChange={(e) => setQuality(Number(e.target.value))} disabled={busy} />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <button type="button" className="btn btn-primary" onClick={exportFrames} disabled={busy}>
            {busy ? 'Exporting…' : 'Export'}
          </button>
          {busy && (
            <button type="button" className="btn btn-ghost" onClick={() => (cancel.current = true)}>
              Cancel
            </button>
          )}
          <p aria-live="polite" className="text-sm text-muted">
            {status}
          </p>
        </div>
        {error && <p className="text-sm text-[#ff9aa5] sm:col-span-3">{error}</p>}
      </div>
    </main>
  );
}
