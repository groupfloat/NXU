"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminContext } from "@/lib/admin-products";
import { CONTENT_KEY, CONTENT_TAG } from "@/lib/loja/data";
import { contentImages, isSafeHref, MAX_SLIDES, normalizeContent, type StoreContent } from "@/lib/loja/content";
import { isAllowedImage, PHOTO_BUCKET, storagePathFromUrl } from "@/lib/loja/photos";

export type ContentResult = { ok: true } | { ok: false; error: string };

const MIGRATION =
  "A tabela de banners ainda não existe. Aplique supabase/migrations/20261212000000_nxu_site_content.sql no Supabase.";

export async function saveStoreContent(input: StoreContent): Promise<ContentResult> {
  const ctx = await getAdminContext();
  if (ctx.mode === "demo") return { ok: false, error: "Modo demonstração: configure o Supabase para salvar alterações." };
  if (ctx.mode !== "live") return { ok: false, error: "Sessão expirada. Entre de novo." };

  if (!Array.isArray(input.slides) || !input.slides.length) return { ok: false, error: "Deixe ao menos um slide." };
  if (input.slides.length > MAX_SLIDES) return { ok: false, error: `Máximo de ${MAX_SLIDES} slides.` };
  if (input.slides.some((s) => !s.image)) return { ok: false, error: "Todo slide precisa de uma imagem." };
  const images = contentImages(input);
  if (!images.every(isAllowedImage)) return { ok: false, error: "Alguma imagem é inválida. Envie de novo." };
  const hrefs = [...input.slides.filter((s) => s.ctaLabel.trim()).map((s) => s.ctaHref), ...input.tiles.map((t) => t.href)];
  if (!hrefs.every((h) => isSafeHref(h.trim())))
    return { ok: false, error: "Links precisam começar com / (página da loja) ou https://." };

  // Normaliza (limites de tamanho, foco válido) antes de gravar.
  const data = normalizeContent(input, isAllowedImage);

  // Imagens salvas antes desta edição (lidas do banco, não do navegador).
  const { data: before } = await ctx.supabase.from("nxu_site_content").select("data").eq("key", CONTENT_KEY).maybeSingle();
  const previousImages = before ? contentImages(normalizeContent(before.data, isAllowedImage)) : [];

  const { error } = await ctx.supabase
    .from("nxu_site_content")
    .upsert({ key: CONTENT_KEY, data, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) {
    const missing = error.code === "42P01" || error.code === "PGRST205" || /nxu_site_content/.test(error.message);
    return { ok: false, error: missing ? MIGRATION : error.message };
  }

  // Apaga do bucket as imagens de banner que deixaram de ser usadas.
  const kept = new Set(contentImages(data));
  const stale = previousImages
    .filter((u) => !kept.has(u))
    .map(storagePathFromUrl)
    .filter((p): p is string => !!p && p.startsWith("banners/"));
  if (stale.length) await ctx.supabase.storage.from(PHOTO_BUCKET).remove(stale);

  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/loja", "layout");
  revalidatePath("/admin/produtos/banners");
  return { ok: true };
}
