import { supabaseUrl } from "@/lib/supabase/env";
/** Fotos de produto no Supabase Storage (bucket público criado pela migração de produtos). */
export const PHOTO_BUCKET = "nxu-produtos";

const publicPrefix = () => {
  const base = supabaseUrl();
  return base ? `${base.replace(/\/$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/` : null;
};

/** Caminho do arquivo dentro do bucket, ou null se a URL não for do bucket. */
export function storagePathFromUrl(url: string): string | null {
  const prefix = publicPrefix();
  if (!prefix || !url.startsWith(prefix)) return null;
  const path = decodeURIComponent(url.slice(prefix.length));
  return /^[a-z0-9-]+\/[a-z0-9-]+\.(webp|jpe?g|png|avif)$/i.test(path) ? path : null;
}

/** Lado maior das fotos depois de otimizadas no navegador. */
export const PHOTO_MAX_SIDE = 2000;
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES = ["image/webp", "image/jpeg", "image/png", "image/avif"];

/** Imagem aceita no site: arquivo do próprio site (/loja/...) ou foto do bucket. */
export const isAllowedImage = (url: string) => url.startsWith("/loja/") || storagePathFromUrl(url) !== null;
