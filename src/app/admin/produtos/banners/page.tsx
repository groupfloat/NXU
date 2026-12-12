import type { Metadata } from "next";
import { BannerEditor } from "@/components/admin/BannerEditor";
import { PageHead } from "@/components/admin/PageHead";
import { getAdminContext } from "@/lib/admin-products";
import { getAdminStoreContent } from "@/lib/admin-content";

export const metadata: Metadata = { title: "Banners" };

export default async function BannersPage() {
  const [ctx, { content, missing }] = await Promise.all([getAdminContext(), getAdminStoreContent()]);
  return (
    <>
      <PageHead crumb="Loja" title="Banners" tabs={false} />
      {missing ? (
        <p className="pa-alert">
          A tabela de banners ainda não existe no Supabase. Aplique <code>supabase/migrations/20261212000000_nxu_site_content.sql</code>{" "}
          para poder salvar. Enquanto isso, a loja usa as imagens originais.
        </p>
      ) : null}
      <BannerEditor key={JSON.stringify(content)} initial={content} demo={ctx.mode === "demo"} />
    </>
  );
}
