"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, PHOTO_MAX_BYTES, PHOTO_MAX_SIDE, PHOTO_TYPES } from "@/lib/loja/photos";
import { IStar, ITrash, IUpload } from "./icons";

type Uploading = { key: string; name: string; preview: string; error?: string };

/** Redimensiona para no máximo PHOTO_MAX_SIDE e converte para WebP de alta qualidade. */
async function optimize(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.9));
  // Navegadores sem encoder WebP devolvem PNG: nesse caso mantém o arquivo original.
  return blob && blob.type === "image/webp" ? blob : file;
}

const extOf = (type: string) => (type === "image/jpeg" ? "jpg" : type.split("/")[1] ?? "webp");

export function PhotoManager({
  images,
  onChange,
  folder,
  disabled,
  error,
  compact,
}: {
  images: string[];
  onChange: (next: string[], removed?: string) => void;
  /** Pasta no bucket (slug do produto). */
  folder: string;
  /** Modo demonstração: sem Supabase não há onde enviar. */
  disabled?: boolean;
  error?: string;
  /** Versão menor, para as fotos de cada cor. */
  compact?: boolean;
}) {
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [dragFile, setDragFile] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(images);
  latest.current = images;

  const upload = async (files: FileList | File[]) => {
    if (disabled) return;
    const list = Array.from(files).slice(0, Math.max(0, 12 - latest.current.length));
    const supabase = createBrowserSupabase();
    await Promise.all(
      list.map(async (file) => {
        const key = crypto.randomUUID();
        const preview = URL.createObjectURL(file);
        const fail = (msg: string) =>
          setUploading((u) => u.map((x) => (x.key === key ? { ...x, error: msg } : x)));
        setUploading((u) => [...u, { key, name: file.name, preview }]);
        try {
          if (!PHOTO_TYPES.includes(file.type)) return fail("Use JPG, PNG, WebP ou AVIF.");
          if (file.size > 40 * 1024 * 1024) return fail("Arquivo acima de 40 MB.");
          const blob = await optimize(file);
          if (blob.size > PHOTO_MAX_BYTES) return fail("Mesmo otimizada, a foto passou de 10 MB.");
          const path = `${folder || "sem-slug"}/${key}.${extOf(blob.type)}`;
          const { error } = await supabase.storage
            .from(PHOTO_BUCKET)
            .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
          if (error) return fail(error.message);
          const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
          onChange([...latest.current, url]);
          setUploading((u) => u.filter((x) => x.key !== key));
          URL.revokeObjectURL(preview);
        } catch {
          fail("Não foi possível ler esta imagem.");
        }
      }),
    );
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return;
    const next = [...images];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    onChange(next);
  };

  return (
    <div className={compact ? "pa-photos-mgr pa-photos-mgr--compact" : "pa-photos-mgr"}>
      <div
        className="pa-drop"
        data-over={dragFile || undefined}
        data-disabled={disabled || undefined}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragFile(true);
        }}
        onDragLeave={() => setDragFile(false)}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragFile(false);
          upload(e.dataTransfer.files);
        }}
      >
        <IUpload />
        <p>
          <strong>Arraste fotos aqui</strong> ou{" "}
          <button type="button" className="pa-link" disabled={disabled} onClick={() => input.current?.click()}>
            escolha no computador
          </button>
        </p>
        <small>
          {compact && !disabled
            ? "Fotos desta cor · proporção 4:5 · até 12"
            : disabled
            ? "Envio desativado no modo demonstração."
            : "JPG, PNG ou WebP · otimizadas para WebP até 2000px · proporção ideal 4:5 · até 12 fotos"}
        </small>
        <input
          ref={input}
          type="file"
          accept={PHOTO_TYPES.join(",")}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error ? <p className="pa-field-error">{error}</p> : null}

      {images.length || uploading.length ? (
        <ol className="pa-shots">
          {images.map((src, i) => (
            <li
              key={src}
              className="pa-shot"
              draggable
              data-dragging={dragIdx === i || undefined}
              onDragStart={(e) => {
                setDragIdx(i);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(i));
              }}
              onDragEnd={() => setDragIdx(null)}
              onDragOver={(e) => {
                if (dragIdx === null) return;
                e.preventDefault();
              }}
              onDrop={(e) => {
                if (dragIdx === null) return;
                e.preventDefault();
                move(dragIdx, i);
                setDragIdx(null);
              }}
            >
              <span className="pa-shot__img">
                <Image src={src} alt={`Foto ${i + 1}`} fill sizes="(max-width: 809px) 45vw, 160px" />
              </span>
              {i < 2 && !compact ? <em className="pa-shot__tag">{i === 0 ? "Principal" : "Hover"}</em> : null}
              <span className="pa-shot__n">{i + 1}</span>
              <div className="pa-shot__actions">
                {i > 0 ? (
                  <button type="button" onClick={() => move(i, 0)} aria-label={`Definir foto ${i + 1} como principal`} title="Definir como principal">
                    <IStar />
                  </button>
                ) : null}
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para a esquerda`}>
                  ←
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === images.length - 1}
                  aria-label={`Mover foto ${i + 1} para a direita`}
                >
                  →
                </button>
                <button
                  type="button"
                  className="is-danger"
                  onClick={() => onChange(images.filter((_, k) => k !== i), src)}
                  aria-label={`Remover foto ${i + 1}`}
                  title="Remover"
                >
                  <ITrash />
                </button>
              </div>
            </li>
          ))}
          {uploading.map((u) => (
            <li key={u.key} className="pa-shot pa-shot--loading" data-error={u.error ? true : undefined}>
              <span className="pa-shot__img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.preview} alt="" />
              </span>
              <span className="pa-shot__state">
                {u.error ?? "Enviando…"}
                {u.error ? (
                  <button type="button" className="pa-link" onClick={() => setUploading((l) => l.filter((x) => x.key !== u.key))}>
                    Fechar
                  </button>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
