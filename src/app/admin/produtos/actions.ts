"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminContext } from "@/lib/admin-products";
import { CATEGORY_SLUGS, COLLECTION_SLUGS, COLORS, MAX_COLOR_VARIANTS } from "@/lib/loja/catalog";
import { CATALOG_TAG, isMissingVariants, type ProductStatus } from "@/lib/loja/data";
import { PHOTO_BUCKET, storagePathFromUrl } from "@/lib/loja/photos";

export type ProductInput = {
  id?: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collections: string[];
  /** Cor principal (fotos em `images`). */
  color: string;
  /** Outras cores, cada uma com as próprias fotos. */
  variants: { color: string; images: string[] }[];
  price: number;
  compareAt: number | null;
  isNew: boolean;
  sizes: string[];
  details: { material?: string; care?: string; warranty?: string };
  images: string[];
  completeTheLook: string[];
  status: ProductStatus;
  stock: number | null;
  /** Fotos do Storage retiradas do produto: são apagadas depois de salvar. */
  removedImages: string[];
};

export type SaveResult = { ok: true; id: string } | { ok: false; error: string; fields?: Record<string, string> };

const STATUSES: ProductStatus[] = ["active", "draft", "archived"];
const DEMO_ERROR = "Modo demonstração: configure o Supabase para salvar alterações.";

function refreshStore() {
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidatePath("/loja", "layout");
  revalidatePath("/admin/produtos", "layout");
}

const isAllowedImage = (url: string) => url.startsWith("/loja/") || storagePathFromUrl(url) !== null;
const VARIANTS_MIGRATION =
  "Para salvar mais de uma cor, aplique supabase/migrations/20261211000000_nxu_product_variants.sql no Supabase.";

/** Todas as fotos de uma linha (principais + das cores). */
const allImages = (r: { images?: string[] | null; variants?: { images?: unknown }[] | null }) => [
  ...(r.images ?? []),
  ...(Array.isArray(r.variants) ? r.variants.flatMap((v) => (Array.isArray(v?.images) ? (v.images as string[]) : [])) : []),
];

