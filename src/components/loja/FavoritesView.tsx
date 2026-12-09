"use client";

import Link from "next/link";
import { getProduct } from "@/lib/loja/catalog";
import { ProductCard } from "./ProductCard";
import { useStore } from "./StoreProvider";

export function FavoritesView() {
  const { favorites } = useStore();
  const list = favorites.map(getProduct).filter((p) => !!p);
  return (
    <div className="lj-catalog">
      <div className="lj-catalog__top">
        <h1 className="lj-tabs lj-tabs--single">Favoritos</h1>
      </div>
      {list.length ? (
        <div className="lj-grid lj-grid--4">
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <div className="lj-empty">
          <p>Você ainda não salvou nenhum produto. Toque no coração para guardar seus favoritos.</p>
          <Link href="/loja/categoria/todos" className="lj-btn lj-btn--dark">
            Ver produtos
          </Link>
        </div>
      )}
    </div>
  );
}
