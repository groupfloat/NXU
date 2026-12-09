import Image from "next/image";
import Link from "next/link";
import { ProductCard, ProductRow } from "@/components/loja/ProductCard";
import { SectionHead } from "@/components/loja/SectionHead";
import { ArrowRight } from "@/components/loja/icons";
import { byCollection, formatPrice, FREE_SHIPPING_FROM, saleProducts } from "@/lib/loja/catalog";

const CATEGORY_TILES = [
  { href: "/loja/categoria/acessorios", label: "Acessórios", img: "/loja/cat-acessorios.webp" },
  { href: "/loja/categoria/camisas", label: "Camisas", img: "/loja/cat-camisas.webp" },
  { href: "/loja/categoria/sale", label: "Sale", img: "/loja/cat-sale.webp" },
];

export default function LojaHome() {
  const best = byCollection("mais-vendidos").slice(0, 4);
  const fresh = byCollection("lancamentos").slice(0, 4);
  const sale = saleProducts().slice(0, 3);
  const ship = `Frete grátis para todo o Brasil em compras acima de ${formatPrice(FREE_SHIPPING_FROM).replace(",00", "")}`;

  return (
    <>
      <section className="lj-hero" id="top">
        <Image src="/loja/hero.webp" alt="" fill priority sizes="100vw" className="lj-cover" />
        <div className="lj-hero__shade" />
        <div className="lj-hero__content">
          <h1 className="lj-display">Nova coleção Vintage Road</h1>
          <p>Nossa nova coleção vintage, com camisas e acessórios de edição limitada, já disponível.</p>
          <Link href="/loja/categoria/todos" className="lj-btn lj-btn--ghost">
            Comprar agora <ArrowRight width={18} height={18} />
          </Link>
        </div>
      </section>

      <div className="lj-marquee" aria-label={ship}>
        <div className="lj-marquee__track" aria-hidden="true">
          {Array.from({ length: 2 }).map((_, k) => (
            <div className="lj-marquee__group" key={k}>
              {Array.from({ length: 8 }).map((__, i) => (
                <span key={i}>{ship}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="lj-section">
        <SectionHead title="Mais vendidos" href="/loja/categoria/todos?colecao=mais-vendidos" linkLabel="Ver mais vendidos" />
        <div className="lj-grid lj-grid--4">
          {best.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="lj-section lj-section--tight">
        <div className="lj-grid lj-grid--3 lj-tiles">
          {CATEGORY_TILES.map((c) => (
            <Link key={c.href} href={c.href} className="lj-tile">
              <Image src={c.img} alt="" fill sizes="(max-width: 809px) 100vw, 33vw" className="lj-cover" />
              <span>{c.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="lj-section">
        <SectionHead title="Lançamentos" href="/loja/categoria/todos?colecao=lancamentos" linkLabel="Ver lançamentos" />
        <div className="lj-grid lj-grid--4">
          {fresh.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      <section className="lj-story">
        <Image src="/loja/historia.webp" alt="" fill sizes="100vw" className="lj-cover" />
        <div className="lj-story__content">
          <p className="lj-h2 lj-story__text">
            NXU é onde a cultura de rua encontra o esporte. Nascida no concreto, nossa coleção de estreia é crua: doze peças
            que apagam a linha entre o dia de jogo e o dia a dia.
          </p>
          <Link href="/loja/sobre" className="lj-btn lj-btn--ghost lj-btn--sm">
            Nossa história <ArrowRight width={16} height={16} />
          </Link>
        </div>
      </section>

      <section className="lj-section lj-sale">
        <div className="lj-sale__media">
          <Image src="/loja/sale.webp" alt="" fill sizes="(max-width: 809px) 100vw, 60vw" className="lj-cover" />
        </div>
        <div className="lj-sale__list">
          <SectionHead title="Sale" href="/loja/categoria/sale" linkLabel="Ver sale" />
          {sale.map((p) => (
            <ProductRow key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
