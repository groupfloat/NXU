"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { deleteProduct, saveProduct, type ProductInput } from "@/app/admin/produtos/actions";
import { CATEGORIES, COLLECTIONS, COLORS, MAX_COLOR_VARIANTS, PLACEHOLDER_IMAGE, SIZES, type ColorSlug } from "@/lib/loja/catalog";
import type { ProductRow, ProductStatus } from "@/lib/loja/data";
import { money, slugify, STATUS_HINT, STATUS_LABEL } from "./format";
import { IArrowLeft, IExternal, ITrash } from "./icons";
import { PhotoManager } from "./PhotoManager";
import { useToast } from "./Toast";

type Option = { slug: string; name: string };

const EMPTY: ProductInput = {
  slug: "",
  name: "",
  description: "",
  category: "camisas",
  collections: [],
  color: "preto",
  variants: [],
  price: 0,
  compareAt: null,
  isNew: true,
  sizes: [...SIZES],
  details: {},
  images: [],
  completeTheLook: [],
  status: "draft",
  stock: null,
  removedImages: [],
};

const fromRow = (r: ProductRow): ProductInput => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  description: r.description,
  category: r.category,
  collections: r.collections,
  color: r.color,
  variants: Array.isArray(r.variants)
    ? r.variants
        .filter((v) => typeof v?.color === "string" && v.color !== r.color)
        .map((v) => ({ color: v.color as string, images: Array.isArray(v.images) ? (v.images as string[]) : [] }))
    : [],
  price: Number(r.price),
  compareAt: r.compare_at == null ? null : Number(r.compare_at),
  isNew: r.is_new,
  sizes: r.sizes,
  details: r.details ?? {},
  images: r.images,
  completeTheLook: r.complete_the_look,
  status: r.status,
  stock: r.stock,
  removedImages: [],
});

/** "289,90" ou "289.90" → 289.9; vazio → null. */
const parseMoney = (s: string) => {
  const t = s.trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) ? n : NaN;
};
const showMoney = (n: number | null) => (n == null ? "" : n.toFixed(2).replace(".", ","));

const STATUSES: ProductStatus[] = ["active", "draft", "archived"];
const CAT_OPTIONS = CATEGORIES.filter((c) => c.slug !== "todos" && c.slug !== "sale");
const DETAIL_FIELDS = [
  { key: "material", label: "Material", placeholder: "Ex.: 100% algodão. Feito no Brasil." },
  { key: "care", label: "Cuidados", placeholder: "Ex.: Lavar em água fria, ciclo delicado." },
  { key: "warranty", label: "Garantia", placeholder: "Ex.: Troca grátis em até 30 dias." },
] as const;

