import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PageHead } from "@/components/admin/PageHead";
import { ListTools } from "@/components/admin/ListTools";
import { RowMenu } from "@/components/admin/RowMenu";
import { IPlus } from "@/components/admin/icons";
import { CATEGORY_COLORS, catLabel, money, relative, STATUS_LABEL } from "@/components/admin/format";
import { listAdminProducts } from "@/lib/admin-products";
import { COLORS, PLACEHOLDER_IMAGE, type ColorSlug } from "@/lib/loja/catalog";
import type { ProductRow, ProductStatus } from "@/lib/loja/data";

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "draft", label: "Rascunhos" },
  { value: "archived", label: "Arquivados" },
];

const SORTS = [
  { value: "", label: "Ordem da loja" },
  { value: "recentes", label: "Mais recentes" },
  { value: "atualizados", label: "Atualizados" },
  { value: "nome", label: "Nome (A–Z)" },
  { value: "preco-desc", label: "Maior preço" },
  { value: "preco-asc", label: "Menor preço" },
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const sorters: Record<string, (a: ProductRow, b: ProductRow) => number> = {
  recentes: (a, b) => b.created_at.localeCompare(a.created_at),
  atualizados: (a, b) => b.updated_at.localeCompare(a.updated_at),
  nome: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
  "preco-desc": (a, b) => Number(b.price) - Number(a.price),
  "preco-asc": (a, b) => Number(a.price) - Number(b.price),
};

export default async function ProdutosLista(props: PageProps<"/admin/produtos/lista">) {
  const sp = await props.searchParams;
  const q = norm(one(sp.q).trim());
  const status = one(sp.status) as ProductStatus | "";
  const categoria = one(sp.categoria);
  const ordem = one(sp.ordem);

  const { rows, error } = await listAdminProducts();
  let list = rows.filter(
    (r) =>
      (!status || r.status === status) &&
      (!categoria || r.category === categoria) &&
      (!q || norm(`${r.name} ${r.slug} ${catLabel(r.category)}`).includes(q)),
  );
  if (sorters[ordem]) list = [...list].sort(sorters[ordem]);
  const filtered = Boolean(q || status || categoria);

  return (
    <>
      <PageHead
        title="Produtos"
        tools={
          <>
            <Suspense>
              <ListTools statuses={STATUS_OPTIONS} sorts={SORTS} />
            </Suspense>
            <Link href="/admin/produtos/novo" className="pa-btn pa-btn--dark">
              <IPlus /> Novo produto
            </Link>
          </>
        }
      />

      {error ? <p className="pa-alert">{error}</p> : null}

      <section className="pa-card pa-card--flush" aria-label="Lista de produtos">
        <header className="pa-card__head pa-card__head--pad">
          <h2>
            {categoria ? catLabel(categoria) : "Todos os produtos"} <span>({list.length})</span>
          </h2>
          {filtered ? (
            <Link href="/admin/produtos/lista" className="pa-link">
              Limpar filtros
            </Link>
          ) : null}
        </header>

        {list.length ? (
          <div className="pa-table-wrap">
            <table className="pa-table">
              <thead>
                <tr>
                  <th scope="col">Produto</th>
                  <th scope="col">Categoria</th>
                  <th scope="col">Preço</th>
                  <th scope="col">Fotos</th>
                  <th scope="col">Status</th>
                  <th scope="col">Atualizado</th>
                  <th scope="col">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const sale = r.compare_at != null && Number(r.compare_at) > Number(r.price);
                  const color = COLORS[r.color as ColorSlug];
                  return (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/admin/produtos/${r.id}`} className="pa-prod">
                          <span className="pa-thumb">
                            <Image src={r.images[0] ?? PLACEHOLDER_IMAGE} alt="" fill sizes="44px" />
                          </span>
                          <span className="pa-prod__text">
                            <strong>{r.name}</strong>
                            <small>
                              {color ? <i style={{ background: color.hex }} aria-hidden="true" /> : null}
                              {color?.label ?? r.color} · /{r.slug}
                            </small>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <span className="pa-cat">
                          <span className="pa-swatch" style={{ background: CATEGORY_COLORS[r.category] }} aria-hidden="true" />
                          {catLabel(r.category)}
                        </span>
                      </td>
                      <td className="pa-nowrap">
                        {money(r.price)}
                        {sale ? <s className="pa-muted"> {money(r.compare_at)}</s> : null}
                      </td>
                      <td>
                        <span className="pa-photos" data-warn={r.images.length < 2 || undefined}>
                          {r.images.length}
                        </span>
                      </td>
                      <td>
                        <span className="pa-status" data-s={r.status}>
                          {STATUS_LABEL[r.status]}
                        </span>
                      </td>
                      <td className="pa-muted pa-nowrap">{relative(r.updated_at)}</td>
                      <td className="pa-cell-menu">
                        <RowMenu id={r.id} slug={r.slug} name={r.name} status={r.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="pa-empty pa-empty--big">
            <p>{filtered ? "Nenhum produto encontrado com esses filtros." : "Nenhum produto cadastrado ainda."}</p>
            <Link href="/admin/produtos/novo" className="pa-btn pa-btn--dark">
              <IPlus /> Cadastrar produto
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
