import "server-only";
import { getAdminContext } from "@/lib/admin-products";
import { DEFAULT_CONTENT, normalizeContent, type StoreContent } from "@/lib/loja/content";
import { CONTENT_KEY } from "@/lib/loja/data";
import { isAllowedImage } from "@/lib/loja/photos";

/** Conteúdo atual dos banners, lido sem cache para o editor. */
export async function getAdminStoreContent(): Promise<{ content: StoreContent; missing?: boolean }> {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return { content: DEFAULT_CONTENT };
  const { data, error } = await ctx.supabase.from("nxu_site_content").select("data").eq("key", CONTENT_KEY).maybeSingle();
  if (error) {
    const missing = error.code === "42P01" || error.code === "PGRST205" || /nxu_site_content/.test(error.message);
    return { content: DEFAULT_CONTENT, missing };
  }
  return { content: data ? normalizeContent(data.data, isAllowedImage) : DEFAULT_CONTENT };
}