export function ProductEditor({
  row,
  others,
  demo,
  variantsMissing,
}: {
  row?: ProductRow;
  /** Outros produtos, para "Complete o look". */
  others: Option[];
  demo: boolean;
  /** Banco ainda sem a coluna de cores (migração 20261211 pendente). */
  variantsMissing?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const initial = useMemo(() => (row ? fromRow(row) : EMPTY), [row]);
  const [p, setP] = useState<ProductInput>(initial);
  const [priceText, setPriceText] = useState(row ? showMoney(Number(row.price)) : "");
  const [compareText, setCompareText] = useState(showMoney(initial.compareAt));
  const [slugTouched, setSlugTouched] = useState(!!row);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [hoverPreview, setHoverPreview] = useState(false);
  const [customSize, setCustomSize] = useState("");

  const dirty = JSON.stringify(p) !== JSON.stringify(initial);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => {
    setP((x) => ({ ...x, [k]: v }));
    setFields((f) => (f[k as string] ? { ...f, [k as string]: "" } : f));
  };
  const toggle = (k: "collections" | "sizes" | "completeTheLook", v: string) =>
    set(k, p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]);

  const ALL_COLORS = Object.keys(COLORS) as ColorSlug[];
  const colorLabel = (c: string) => COLORS[c as ColorSlug]?.label ?? c;
  const colorHex = (c: string) => COLORS[c as ColorSlug]?.hex ?? "#ccc";
  const clearColorError = () => setFields((f) => (f.color ? { ...f, color: "" } : f));

  /** Liga/desliga uma cor extra. A principal só sai trocando de principal antes. */
  const toggleColor = (c: ColorSlug) => {
    if (c === p.color) return;
    clearColorError();
    setP((x) => {
      const has = x.variants.find((v) => v.color === c);
      if (has)
        return {
          ...x,
          variants: x.variants.filter((v) => v.color !== c),
          removedImages: [...x.removedImages, ...has.images],
        };
      if (x.variants.length >= MAX_COLOR_VARIANTS) return x;
      return { ...x, variants: [...x.variants, { color: c, images: [] }] };
    });
  };

  /** Torna uma cor a principal: as fotos dela passam para o card Fotos (e vice-versa). */
  const makePrincipal = (c: string) => {
    clearColorError();
    setP((x) => {
      const i = x.variants.findIndex((v) => v.color === c);
      if (i < 0) return x;
      const v = x.variants[i];
      const swap = v.images.length > 0;
      const next = [...x.variants];
      next[i] = { color: x.color, images: swap ? x.images : [] };
      return { ...x, color: c, images: swap ? v.images : x.images, variants: next };
    });
  };

  const setVariantImages = (c: string, images: string[], removed?: string) =>
    setP((x) => ({
      ...x,
      variants: x.variants.map((v) => (v.color === c ? { ...v, images } : v)),
      removedImages: removed ? [...x.removedImages, removed] : x.removedImages,
    }));

  const price = parseMoney(priceText);
  const compare = parseMoney(compareText);
  const off = price && compare && compare > price ? Math.round((1 - price / compare) * 100) : 0;

  const submit = (status?: ProductStatus) => {
    const local: Record<string, string> = {};
    if (price == null || Number.isNaN(price)) local.price = "Informe o preço.";
    if (Number.isNaN(compare)) local.compareAt = "Valor inválido.";
    if (Object.keys(local).length) {
      setFields(local);
      setFormError("Revise os campos destacados.");
      return;
    }
    const payload: ProductInput = { ...p, status: status ?? p.status, price: price!, compareAt: compare ?? null };
    startSave(async () => {
      setFormError(null);
      const r = await saveProduct(payload);
      if (!r.ok) {
        setFields(r.fields ?? {});
        setFormError(r.error);
        toast(r.error, "error");
        return;
      }
      toast(row ? "Alterações salvas." : "Produto criado.");
      if (!row) router.replace(`/admin/produtos/${r.id}`);
      else {
        setP((x) => ({ ...x, status: payload.status, removedImages: [] }));
        router.refresh();
      }
    });
  };

  const remove = () => {
    if (!row || !confirm(`Excluir “${row.name}” e as fotos dele? Essa ação não pode ser desfeita.`)) return;
    startDelete(async () => {
      const r = await deleteProduct(row.id);
      if (!r.ok) return toast(r.error, "error");
      toast("Produto excluído.");
      router.replace("/admin/produtos/lista");
    });
  };

  const err = (k: string) => (fields[k] ? <p className="pa-field-error">{fields[k]}</p> : null);
  const main = p.images[0] ?? PLACEHOLDER_IMAGE;
  const hover = p.images[1];

  return (
    <form
      className="pa-editor"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="pa-editor__main">
        <section className="pa-card pa-form-card" id="fotos" aria-labelledby="f-photos">
          <header className="pa-card__head">
            <h2 id="f-photos">
              Fotos <span>({p.images.length}/12)</span>
            </h2>
            <p className="pa-muted">Arraste para reordenar · a 1ª é a principal e a 2ª aparece no hover</p>
          </header>
          <PhotoManager
            images={p.images}
            folder={p.slug || slugify(p.name)}
            disabled={demo}
            error={fields.images}
            onChange={(images, removed) =>
              setP((x) => ({
                ...x,
                images,
                removedImages: removed ? [...x.removedImages, removed] : x.removedImages,
              }))
            }
          />
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-info">
          <header className="pa-card__head">
            <h2 id="f-info">Informações</h2>
          </header>
          <div className="pa-grid2">
            <label className="pa-input pa-span2">
              <span>Nome</span>
              <input
                value={p.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setP((x) => ({ ...x, name, slug: slugTouched ? x.slug : slugify(name) }));
                }}
                placeholder="Ex.: Legging Canyon"
                aria-invalid={!!fields.name}
                required
              />
              {err("name")}
            </label>
            <label className="pa-input pa-span2">
              <span>Endereço na loja</span>
              <div className="pa-affix">
                <em>/loja/produto/</em>
                <input
                  value={p.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", slugify(e.target.value));
                  }}
                  aria-invalid={!!fields.slug}
                  required
                />
              </div>
              {err("slug")}
            </label>
            <label className="pa-input pa-span2">
              <span>Descrição</span>
              <textarea
                rows={3}
                value={p.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Uma ou duas frases sobre a peça."
                maxLength={2000}
              />
              {err("description")}
            </label>
            <label className="pa-input">
              <span>Categoria</span>
              <select value={p.category} onChange={(e) => set("category", e.target.value)}>
                {CAT_OPTIONS.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
              {err("category")}
            </label>
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-price">
          <header className="pa-card__head">
            <h2 id="f-price">Preço e estoque</h2>
            {off ? <span className="pa-chip" data-k="sale">−{off}% · entra na Sale</span> : null}
          </header>
          <div className="pa-grid3">
            <label className="pa-input">
              <span>Preço</span>
              <div className="pa-affix">
                <em>R$</em>
                <input inputMode="decimal" value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder="0,00" aria-invalid={!!fields.price} />
              </div>
              {err("price")}
            </label>
            <label className="pa-input">
              <span>Preço “de” (opcional)</span>
              <div className="pa-affix">
                <em>R$</em>
                <input inputMode="decimal" value={compareText} onChange={(e) => setCompareText(e.target.value)} placeholder="Sem promoção" aria-invalid={!!fields.compareAt} />
              </div>
              {err("compareAt")}
            </label>
            <label className="pa-input">
              <span>Estoque (opcional)</span>
              <input
                inputMode="numeric"
                value={p.stock ?? ""}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  set("stock", v ? Number(v) : null);
                }}
                placeholder="Não controlar"
                aria-invalid={!!fields.stock}
              />
              {err("stock")}
            </label>
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-colors">
          <header className="pa-card__head">
            <h2 id="f-colors">
              Cores <span>({1 + p.variants.length})</span>
            </h2>
            <p className="pa-muted">A principal usa as fotos do card Fotos · as outras podem ter fotos próprias</p>
          </header>
          <div className="pa-pills" role="group" aria-label="Cores disponíveis">
            {ALL_COLORS.map((c) => {
              const principal = c === p.color;
              const on = principal || p.variants.some((v) => v.color === c);
              return (
                <button
                  key={c}
                  type="button"
                  className="pa-pill pa-pill--color"
                  aria-pressed={on}
                  data-principal={principal || undefined}
                  title={principal ? "Cor principal: torne outra cor principal para removê-la" : undefined}
                  onClick={() => toggleColor(c)}
                >
                  <i style={{ background: colorHex(c) }} aria-hidden="true" />
                  {colorLabel(c)}
                </button>
              );
            })}
          </div>
          {err("color")}
          {variantsMissing && p.variants.length ? (
            <p className="pa-alert pa-alert--sm">
              Para salvar mais de uma cor, aplique a migração <code>20261211000000_nxu_product_variants.sql</code> no Supabase.
            </p>
          ) : null}

          <ul className="pa-variants">
            <li className="pa-variant">
              <div className="pa-variant__head">
                <i className="pa-variant__dot" style={{ background: colorHex(p.color) }} aria-hidden="true" />
                <strong>{colorLabel(p.color)}</strong>
                <span className="pa-chip">Principal</span>
                <span className="pa-muted pa-variant__meta">
                  {p.images.length ? `${p.images.length} foto${p.images.length > 1 ? "s" : ""} no card Fotos` : "Envie as fotos no card Fotos"}
                </span>
                <a href="#fotos" className="pa-link">
                  Ver fotos
                </a>
              </div>
            </li>
            {p.variants.map((v) => (
              <li key={v.color} className="pa-variant">
                <div className="pa-variant__head">
                  <i className="pa-variant__dot" style={{ background: colorHex(v.color) }} aria-hidden="true" />
                  <strong>{colorLabel(v.color)}</strong>
                  <span className="pa-muted pa-variant__meta">
                    {v.images.length
                      ? `${v.images.length}/12 foto${v.images.length > 1 ? "s" : ""}`
                      : "Sem fotos próprias: a loja mostra as da cor principal"}
                  </span>
                  <button type="button" className="pa-link" onClick={() => makePrincipal(v.color)}>
                    Tornar principal
                  </button>
                  <button
                    type="button"
                    className="pa-icon-btn is-danger"
                    onClick={() => toggleColor(v.color as ColorSlug)}
                    aria-label={`Remover a cor ${colorLabel(v.color)}`}
                    title="Remover cor"
                  >
                    <ITrash />
                  </button>
                </div>
                <PhotoManager
                  compact
                  images={v.images}
                  folder={p.slug || slugify(p.name)}
                  disabled={demo}
                  onChange={(images, removed) => setVariantImages(v.color, images, removed)}
                />
              </li>
            ))}
          </ul>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-var">
          <header className="pa-card__head">
            <h2 id="f-var">Tamanhos</h2>
            <p className="pa-muted">Sem tamanhos, a loja não pede seleção (acessórios)</p>
          </header>
          <div className="pa-pills">
            {[...SIZES, ...p.sizes.filter((s) => !SIZES.includes(s))].map((s) => (
              <button key={s} type="button" className="pa-pill" aria-pressed={p.sizes.includes(s)} onClick={() => toggle("sizes", s)}>
                {s}
              </button>
            ))}
            <span className="pa-pill-add">
              <input
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value.toUpperCase().slice(0, 8))}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const v = customSize.trim();
                  if (v && !p.sizes.includes(v)) set("sizes", [...p.sizes, v]);
                  setCustomSize("");
                }}
                placeholder="+ Outro (Enter)"
                aria-label="Adicionar tamanho"
              />
            </span>
          </div>
          {err("sizes")}
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-details">
          <header className="pa-card__head">
            <h2 id="f-details">Detalhes</h2>
            <p className="pa-muted">Abas Material, Cuidados e Garantia na página do produto</p>
          </header>
          <div className="pa-grid3">
            {DETAIL_FIELDS.map((d) => (
              <label key={d.key} className="pa-input">
                <span>{d.label}</span>
                <textarea
                  rows={3}
                  value={p.details[d.key] ?? ""}
                  placeholder={d.placeholder}
                  onChange={(e) => set("details", { ...p.details, [d.key]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-show">
          <header className="pa-card__head">
            <h2 id="f-show">Vitrine</h2>
          </header>
          <div className="pa-input">
            <span>Coleções na home</span>
            <div className="pa-pills">
              {COLLECTIONS.map((c) => (
                <button key={c.slug} type="button" className="pa-pill" aria-pressed={p.collections.includes(c.slug)} onClick={() => toggle("collections", c.slug)}>
                  {c.label}
                </button>
              ))}
              <button type="button" className="pa-pill" aria-pressed={p.isNew} onClick={() => set("isNew", !p.isNew)}>
                Selo “Novo”
              </button>
            </div>
          </div>
          <div className="pa-input">
            <span>Complete o look (até 6)</span>
            <div className="pa-pills pa-pills--wrap">
              {others.map((o) => (
                <button
                  key={o.slug}
                  type="button"
                  className="pa-pill pa-pill--soft"
                  aria-pressed={p.completeTheLook.includes(o.slug)}
                  disabled={!p.completeTheLook.includes(o.slug) && p.completeTheLook.length >= 6}
                  onClick={() => toggle("completeTheLook", o.slug)}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <aside className="pa-editor__side">
        <section className="pa-card pa-form-card" aria-labelledby="f-status">
          <header className="pa-card__head">
            <h2 id="f-status">Publicação</h2>
          </header>
          <div className="pa-seg" role="radiogroup" aria-label="Status">
            {STATUSES.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={p.status === s} data-s={s} onClick={() => set("status", s)}>
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
          <p className="pa-muted pa-seg__hint">{STATUS_HINT[p.status]}</p>
          {err("status")}
          {formError ? <p className="pa-alert pa-alert--sm">{formError}</p> : null}
          <div className="pa-save">
            <button type="submit" className="pa-btn pa-btn--dark pa-btn--block" disabled={saving || demo}>
              {saving ? "Salvando…" : row ? "Salvar alterações" : "Criar produto"}
            </button>
            {p.status !== "active" ? (
              <button type="button" className="pa-btn pa-btn--block" disabled={saving || demo} onClick={() => submit("active")}>
                Salvar e publicar
              </button>
            ) : null}
            {demo ? <p className="pa-muted pa-center">Salvar fica disponível com o Supabase configurado.</p> : null}
            {dirty && !demo ? <p className="pa-muted pa-center">Alterações não salvas</p> : null}
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="f-preview">
          <header className="pa-card__head">
            <h2 id="f-preview">Prévia do card</h2>
            {row && row.status === "active" ? (
              <a href={`/loja/produto/${row.slug}`} target="_blank" rel="noreferrer" className="pa-link">
                Ver na loja <IExternal />
              </a>
            ) : null}
          </header>
          <div className="pa-preview" onMouseEnter={() => setHoverPreview(true)} onMouseLeave={() => setHoverPreview(false)}>
            <span className="pa-preview__img">
              <Image src={main} alt="" fill sizes="280px" />
              {hover ? <Image src={hover} alt="" fill sizes="280px" className="pa-preview__hover" data-on={hoverPreview || undefined} /> : null}
              {off ? <em>−{off}%</em> : p.isNew ? <em>Novo</em> : null}
            </span>
            <span className="pa-preview__row">
              <strong>{p.name || "Nome do produto"}</strong>
              <span>
                {off ? <s>{money(compare)}</s> : null} {price != null && !Number.isNaN(price) ? money(price) : "R$ —"}
              </span>
            </span>
          </div>
        </section>

        {row ? (
          <section className="pa-card pa-form-card pa-danger">
            <p>
              <strong>Excluir produto</strong>
              <br />
              <span className="pa-muted">Remove o produto e as fotos enviadas. Para só tirar da loja, use Arquivado.</span>
            </p>
            <button type="button" className="pa-btn pa-btn--danger" onClick={remove} disabled={deleting || demo}>
              <ITrash /> {deleting ? "Excluindo…" : "Excluir"}
            </button>
          </section>
        ) : null}
      </aside>
    </form>
  );
}

export function EditorBack() {
  return (
    <Link href="/admin/produtos/lista" className="pa-back">
      <IArrowLeft /> Produtos
    </Link>
  );
}
