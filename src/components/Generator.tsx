'use client';

import { useEffect, useRef, useState } from 'react';

const MODES = [
  { id: 'gracioso', label: 'Gracioso' },
  { id: 'coquetear', label: 'Coquetear' },
  { id: 'provocativo', label: 'Provocativo' },
  { id: 'enamorado', label: 'Enamorado' },
  { id: 'salvada', label: 'Salvada Épica' }
] as const;

type ModeId = (typeof MODES)[number]['id'];

interface ReplyItem {
  id: number;
  text: string;
  editing: boolean;
  copied: boolean;
}

const MAX_SIDE = 1280;
const MAX_BYTES = 4 * 1024 * 1024; // Límite de cuerpo en Vercel Hobby: 4.5 MB

/** Reduce la captura en el navegador para que quepa en el límite de la función serverless. */
async function prepareImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas no disponible');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('no se pudo comprimir');
    return new File([blob], 'captura.jpg', { type: 'image/jpeg' });
  } catch {
    return file; // Formato que el navegador no decodifica (p. ej. HEIC): se envía tal cual.
  }
}

async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
}

export default function Generator() {
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [mode, setMode] = useState<ModeId>('coquetear');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [replies, setReplies] = useState<ReplyItem[]>([]);

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('Sube una imagen válida (JPG, PNG, WEBP o HEIC).');
      return;
    }
    setPreparing(true);
    const prepared = await prepareImage(file);
    setPreparing(false);
    if (prepared.size > MAX_BYTES) {
      setError('La imagen pesa más de 4 MB. Prueba con una captura más pequeña.');
      return;
    }
    setImage(prepared);
    setPreviewUrl(URL.createObjectURL(prepared));
  }

  function removeImage() {
    setImage(null);
    setPreviewUrl(null);
  }

  async function generate() {
    if (loading) return;
    setError('');
    if (!image && !text.trim()) {
      setError('Sube una captura o pega el último mensaje.');
      return;
    }

    const body = new FormData();
    if (image) body.append('image', image, image.name);
    body.append('mode', mode);
    body.append('text', text.trim());

    setLoading(true);
    try {
      const res = await fetch('/api/generate', { method: 'POST', body });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Error del servidor (HTTP ${res.status}).`);
      if (!Array.isArray(data?.replies) || data.replies.length === 0) {
        throw new Error('El servidor no devolvió respuestas.');
      }
      setReplies(
        (data.replies as string[]).map((t) => ({ id: nextId.current++, text: t, editing: false, copied: false }))
      );
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      setError(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'No hay conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  function update(id: number, patch: Partial<ReplyItem>) {
    setReplies((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function copy(item: ReplyItem) {
    try {
      await copyToClipboard(item.text);
      update(item.id, { copied: true });
      setTimeout(() => update(item.id, { copied: false }), 1800);
    } catch {
      setError('No se pudo copiar. Selecciona el texto y cópialo manualmente.');
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Captura */}
      <section aria-labelledby="sec-captura">
        <h2 id="sec-captura" className="mb-2 text-sm font-semibold">
          Captura del chat o historia
        </h2>

        {previewUrl ? (
          <div className="relative overflow-hidden rounded-[28px] border border-accent/15 bg-white shadow-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Vista previa de la captura subida" className="mx-auto max-h-80 w-auto object-contain" />
            <button
              type="button"
              onClick={removeImage}
              aria-label="Quitar captura"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-ink/80 text-lg text-white"
            >
              ×
            </button>
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFile(e.dataTransfer.files[0]);
            }}
            className={`rounded-[28px] border-2 border-dashed bg-white p-6 text-center transition ${
              dragging ? 'border-accent bg-accent/5' : 'border-accent/30'
            }`}
          >
            <p className="text-sm font-medium">{preparing ? 'Preparando imagen…' : 'Arrastra una captura aquí'}</p>
            <p className="mt-1 text-xs text-ink/60">o elige cómo subirla</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button type="button" className="btn-ghost" onClick={() => galleryRef.current?.click()}>
                Galería
              </button>
              <button type="button" className="btn-ghost" onClick={() => cameraRef.current?.click()}>
                Cámara
              </button>
            </div>
          </div>
        )}

        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </section>

      {/* 2. Modo */}
      <section aria-labelledby="sec-modo">
        <h2 id="sec-modo" className="mb-2 text-sm font-semibold">
          Tono
        </h2>
        <div role="radiogroup" aria-labelledby="sec-modo" className="flex flex-wrap gap-2">
          {MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(m.id)}
                className={`rounded-[86px] border px-4 py-2.5 text-sm font-semibold transition ${
                  active ? 'border-transparent bg-accent text-white shadow-glow' : 'border-accent/20 bg-white text-ink'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Texto opcional */}
      <section>
        <label htmlFor="texto" className="mb-2 block text-sm font-semibold">
          Último mensaje <span className="font-normal text-ink/60">(opcional si subes captura)</span>
        </label>
        <textarea
          id="texto"
          rows={3}
          maxLength={4000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Pega aquí el mensaje que te enviaron…"
          className="w-full resize-y rounded-[24px] border border-accent/20 bg-white px-4 py-3 text-base"
        />
      </section>

      {error && (
        <p role="alert" className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button type="button" className="btn-primary" onClick={generate} disabled={loading || preparing}>
        {loading ? (
          <>
            <span className="spinner h-4 w-4 rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
            Generando…
          </>
        ) : (
          'Generar respuestas'
        )}
      </button>

      {/* 4. Resultados */}
      {replies.length > 0 && (
        <section ref={resultsRef} aria-labelledby="sec-resultados" aria-live="polite" className="space-y-3 scroll-mt-4">
          <h2 id="sec-resultados" className="text-sm font-semibold">
            Tus respuestas
          </h2>
          {replies.map((item, i) => (
            <article key={item.id} className="rounded-[28px] border border-accent/15 bg-white p-4 shadow-soft">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">Opción {i + 1}</p>
              {item.editing ? (
                <textarea
                  aria-label={`Editar opción ${i + 1}`}
                  value={item.text}
                  onChange={(e) => update(item.id, { text: e.target.value })}
                  rows={4}
                  className="w-full resize-y rounded-2xl border border-accent/30 bg-paper px-3 py-2 text-base"
                />
              ) : (
                <p className="whitespace-pre-line text-base leading-relaxed">{item.text}</p>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  aria-label={`Copiar opción ${i + 1}`}
                  onClick={() => copy(item)}
                >
                  {item.copied ? 'Copiado ✓' : 'Copiar'}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  aria-label={`${item.editing ? 'Terminar de editar' : 'Editar'} opción ${i + 1}`}
                  onClick={() => update(item.id, { editing: !item.editing })}
                >
                  {item.editing ? 'Listo' : 'Editar'}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
