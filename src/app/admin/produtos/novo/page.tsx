import { PageHead } from "@/components/admin/PageHead";
import { EditorBack, ProductEditor } from "@/components/admin/ProductEditor";
import { getAdminContext, listAdminProducts } from "@/lib/admin-products";

export default async function NovoProduto() {
  const [ctx, { rows, variantsMissing }] = await Promise.all([getAdminContext(), listAdminProducts()]);
  return (
    <>
      <PageHead crumb={<EditorBack />} title="Novo produto" tabs={false} />
      <ProductEditor others={rows.map((r) => ({ slug: r.slug, name: r.name }))} demo={ctx.mode === "demo"} variantsMissing={variantsMissing} />
    </>
  );
}
