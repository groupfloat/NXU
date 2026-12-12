"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, PHOTO_MAX_BYTES, PHOTO_MAX_SIDE, PHOTO_TYPES } from "@/lib/loja/photos";

/** Redimensiona para no máximo PHOTO_MAX_SIDE e converte para WebP de alta qualidade. */
export async function optimize(file: File, maxSide = PHOTO_MAX_SIDE): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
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

export const extOf = (type: string) => (type === "image/jpeg" ? "jpg" : type.split("/")[1] ?? "webp");

/** Otimiza e envia uma foto para o bucket. Devolve a URL pública ou lança um erro com mensagem amigável. */
export async function uploadPhoto(file: File, folder: string, maxSide = PHOTO_MAX_SIDE): Promise<string> {
  if (!PHOTO_TYPES.includes(file.type)) throw new Error("Use JPG, PNG, WebP ou AVIF.");
  if (file.size > 40 * 1024 * 1024) throw new Error("Arquivo acima de 40 MB.");
  let blob: Blob;
  try {
    blob = await optimize(file, maxSide);
  } catch {
    throw new Error("Não foi possível ler esta imagem.");
  }
  if (blob.size > PHOTO_MAX_BYTES) throw new Error("Mesmo otimizada, a foto passou de 10 MB.");
  const supabase = createBrowserSupabase();
  const path = `${folder}/${crypto.randomUUID()}.${extOf(blob.type)}`;
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
