import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseConfigured, supabaseUrl } from "@/lib/supabase/env";
import {
  CATEGORY_SLUGS,
  COLLECTION_SLUGS,
  COLORS,
  MAX_COLOR_VARIANTS,
  STATIC_PRODUCTS,
  type ColorVariant,
  type CategorySlug,
  type CollectionSlug,
  type ColorSlug,
  type Product,
} from "./catalog";
import { DEFAULT_CONTENT, normalizeContent, type StoreContent } from "./content";
import { isAllowedImage } from "./photos";

/** Tag do cache do catálogo: o admin a invalida ao salvar um produto. */
export const CATALOG_TAG = "nxu-catalog";
/** Mesmo sem edição no admin, o catálogo é relido a cada 5 minutos. */
const CATALOG_TTL = 300;

export type ProductStatus = "active" | "draft" | "archived";

/** Linha da tabela public.nxu_products. */
export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collections: string[];
  color: string;
  /** [{ color, images }] das outras cores. Coluna nova (migração 20261211): pode faltar em bancos antigos. */
  variants?: { color?: unknown; images?: unknown }[] | null;
  price: number | string;
  compare_at: number | string | null;
  is_new: boolean;
  sizes: string[];
  details: { material?: string; care?: string; warranty?: string } | null;
  images: string[];
  complete_the_look: string[];
  status: ProductStatus;
  stock: number | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export const PRODUCT_COLUMNS_BASE =
  "id,slug,name,description,category,collections,color,price,compare_at,is_new,sizes,details,images,complete_the_look,status,stock,position,created_at,updated_at";
export const PRODUCT_COLUMNS = `${PRODUCT_COLUMNS_BASE},variants`;

/** Erro do PostgREST/Postgres quando a coluna `variants` ainda não existe (migração não aplicada). */
export const isMissingVariants = (e: { code?: string; message?: string } | null | undefined) =>
  !!e && (e.code === "42703" || e.code === "PGRST204") && /variants/.test(e.message ?? "");

export function parseVariants(raw: ProductRow["variants"], main: string): ColorVariant[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>([main]);
  const out: ColorVariant[] = [];
  for (const v of raw) {
    const color = typeof v?.color === "string" ? v.color : "";
    if (!(color in COLORS) || seen.has(color)) continue;
    seen.add(color);
    const images = Array.isArray(v.images) ? v.images.filter((u): u is string => typeof u === "string").slice(0, 12) : [];
    out.push({ color: color as ColorSlug, images });
  }
  return out.slice(0, MAX_COLOR_VARIANTS);
}

const isCategory = (v: string): v is CategorySlug => (CATEGORY_SLUGS as readonly string[]).includes(v);
const isCollection = (v: string): v is CollectionSlug => (COLLECTION_SLUGS as readonly string[]).includes(v);
const isColor = (v: string): v is ColorSlug => v in COLORS;

export function rowToProduct(r: ProductRow): Product {
  const compareAt = r.compare_at == null ? undefined : Number(r.compare_at);
  const details = r.details ?? {};
  return {
    slug: r.slug,
    name: r.name,
    description: r.description,
    category: isCategory(r.category) ? r.category : "acessorios",
    collections: (r.collections ?? []).filter(isCollection),
    color: isColor(r.color) ? r.color : "preto",
    variants: parseVariants(r.variants, r.color),
    price: Number(r.price),
    compareAt,
    isNew: r.is_new,
    sizes: r.sizes?.length ? r.sizes : undefined,
    details: details.material || details.care || details.warranty ? details : undefined,
    images: r.images ?? [],
    completeTheLook: r.complete_the_look?.length ? r.complete_the_look : undefined,
    addedAt: r.created_at.slice(0, 10),
  };
}

const configured = supabaseConfigured;

/**
 * Produtos ativos da loja. Usa o banco quando o Supabase está configurado e a tabela existe;
 * do contrário (ambiente local, migração ainda não aplicada) cai no catálogo estático.
 */
export const getCatalog = cache(async (): Promise<Product[]> => {
  if (!configured()) return STATIC_PRODUCTS;
  try {
    const supabase = createClient(supabaseUrl(), supabaseAnonKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, next: { tags: [CATALOG_TAG], revalidate: CATALOG_TTL } }),
      },
    });
    const query = (cols: string) =>
      supabase
        .from("nxu_products")
        .select(cols)
        .eq("status", "active")
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });
    let { data, error } = await query(PRODUCT_COLUMNS);
    // Banco sem a coluna de cores (migração 20261211 ainda não aplicada): segue sem variações.
    if (isMissingVariants(error)) ({ data, error } = await query(PRODUCT_COLUMNS_BASE));
    if (error || !data) {
      console.error("[loja] catálogo do banco indisponível, usando o estático:", error?.message);
      return STATIC_PRODUCTS;
    }
    return (data as unknown as ProductRow[]).map(rowToProduct);
  } catch (e) {
    console.error("[loja] falha ao ler o catálogo, usando o estático:", e);
    return STATIC_PRODUCTS;
  }
});

/** Tag do cache dos banners da loja: o admin a invalida ao salvar. */
export const CONTENT_TAG = "nxu-store-content";
export const CONTENT_KEY = "loja";

/**
 * Slides e banners da home. Sem Supabase, sem a tabela (migração 20261212 pendente) ou sem nada
 * salvo, usa o conteúdo padrão (as imagens originais em /public/loja).
 */
export const getStoreContent = cache(async (): Promise<StoreContent> => {
  if (!configured()) return DEFAULT_CONTENT;
  try {
    const supabase = createClient(supabaseUrl(), supabaseAnonKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, next: { tags: [CONTENT_TAG], revalidate: CATALOG_TTL } }),
      },
    });
    const { data, error } = await supabase.from("nxu_site_content").select("data").eq("key", CONTENT_KEY).maybeSingle();
    if (error) {
      console.error("[loja] banners do banco indisponíveis, usando o padrão:", error.message);
      return DEFAULT_CONTENT;
    }
    return data ? normalizeContent(data.data, isAllowedImage) : DEFAULT_CONTENT;
  } catch (e) {
    console.error("[loja] falha ao ler os banners, usando o padrão:", e);
    return DEFAULT_CONTENT;
  }
});
