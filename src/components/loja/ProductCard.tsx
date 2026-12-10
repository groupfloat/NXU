"use client";

import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { cardImages, COLORS, discountPct, formatPrice, isOnSale, productColors, type Product } from "@/lib/loja/catalog";
import { useStore } from "./StoreProvider";
import { HeartIcon } from "./icons";

export function FavoriteButton({ slug, className = "lj-fav" }: { slug: string; className?: string }) {
  const { isFavorite, toggleFavorite } = useStore();
  const on = isFavorite(slug);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={on}
      aria-label={on ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      data-on={on || undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(slug);
      }}
    >
      <HeartIcon filled={on} width={18} height={18} />
    </button>
  );
}

function Price({ product }: { product: Product }) {
  return (
    <span className="lj-price">
      {isOnSale(product) ? <s>{formatPrice(product.compareAt as number)}</s> : null}
      {formatPrice(product.price)}
    </span>
  );
}

function badgeOf(p: Product) {
  if (isOnSale(p)) return `−${discountPct(p)}%`;
  if (p.isNew) return "Novo";
  return null;
}

export function ProductCard({
  product,
  sizes = "(max-width: 809px) 50vw, 25vw",
  priority,
  index = 0,
}: {
  product: Product;
  sizes?: string;
  priority?: boolean;
  /** Posição na grade, para o atraso da entrada em cascata. */
  index?: number;
}) {
  const { main, hover } = cardImages(product);
  const badge = badgeOf(product);
  const colors = productColors(product);
  return (
    <Reveal y={32} blur={false} amount={0.15} duration={1.1} delay={(index % 4) * 0.08}>
      <Link href={`/loja/produto/${product.slug}`} className="lj-card">
        <div className="lj-card__media frame">
          <Image src={main} alt={product.name} fill sizes={sizes} className="lj-card__img" priority={priority} />
          {hover ? <Image src={hover} alt="" fill sizes={sizes} className="lj-card__img lj-card__img--hover" /> : null}
          {badge ? <span className="lj-badge">{badge}</span> : null}
          <FavoriteButton slug={product.slug} />
        </div>
        <div className="lj-card__info">
          <span className="lj-card__name">{product.name}</span>
          <Price product={product} />
        </div>
        {colors.length > 1 ? (
          <span className="lj-card__colors" aria-label={`${colors.length} cores: ${colors.map((c) => COLORS[c].label).join(", ")}`}>
            {colors.slice(0, 5).map((c) => (
              <i key={c} style={{ background: COLORS[c].hex }} aria-hidden="true" />
            ))}
            {colors.length > 5 ? <em aria-hidden="true">+{colors.length - 5}</em> : null}
          </span>
        ) : null}
      </Link>
    </Reveal>
  );
}

/** Linha compacta usada na seção Sale da home e em "Complete o look". */
export function ProductRow({ product, index = 0 }: { product: Product; index?: number }) {
  const { main } = cardImages(product);
  return (
    <Reveal y={20} blur={false} amount={0.3} delay={index * 0.1}>
      <Link href={`/loja/produto/${product.slug}`} className="lj-row">
        <div className="lj-row__media frame">
          <Image src={main} alt={product.name} fill sizes="160px" />
        </div>
        <div className="lj-row__info">
          <span className="lj-card__name">{product.name}</span>
          <Price product={product} />
          <span className="lj-row__cta">
            Ver produto <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </Reveal>
  );
}
