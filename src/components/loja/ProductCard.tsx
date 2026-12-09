"use client";

import Image from "next/image";
import Link from "next/link";
import { cardImages, formatPrice, isOnSale, type Product } from "@/lib/loja/catalog";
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

export function ProductCard({ product, sizes = "(max-width: 809px) 50vw, 25vw", priority }: { product: Product; sizes?: string; priority?: boolean }) {
  const { main, hover } = cardImages(product);
  return (
    <Link href={`/loja/produto/${product.slug}`} className="lj-card">
      <div className="lj-card__media">
        <Image src={main} alt={product.name} fill sizes={sizes} className="lj-card__img" priority={priority} />
        {hover ? <Image src={hover} alt="" fill sizes={sizes} className="lj-card__img lj-card__img--hover" /> : null}
        {product.isNew ? <span className="lj-badge">Novo</span> : isOnSale(product) ? <span className="lj-badge">Sale</span> : null}
        <FavoriteButton slug={product.slug} />
      </div>
      <div className="lj-card__info">
        <span className="lj-card__name">{product.name}</span>
        <span className="lj-card__price">
          {isOnSale(product) ? <s>{formatPrice(product.compareAt as number)}</s> : null}
          {formatPrice(product.price)}
        </span>
      </div>
    </Link>
  );
}

/** Linha compacta usada na seção Sale da home e em "Complete o look". */
export function ProductRow({ product }: { product: Product }) {
  const { main } = cardImages(product);
  return (
    <Link href={`/loja/produto/${product.slug}`} className="lj-row">
      <div className="lj-row__media">
        <Image src={main} alt={product.name} fill sizes="160px" />
      </div>
      <div className="lj-row__info">
        <span className="lj-card__name">{product.name}</span>
        <span className="lj-card__price">
          {isOnSale(product) ? <s>{formatPrice(product.compareAt as number)}</s> : null}
          {formatPrice(product.price)}
        </span>
      </div>
    </Link>
  );
}
