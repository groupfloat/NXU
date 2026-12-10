import { categoryLabel, type CategorySlug } from "@/lib/loja/catalog";
import type { ProductStatus } from "@/lib/loja/data";

export const CATEGORY_COLORS: Record<string, string> = {
  camisas: "#f2803a",
  leggings: "#d9506e",
  acessorios: "#4a72f0",
};

export const STATUS_LABEL: Record<ProductStatus, string> = {
  active: "Ativo",
  draft: "Rascunho",
  archived: "Arquivado",
};

export const STATUS_HINT: Record<ProductStatus, string> = {
  active: "Visível na loja",
  draft: "Só no painel",
  archived: "Fora da loja",
};

export const catLabel = (c: string) => categoryLabel(c as CategorySlug);

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (v: number | string | null | undefined) => (v == null ? "—" : brl.format(Number(v)));

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });
export const shortDate = (iso: string) => dateFmt.format(new Date(iso)).replace(".", "");

/** "há 3 dias", "hoje"… para a coluna de atualização. */
export function relative(iso: string, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  return shortDate(iso);
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
