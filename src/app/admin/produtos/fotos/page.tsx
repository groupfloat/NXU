import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/admin/PageHead";
import { IImage, IPlus } from "@/components/admin/icons";
import { STATUS_LABEL } from "@/components/admin/format";
import { listAdminProducts } from "@/lib/admin-products";

export default async function ProdutosFotos() {
  const { rows, error } = await listAdminProducts();
  const total = rows.reduce((n, r) => n + r.images.length, 0);
  const missing = rows.filter((r) => r.images.length < 2);
  // Produtos com problema de foto primeiro.
  const list = [...rows].sort((a, b) => Math.min(a.images.length, 2) - Math.min(b.images.length, 2));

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

      <section className="pa-panel" aria-labelledby="ph-title">
        <h2 id="ph-title" className="pa-panel__title">
          <IImage /> Fotos <span>({total})</span>
        </h2>
        <p className="pa-hint pa-hint--flush">
          A 1ª foto é a principal do card e a 2ª aparece ao passar o mouse.{" "}
          {missing.length
            ? `${missing.length} ${missing.length === 1 ? "produto precisa" : "produtos precisam"} de mais fotos.`
            : "Todos os produtos têm foto principal e de hover."}
        </p>
        <div className="pa-gallery">
          {list.map((r) => (
            <article key={r.id} className="pa-gallery__item" data-warn={r.images.length < 2 || undefined}>
              <header>
                <Link href={`/admin/produtos/${r.id}#fotos`} className="pa-gallery__name">
                  {r.name}
                </Link>
                <span className="pa-status" data-s={r.status}>
                  {STATUS_LABEL[r.status]}
                </span>
              </header>
              <div className="pa-gallery__strip">
                {r.images.map((src, i) => (
                  <Link key={src} href={`/admin/produtos/${r.id}#fotos`} className="pa-gallery__shot">
                    <Image src={src} alt={`${r.name}, foto ${i + 1}`} fill sizes="120px" />
                    {i < 2 ? <em>{i === 0 ? "Principal" : "Hover"}</em> : null}
                  </Link>
                ))}
                {r.images.length < 2 ? (
                  <Link href={`/admin/produtos/${r.id}#fotos`} className="pa-gallery__shot pa-gallery__shot--add">
                    <IPlus />
                    <span>{r.images.length ? "Foto de hover" : "Foto principal"}</span>
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
