"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  COLLECTIONS,
  COLORS,
  discountPct,
  isOnSale,
  SIZES,
  type ColorSlug,
  type Product,
  productColors,
} from "@/lib/loja/catalog";
import { ProductCard } from "./ProductCard";
import { ChevronDown, FilterIcon } from "./icons";
import { useStore } from "./StoreProvider";
import { Reveal } from "@/components/Reveal";

type CatSlug = (typeof CATEGORIES)[number]["slug"];

const SORTS = [
  { id: "relevancia", label: "Relevância" },
  { id: "az", label: "A-Z" },
  { id: "za", label: "Z-A" },
  { id: "menor", label: "Menor preço" },
  { id: "maior", label: "Maior preço" },
  { id: "recentes", label: "Mais recentes" },
  { id: "vendidos", label: "Mais vendidos" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

const PRICES = [
  { id: "ate-150", label: "Até R$ 150", test: (p: Product) => p.price < 150 },
  { id: "150-300", label: "R$ 150 – R$ 300", test: (p: Product) => p.price >= 150 && p.price <= 300 },
  { id: "acima-300", label: "Acima de R$ 300", test: (p: Product) => p.price > 300 },
];
const DISCOUNTS = [
  { id: "10-25", label: "10–25% off", test: (p: Product) => discountPct(p) >= 10 && discountPct(p) < 25 },
  { id: "25-50", label: "25–50% off", test: (p: Product) => discountPct(p) >= 25 && discountPct(p) <= 50 },
  { id: "50", label: "Acima de 50% off", test: (p: Product) => discountPct(p) > 50 },
];

type Filters = {
  tipo: string[];
  colecao: string[];
  cor: string[];
  tamanho: string[];
  preco: string[];
  desconto: string[];
};
const EMPTY: Filters = { tipo: [], colecao: [], cor: [], tamanho: [], preco: [], desconto: [] };

export function CatalogView({ category }: { category: CatSlug }) {
  const params = useSearchParams();
  const { products } = useStore();
  const [filters, setFilters] = useState<Filters>(() => ({ ...EMPTY, colecao: params.getAll("colecao") }));
  const [sort, setSort] = useState<SortId>("relevancia");
  const [sortOpen, setSortOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;
    const onDown = (e: MouseEvent) => !sortRef.current?.contains(e.target as Node) && setSortOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [sortOpen]);

  const base = useMemo(
    () =>
      products.filter((p) =>
        category === "todos" ? true : category === "sale" ? isOnSale(p) : p.category === category,
      ),
    [category, products],
  );

  const list = useMemo(() => {
    const f = filters;
    const out = base.filter(
      (p) =>
        (!f.tipo.length || f.tipo.includes(p.category)) &&
        (!f.colecao.length || f.colecao.some((c) => p.collections.includes(c as Product["collections"][number]))) &&
        (!f.cor.length || productColors(p).some((c) => f.cor.includes(c))) &&
        (!f.tamanho.length || f.tamanho.some((s) => p.sizes?.includes(s))) &&
        (!f.preco.length || PRICES.some((r) => f.preco.includes(r.id) && r.test(p))) &&
        (!f.desconto.length || DISCOUNTS.some((r) => f.desconto.includes(r.id) && r.test(p))),
    );
    const sorted = [...out];
    if (sort === "az") sorted.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "za") sorted.sort((a, b) => b.name.localeCompare(a.name, "pt-BR"));
    if (sort === "menor") sorted.sort((a, b) => a.price - b.price);
    if (sort === "maior") sorted.sort((a, b) => b.price - a.price);
    if (sort === "recentes") sorted.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    if (sort === "vendidos")
      sorted.sort((a, b) => Number(b.collections.includes("mais-vendidos")) - Number(a.collections.includes("mais-vendidos")));
    return sorted;
  }, [base, filters, sort]);

  const toggle = (k: keyof Filters, v: string) =>
    setFilters((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  const activeCount = Object.values(filters).reduce((n, a) => n + a.length, 0);
  const colors = Object.keys(COLORS) as ColorSlug[];

  const group = (k: keyof Filters, title: string, children: React.ReactNode) => (
    <fieldset className="lj-filter" key={k}>
      <legend>
        {title} ({filters[k].length})
      </legend>
      {children}
    </fieldset>
  );
  const check = (k: keyof Filters, v: string, label: string, swatch?: string) => (
    <label key={v} className="lj-check" data-swatch={swatch ? "" : undefined}>
      <input type="checkbox" checked={filters[k].includes(v)} onChange={() => toggle(k, v)} />
      {swatch ? <span className="lj-check__swatch" style={{ background: swatch }} /> : <span className="lj-check__box" />}
      {label}
    </label>
  );

  return (
    <div className="lj-catalog">
      <div className="lj-catalog__top">
        <div>
          <Reveal as="p" className="eyebrow lj-catalog__eyebrow" y={10}>
            {list.length} {list.length === 1 ? "produto" : "produtos"}
          </Reveal>
        <nav className="lj-tabs" aria-label="Categorias">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/loja/categoria/${c.slug}`} aria-current={c.slug === category ? "page" : undefined}>
              {c.label}
            </Link>
          ))}
        </nav>
        </div>
        <div className="lj-sort" ref={sortRef}>
          <button type="button" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen((v) => !v)}>
            <span className="muted">Ordenar por</span> {SORTS.find((s) => s.id === sort)?.label}
            <ChevronDown width={18} height={18} />
          </button>
          {sortOpen ? (
            <ul role="listbox" aria-label="Ordenar por">
              {SORTS.map((s) => (
                <li key={s.id} role="option" aria-selected={s.id === sort}>
                  <button
                    type="button"
                    onClick={() => {
                      setSort(s.id);
                      setSortOpen(false);
                    }}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <div className="lj-catalog__body">
        <aside className="lj-filters" data-open={filtersOpen || undefined}>
          <button type="button" className="lj-filters__toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
            <FilterIcon width={20} height={20} /> Filtros{activeCount ? ` (${activeCount})` : ""}
          </button>
          <div className="lj-filters__groups">
            {category === "todos" || category === "sale"
              ? group("tipo", "Tipo", <>
                  {check("tipo", "camisas", "Camisas")}
                  {check("tipo", "leggings", "Leggings")}
                  {check("tipo", "acessorios", "Acessórios")}
                </>)
              : null}
            {group("colecao", "Coleção", <>
              {COLLECTIONS.map((c) => (
                check("colecao", c.slug, c.label)
              ))}
            </>)}
            {group("cor", "Cor", <>
              {colors.map((c) => (
                check("cor", c, COLORS[c].label, COLORS[c].hex)
              ))}
            </>)}
            {group("tamanho", "Tamanho", <>
              <div className="lj-size-grid">
                {SIZES.map((s) => (
                  <label key={s} className="lj-size">
                    <input type="checkbox" checked={filters.tamanho.includes(s)} onChange={() => toggle("tamanho", s)} />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </>)}
            {group("preco", "Preço", <>
              {PRICES.map((r) => (
                check("preco", r.id, r.label)
              ))}
            </>)}
            {group("desconto", "Desconto", <>
              {DISCOUNTS.map((r) => (
                check("desconto", r.id, r.label)
              ))}
            </>)}
            {activeCount ? (
              <button type="button" className="lj-text-btn" onClick={() => setFilters(EMPTY)}>
                <span className="link">Limpar filtros</span>
              </button>
            ) : null}
          </div>
        </aside>

        <div className="lj-catalog__grid">
          {list.length ? (
            <div className="lj-grid lj-grid--3">
              {list.map((p, i) => (
                <ProductCard key={p.slug} product={p} sizes="(max-width: 809px) 50vw, 25vw" priority={i < 3} index={i % 3} />
              ))}
            </div>
          ) : (
            <div className="lj-empty">
              <p>Nenhum produto encontrado com esses filtros.</p>
              <button type="button" className="btn" data-cursor="join" onClick={() => setFilters(EMPTY)}>
                <span className="btn__label">Limpar filtros</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
