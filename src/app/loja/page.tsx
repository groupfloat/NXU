import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { ProductCard, ProductRow } from "@/components/loja/ProductCard";
import { SectionHead } from "@/components/loja/SectionHead";
import { StoreHero } from "@/components/loja/StoreHero";
import { StoreFrame } from "@/components/loja/StoreFrame";
import { LinkButton } from "@/components/loja/LinkButton";
import { byCollection, discountPct, formatPrice, FREE_SHIPPING_FROM, saleProducts } from "@/lib/loja/catalog";
import { getCatalog } from "@/lib/loja/data";

const CATEGORY_TILES = [
  { href: "/loja/categoria/acessorios", label: "Acessórios", n: "01", img: "/loja/cat-acessorios.webp" },
  { href: "/loja/categoria/camisas", label: "Camisas", n: "02", img: "/loja/cat-camisas.webp" },
  { href: "/loja/categoria/sale", label: "Sale", n: "03", img: "/loja/cat-sale.webp" },
];

export default async function LojaHome() {
  const products = await getCatalog();
  const best = byCollection(products, "mais-vendidos").slice(0, 4);
  const fresh = byCollection(products, "lancamentos").slice(0, 4);
  const sale = saleProducts(products).slice(0, 3);
  const maxOff = Math.max(0, ...saleProducts(products).map(discountPct));
  const ship = `Frete grátis acima de ${formatPrice(FREE_SHIPPING_FROM).replace(",00", "")}`;
  const ticker = [ship, "Troca grátis em 30 dias", "3x sem juros", "NXU — Next You"];

  return (
    <>
      <StoreHero />

      <div className="lj-marquee" data-tone="dark" aria-label={`${ship}. Troca grátis em 30 dias. 3x sem juros.`}>
        <div className="lj-marquee__track" aria-hidden="true">
          {Array.from({ length: 2 }).map((_, k) => (
            <div className="lj-marquee__group" key={k}>
              {Array.from({ length: 3 }).flatMap((__, r) =>
                ticker.map((t, i) => (
                  <span key={`${r}-${i}`}>
                    {t}
                    <i>·</i>
                  </span>
                )),
              )}
            </div>
          ))}
        </div>
      </div>

      <section className="lj-section">
        <SectionHead
          eyebrow="Coleção"
          title="Mais vendidos"
          href="/loja/categoria/todos?colecao=mais-vendidos"
          linkLabel="Ver todos"
        />
        <div className="lj-grid lj-grid--4">
          {best.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>

      <section className="lj-section">
        <div className="lj-grid lj-grid--3 lj-tiles">
          {CATEGORY_TILES.map((c, i) => (
            <Reveal key={c.href} y={40} blur={false} amount={0.15} duration={1.3} delay={i * 0.1}>
              <Link href={c.href} className="lj-tile">
                <StoreFrame src={c.img} sizes="(max-width: 809px) 100vw, 33vw" className="lj-tile__frame">
                  <span className="lj-tile__shade" />
                  <span className="lj-tile__n eyebrow">{c.n}</span>
                  <span className="lj-tile__label">
                    {c.label}
                    <span className="btn__arrow" aria-hidden="true">
                      →
                    </span>
                  </span>
                </StoreFrame>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="lj-section">
        <SectionHead
          eyebrow="Acabou de chegar"
          title="Lançamentos"
          href="/loja/categoria/todos?colecao=lancamentos"
          linkLabel="Ver todos"
        />
        <div className="lj-grid lj-grid--4">
          {fresh.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>

      <section className="lj-story" data-tone="dark" aria-labelledby="lj-story-title">
        <StoreFrame src="/loja/historia.webp" sizes="100vw" className="lj-story__bg" zoom={1.1} cursor={null} />
        <div className="lj-story__shade" />
        <div className="lj-story__content">
          <Reveal as="p" className="eyebrow lj-story__eyebrow" y={10}>
            Nossa história
          </Reveal>
          <Reveal as="h2" className="lj-title" delay={0.1}>
            <span id="lj-story-title">
              <span className="line">Da rua</span>
              <span className="line">para o jogo.</span>
            </span>
          </Reveal>
          <Reveal as="p" className="lj-lead" delay={0.2}>
            Nascida no concreto, nossa coleção de estreia é crua: doze peças que apagam a linha entre o dia de jogo e o dia
            a dia.
          </Reveal>
          <Reveal delay={0.3} y={12}>
            <LinkButton href="/loja/sobre" variant="ghost-light" cursor="view">
              Conheça a NXU
            </LinkButton>
          </Reveal>
        </div>
      </section>

      <section className="lj-section lj-sale">
        <Reveal y={40} blur={false} amount={0.15} duration={1.3}>
          <StoreFrame src="/loja/sale.webp" sizes="(max-width: 809px) 100vw, 60vw" className="lj-sale__media" />
        </Reveal>
        <div className="lj-sale__list">
          <SectionHead eyebrow={`Até ${maxOff}% off`} title="Sale" href="/loja/categoria/sale" linkLabel="Ver sale" />
          {sale.map((p, i) => (
            <ProductRow key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>
    </>
  );
}
