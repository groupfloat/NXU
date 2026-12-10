import "server-only";
import { cache } from "react";
import { createSessionClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin-query";
import { STATIC_PRODUCTS } from "@/lib/loja/catalog";
import { isMissingVariants, PRODUCT_COLUMNS, PRODUCT_COLUMNS_BASE, type ProductRow } from "@/lib/loja/data";

export type AdminContext =
  | { mode: "live"; email: string; supabase: Awaited<ReturnType<typeof createSessionClient>> }
  /** Sem Supabase em desenvolvimento: o painel abre com o catálogo estático, só leitura. */
  | { mode: "demo"; email: string }
  | { mode: "unconfigured" }
  | { mode: "anonymous" }
  | { mode: "denied"; email: string };

export const getAdminContext = cache(async (): Promise<AdminContext> => {
  if (!isSupabaseConfigured()) {
    return process.env.NODE_ENV === "production" ? { mode: "unconfigured" } : { mode: "demo", email: "demo@nxu.local" };
  }
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { mode: "anonymous" };
  if (!(await isAdmin(supabase))) return { mode: "denied", email: user.email ?? "" };
  return { mode: "live", email: user.email ?? "", supabase };
});

const demoRows = (): ProductRow[] =>
  STATIC_PRODUCTS.map((p, i) => ({
    id: p.slug,
    slug: p.slug,
    name: p.name,
    description: p.description,
    category: p.category,
    collections: p.collections,
    color: p.color,
    variants: p.variants ?? [],
    price: p.price,
    compare_at: p.compareAt ?? null,
    is_new: !!p.isNew,
    sizes: p.sizes ?? [],
    details: p.details ?? {},
    images: p.images,
    complete_the_look: p.completeTheLook ?? [],
    status: "active",
    stock: null,
    position: i,
    created_at: `${p.addedAt}T15:00:00.000Z`,
    updated_at: `${p.addedAt}T15:00:00.000Z`,
  }));

/** Todos os produtos (inclusive rascunhos e arquivados) para o painel. */
export const listAdminProducts = cache(async (): Promise<{ rows: ProductRow[]; error?: string; variantsMissing?: boolean }> => {
  const ctx = await getAdminContext();
  if (ctx.mode === "demo") return { rows: demoRows() };
  if (ctx.mode !== "live") return { rows: [] };
  const query = (cols: string) =>
    ctx.supabase
      .from("nxu_products")
      .select(cols)
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
  let { data, error } = await query(PRODUCT_COLUMNS);
  const variantsMissing = isMissingVariants(error);
  if (variantsMissing) ({ data, error } = await query(PRODUCT_COLUMNS_BASE));
  if (error) {
    const missing = error.code === "42P01" || /nxu_products/.test(error.message);
    return {
      rows: [],
      error: missing
        ? "A tabela de produtos ainda não existe. Aplique supabase/migrations/20261210000000_nxu_products.sql."
        : error.message,
    };
  }
  return { rows: (data as unknown as ProductRow[]) ?? [], variantsMissing };
});
