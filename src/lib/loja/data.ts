import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  CATEGORY_SLUGS,
  COLLECTION_SLUGS,
  COLORS,
  STATIC_PRODUCTS,
  type CategorySlug,
  type CollectionSlug,
  type ColorSlug,
  type Product,
} from "./catalog";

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

export const PRODUCT_COLUMNS =
  "id,slug,name,description,category,collections,color,price,compare_at,is_new,sizes,details,images,complete_the_look,status,stock,position,created_at,updated_at";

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

const configured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/**
 * Produtos ativos da loja. Usa o banco quando o Supabase está configurado e a tabela existe;
 * do contrário (ambiente local, migração ainda não aplicada) cai no catálogo estático.
 */
export const getCatalog = cache(async (): Promise<Product[]> => {
  if (!configured()) return STATIC_PRODUCTS;
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => fetch(input, { ...init, next: { tags: [CATALOG_TAG], revalidate: CATALOG_TTL } }),
      },
    });
    const { data, error } = await supabase
      .from("nxu_products")
      .select(PRODUCT_COLUMNS)
      .eq("status", "active")
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    if (error || !data) {
      console.error("[loja] catálogo do banco indisponível, usando o estático:", error?.message);
      return STATIC_PRODUCTS;
    }
    return (data as ProductRow[]).map(rowToProduct);
  } catch (e) {
    console.error("[loja] falha ao ler o catálogo, usando o estático:", e);
    return STATIC_PRODUCTS;
  }
});