function validate(input: ProductInput) {
  const fields: Record<string, string> = {};
  const name = input.name.trim().replace(/\s+/g, " ");
  const slug = input.slug.trim().toLowerCase();
  if (name.length < 2 || name.length > 120) fields.name = "Use de 2 a 120 caracteres.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) fields.slug = "Só letras minúsculas, números e hífens.";
  if (input.description.length > 2000) fields.description = "Máximo de 2000 caracteres.";
  if (!(CATEGORY_SLUGS as readonly string[]).includes(input.category)) fields.category = "Escolha uma categoria.";
  if (!(input.color in COLORS)) fields.color = "Escolha uma cor.";
  const variants = input.variants.filter((v) => v.color !== input.color);
  if (
    variants.length > MAX_COLOR_VARIANTS ||
    new Set(variants.map((v) => v.color)).size !== variants.length ||
    !variants.every((v) => v.color in COLORS)
  )
    fields.color = "Cores inválidas.";
  else if (!variants.every((v) => v.images.length <= 12 && v.images.every(isAllowedImage)))
    fields.color = "Fotos de cor inválidas (máximo 12 por cor).";
  if (!Number.isFinite(input.price) || input.price < 0) fields.price = "Informe um preço válido.";
  if (input.compareAt != null && (!Number.isFinite(input.compareAt) || input.compareAt <= input.price))
    fields.compareAt = "O preço “de” precisa ser maior que o preço atual.";
  if (input.stock != null && (!Number.isInteger(input.stock) || input.stock < 0)) fields.stock = "Estoque inválido.";
  if (!STATUSES.includes(input.status)) fields.status = "Status inválido.";
  if (input.images.length > 12 || !input.images.every(isAllowedImage)) fields.images = "Fotos inválidas (máximo 12).";
  if (input.status === "active" && input.images.length === 0) fields.images = "Adicione ao menos uma foto para publicar.";
  if (input.sizes.length > 12) fields.sizes = "Máximo de 12 tamanhos.";
  return {
    fields,
    row: {
      slug,
      name,
      description: input.description.trim(),
      category: input.category,
      collections: input.collections.filter((c) => (COLLECTION_SLUGS as readonly string[]).includes(c)),
      color: input.color,
      variants: variants.map((v) => ({ color: v.color, images: v.images })),
      price: Math.round(input.price * 100) / 100,
      compare_at: input.compareAt == null ? null : Math.round(input.compareAt * 100) / 100,
      is_new: input.isNew,
      sizes: input.sizes.map((s) => s.trim()).filter(Boolean),
      details: Object.fromEntries(
        Object.entries(input.details).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => [k, v!.trim()]),
      ),
      images: input.images,
      complete_the_look: input.completeTheLook.filter((s) => s !== slug).slice(0, 6),
      status: input.status,
      stock: input.stock,
    },
  };
}

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  const ctx = await getAdminContext();
  if (ctx.mode === "demo") return { ok: false, error: DEMO_ERROR };
  if (ctx.mode !== "live") return { ok: false, error: "Sessão expirada. Entre de novo." };

  const { fields, row } = validate(input);
  if (Object.keys(fields).length) return { ok: false, error: "Revise os campos destacados.", fields };

  const write = (r: Partial<typeof row>) =>
    input.id
      ? ctx.supabase.from("nxu_products").update(r).eq("id", input.id).select("id").single()
      : ctx.supabase.from("nxu_products").insert(r).select("id").single();
  let { data, error } = await write(row);
  if (isMissingVariants(error)) {
    // Banco sem a coluna de cores: salva o resto se não houver cores extras.
    if (row.variants.length) return { ok: false, error: VARIANTS_MIGRATION, fields: { color: "Migração de cores pendente." } };
    const { variants: _omit, ...rest } = row;
    void _omit;
    ({ data, error } = await write(rest));
  }
  if (error || !data) {
    if (error?.code === "23505") return { ok: false, error: "Já existe um produto com esse endereço.", fields: { slug: "Endereço em uso." } };
    return { ok: false, error: error?.message ?? "Não foi possível salvar." };
  }

  const kept = new Set(allImages(row));
  const stale = input.removedImages
    .filter((u) => !kept.has(u))
    .map(storagePathFromUrl)
    .filter((p): p is string => !!p);
  if (stale.length) await ctx.supabase.storage.from(PHOTO_BUCKET).remove(stale);

  refreshStore();
  return { ok: true, id: data.id as string };
}

export async function setProductStatus(id: string, status: ProductStatus): Promise<SaveResult> {
  const ctx = await getAdminContext();
  if (ctx.mode === "demo") return { ok: false, error: DEMO_ERROR };
  if (ctx.mode !== "live") return { ok: false, error: "Sessão expirada. Entre de novo." };
  if (!STATUSES.includes(status)) return { ok: false, error: "Status inválido." };

  if (status === "active") {
    const { data } = await ctx.supabase.from("nxu_products").select("images").eq("id", id).single();
    if (!data?.images?.length) return { ok: false, error: "Adicione ao menos uma foto antes de publicar." };
  }
  const { error } = await ctx.supabase.from("nxu_products").update({ status }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshStore();
  return { ok: true, id };
}

export async function deleteProduct(id: string): Promise<SaveResult> {
  const ctx = await getAdminContext();
  if (ctx.mode === "demo") return { ok: false, error: DEMO_ERROR };
  if (ctx.mode !== "live") return { ok: false, error: "Sessão expirada. Entre de novo." };

  let { data, error } = await ctx.supabase.from("nxu_products").delete().eq("id", id).select("images,variants").single();
  if (isMissingVariants(error)) ({ data, error } = await ctx.supabase.from("nxu_products").delete().eq("id", id).select("images").single());
  if (error || !data) return { ok: false, error: error?.message ?? "Produto não encontrado." };
  const paths = allImages(data as { images?: string[]; variants?: { images?: unknown }[] })
    .map(storagePathFromUrl)
    .filter((p): p is string => !!p);
  if (paths.length) await ctx.supabase.storage.from(PHOTO_BUCKET).remove(paths);
  refreshStore();
  return { ok: true, id };
}
