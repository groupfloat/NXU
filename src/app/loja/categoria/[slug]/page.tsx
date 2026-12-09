import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatalogView } from "@/components/loja/CatalogView";
import { CATEGORIES } from "@/lib/loja/catalog";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(props: PageProps<"/loja/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  return { title: cat?.label ?? "Loja", alternates: { canonical: `/loja/categoria/${slug}` } };
}

export default async function CategoriaPage(props: PageProps<"/loja/categoria/[slug]">) {
  const { slug } = await props.params;
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (!cat) notFound();
  return (
    <Suspense>
      <CatalogView category={cat.slug} />
    </Suspense>
  );
}
