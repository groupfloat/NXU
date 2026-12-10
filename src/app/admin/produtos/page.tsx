import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/admin/PageHead";
import { GrowthLine, PriceBars } from "@/components/admin/Charts";
import { IAlert, IBolt, IBox, ICheckSquare, IDots, IPlus, ITag } from "@/components/admin/icons";
import { catLabel } from "@/components/admin/format";
import { listAdminProducts } from "@/lib/admin-products";
import { PLACEHOLDER_IMAGE } from "@/lib/loja/catalog";
import type { ProductRow } from "@/lib/loja/data";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const onSale = (r: ProductRow) => r.compare_at != null && Number(r.compare_at) > Number(r.price);

type Issue = { key: string; label: string; col: 0 | 1 | 2 };
function issuesOf(r: ProductRow): Issue[] {
  const out: Issue[] = [];
  if (!r.images.length) out.push({ key: "nophoto", label: "Sem foto", col: 0 });
  else if (r.images.length === 1) out.push({ key: "onephoto", label: "Só 1 foto · sem hover", col: 0 });
  if (r.description.trim().length < 20) out.push({ key: "desc", label: "Descrição curta", col: 1 });
  if (!r.sizes.length && r.category !== "acessorios") out.push({ key: "sizes", label: "Sem tamanhos", col: 1 });
  if (r.status === "draft") out.push({ key: "draft", label: "Rascunho · fora da loja", col: 2 });
  if (r.stock === 0 && r.status === "active") out.push({ key: "stock", label: "Estoque zerado", col: 2 });
  return out;
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export default async function ProdutosOverview() {
  const { rows, error } = await listAdminProducts();
  const now = Date.now();
  const active = rows.filter((r) => r.status === "active");
  const drafts = rows.filter((r) => r.status === "draft");
  const sale = active.filter(onSale);
  const maxOff = Math.max(0, ...sale.map((r) => Math.round((1 - Number(r.price) / Number(r.compare_at)) * 100)));
  const recent = rows.filter((r) => now - new Date(r.created_at).getTime() < 30 * 86_400_000).length;
  const pending = rows.filter((r) => r.status !== "archived").map((r) => ({ r, issues: issuesOf(r) })).filter((x) => x.issues.length);
  const noPhoto = rows.filter((r) => !r.images.length).length;

  // Produtos no catálogo ao fim de cada um dos últimos 7 meses.
  const ref = new Date(now);
  const growth = Array.from({ length: 7 }, (_, k) => {
    const d = new Date(ref.getFullYear(), ref.getMonth() - (6 - k) + 1, 1);
    const start = new Date(ref.getFullYear(), ref.getMonth() - (6 - k), 1);
    const total = rows.filter((r) => new Date(r.created_at) < d).length;
    const added = rows.filter((r) => {
      const c = new Date(r.created_at);
      return c >= start && c < d;
    }).length;
    return { label: MONTHS[start.getMonth()], total, added };
  });

  const priceItems = rows
    .filter((r) => r.status !== "archived")
    .map((r) => ({
      name: r.name,
      price: Number(r.price),
      compareAt: r.compare_at == null ? null : Number(r.compare_at),
      href: `/admin/produtos/${r.id}`,
    }));

  const stats = [
    {
      label: "Total de produtos",
      value: `${rows.length} ${rows.length === 1 ? "produto" : "produtos"}`,
      sub: "Ativos, rascunhos e arquivados",
      foot: `+${recent} nos últimos 30 dias`,
      icon: IBolt,
    },
    {
      label: "Ativos na loja",
      value: `${active.length} ativos`,
      sub: "Visíveis para os clientes",
      foot: `${pct(active.length, rows.length)}% do catálogo`,
      icon: ICheckSquare,
    },
    {
      label: "Em promoção",
      value: `${sale.length} em sale`,
      sub: "Com preço “de” maior que o atual",
      foot: sale.length ? `Até ${maxOff}% off` : "Nenhuma promoção ativa",
      icon: ITag,
    },
    {
      label: "Pendências",
      value: `${pending.length} ${pending.length === 1 ? "item" : "itens"}`,
      sub: `${drafts.length} rascunho${drafts.length === 1 ? "" : "s"} · ${noPhoto} sem foto`,
      foot: pending.length ? "Revise antes de publicar" : "Tudo em ordem",
      icon: IAlert,
    },
  ];

  return (
    <>
      <PageHead
        title="Produtos"
        tools={
          <Link href="/admin/produtos/novo" className="pa-btn pa-btn--dark">
            <IPlus /> Novo produto
          </Link>
        }
      />

      {error ? <p className="pa-alert">{error}</p> : null}

      <section className="pa-panel" aria-labelledby="ov-title">
        <h2 id="ov-title" className="pa-panel__title">
          <IBox /> Visão geral do catálogo <span>({rows.length})</span>
        </h2>
        <div className="pa-stats">
          {stats.map(({ label, value, sub, foot, icon: Icon }) => (
            <article key={label} className="pa-stat">
              <div className="pa-stat__body">
                <p className="pa-stat__label">{label}</p>
                <p className="pa-stat__value">{value}</p>
                <p className="pa-stat__sub">{sub}</p>
                <span className="pa-stat__more" aria-hidden="true">
                  <IDots />
                </span>
              </div>
              <p className="pa-stat__foot">
                <Icon /> {foot}
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="pa-charts">
        <section className="pa-card" aria-labelledby="ch-price">
          <header className="pa-card__head">
            <h2 id="ch-price">
              Preço por produto <span>(ativos e rascunhos)</span>
            </h2>
            <ul className="pa-legend">
              <li data-k="price">Preço atual</li>
              <li data-k="off">Desconto</li>
            </ul>
          </header>
          {priceItems.length ? <PriceBars items={priceItems} /> : <p className="pa-empty">Sem produtos ainda.</p>}
        </section>

        <section className="pa-card" aria-labelledby="ch-growth">
          <header className="pa-card__head">
            <h2 id="ch-growth">Catálogo por mês</h2>
          </header>
          <GrowthLine points={growth} />
        </section>
      </div>

      <section className="pa-card pa-todo" aria-labelledby="todo-title">
        <header className="pa-card__head">
          <h2 id="todo-title">
            <ICheckSquare /> Pendências <span>({String(pending.length).padStart(2, "0")})</span>
          </h2>
          <div className="pa-todo__cols" aria-hidden="true">
            <span>Fotos</span>
            <span>Conteúdo</span>
            <span>Publicação</span>
          </div>
        </header>
        {pending.length ? (
          <ul className="pa-todo__list">
            {pending.slice(0, 8).map(({ r, issues }) => (
              <li key={r.id}>
                <Link href={`/admin/produtos/${r.id}`} className="pa-todo__name">
                  <span className="pa-thumb pa-thumb--xs">
                    <Image src={r.images[0] ?? PLACEHOLDER_IMAGE} alt="" fill sizes="28px" />
                  </span>
                  <span>
                    {r.name}
                    <small>{catLabel(r.category)}</small>
                  </span>
                </Link>
                <div className="pa-todo__track">
                  {issues.map((i) => (
                    <Link key={i.key} href={`/admin/produtos/${r.id}`} className="pa-chip" data-col={i.col} data-k={i.key}>
                      {i.label}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="pa-empty">Nenhuma pendência: todos os produtos têm fotos, descrição e tamanhos.</p>
        )}
      </section>
    </>
  );
}
