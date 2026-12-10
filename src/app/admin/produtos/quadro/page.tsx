import Link from "next/link";
import { PageHead } from "@/components/admin/PageHead";
import { Board } from "@/components/admin/Board";
import { IPlus } from "@/components/admin/icons";
import { listAdminProducts } from "@/lib/admin-products";

export default async function ProdutosQuadro() {
  const { rows, error } = await listAdminProducts();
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
      <p className="pa-hint">Arraste um card entre as colunas para publicar, despublicar ou arquivar.</p>
      <Board
        items={rows.map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          price: Number(r.price),
          image: r.images[0] ?? null,
          photos: r.images.length,
          status: r.status,
        }))}
      />
    </>
  );
}
