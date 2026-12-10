import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/loja/ProductCard";
import { ProductView } from "@/components/loja/ProductView";
import { SectionHead } from "@/components/loja/SectionHead";
import { categoryLabel, getProduct, productImage } from "@/lib/loja/catalog";
import { getCatalog } from "@/lib/loja/data";

export async function generateStaticParams() {
  return (await getCatalog()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/loja/produto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = getProduct(await getCatalog(), slug);
  if (!p) return {};
  return {
    title: p.name,
    description: p.description,
    alternates: { canonical: `/loja/produto/${p.slug}` },
    openGraph: { title: p.name, description: p.description, images: [productImage(p, 1)] },
  };
}

export default async function ProdutoPage(props: PageProps<"/loja/produto/[slug]">) {
  const { slug } = await props.params;
  const products = await getCatalog();
  const product = getProduct(products, slug);
  if (!product) notFound();

  const more = products.filter((p) => p.category === product.category && p.slug !== product.slug).slice(0, 4);
  const look = (product.completeTheLook ?? []).map((s) => getProduct(products, s)).filter((p) => !!p);

  return (
    <>
      <ProductView product={product} look={look} />
      <section className="lj-section">
        <SectionHead
          eyebrow="Você também pode gostar"
          title={`Mais ${categoryLabel(product.category).toLowerCase()}`}
          href={`/loja/categoria/${product.category}`}
          linkLabel="Ver todos"
        />
        <div className="lj-grid lj-grid--4">
          {more.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>
    </>
  );
}
