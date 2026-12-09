"use client";

import { getProduct } from "@/lib/loja/catalog";
import { LinkButton } from "./LinkButton";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function FavoritesView() {
  const { favorites } = useStore();
  const list = favorites.map(getProduct).filter((p) => !!p);
  return (
    <div className="lj-catalog">
      <div className="lj-catalog__top">
        <div>
          <p className="eyebrow lj-catalog__eyebrow">
            {list.length} {list.length === 1 ? "produto salvo" : "produtos salvos"}
          </p>
          <h1 className="lj-tabs lj-tabs--single">Favoritos</h1>
        </div>
      </div>
      {list.length ? (
        <div className="lj-grid lj-grid--4">
          {list.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      ) : (
        <div className="lj-empty">
          <p className="lj-lead">Nada salvo ainda.</p>
          <p className="muted">Toque no coração de um produto para guardar seus favoritos aqui.</p>
          <LinkButton href="/loja/categoria/todos">Ver produtos</LinkButton>
        </div>
      )}
    </div>
  );
}
