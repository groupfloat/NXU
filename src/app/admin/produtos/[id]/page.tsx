import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/PageHead";
import { EditorBack, ProductEditor } from "@/components/admin/ProductEditor";
import { STATUS_LABEL } from "@/components/admin/format";
import { getAdminContext, listAdminProducts } from "@/lib/admin-products";

export default async function EditarProduto(props: PageProps<"/admin/produtos/[id]">) {
  const { id } = await props.params;
  const [ctx, { rows, variantsMissing }] = await Promise.all([getAdminContext(), listAdminProducts()]);
  const row = rows.find((r) => r.id === id);
  if (!row) notFound();
  return (
    <>
      <PageHead
        crumb={<EditorBack />}
        title={row.name}
        tabs={false}
        tools={
          <span className="pa-status pa-status--lg" data-s={row.status}>
            {STATUS_LABEL[row.status]}
          </span>
        }
      />
      <ProductEditor
        key={row.updated_at}
        row={row}
        others={rows.filter((r) => r.id !== row.id).map((r) => ({ slug: r.slug, name: r.name }))}
        demo={ctx.mode === "demo"}
        variantsMissing={variantsMissing}
      />
    </>
  );
}
