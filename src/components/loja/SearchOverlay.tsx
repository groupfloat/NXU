"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cardImages, categoryLabel, formatPrice, PRODUCTS } from "@/lib/loja/catalog";
import { useStore } from "./StoreProvider";
import { CloseIcon, SearchIcon } from "./icons";

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const SUGGESTIONS = ["Camisa", "Legging", "Bola", "Garrafa", "Bolsa"];

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 80);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [searchOpen, setSearchOpen]);

  const term = norm(q.trim());
  const results = term
    ? PRODUCTS.filter((p) => norm(`${p.name} ${categoryLabel(p.category)} ${p.description}`).includes(term))
    : PRODUCTS.filter((p) => p.isNew);
  const ti = searchOpen ? 0 : -1;
  const close = () => setSearchOpen(false);

  return (
    <div className="lj-layer lj-search" data-open={searchOpen || undefined} aria-hidden={!searchOpen}>
      <button type="button" className="lj-layer__scrim" aria-label="Fechar busca" tabIndex={-1} onClick={close} />
      <div className="lj-search__panel" role="dialog" aria-modal="true" aria-label="Buscar produtos">
        <div className="lj-search__bar field">
          <SearchIcon width={22} height={22} />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="O que você procura?"
            aria-label="Buscar produtos"
            tabIndex={ti}
          />
          <button type="button" className="sheet__close" aria-label="Fechar busca" onClick={close} tabIndex={ti}>
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        {!term ? (
          <div className="lj-search__chips">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="lj-chip" onClick={() => setQ(s)} tabIndex={ti}>
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <p className="eyebrow lj-search__label">
          {term ? `${results.length} resultado${results.length === 1 ? "" : "s"}` : "Lançamentos"}
        </p>
        {results.length ? (
          <ul className="lj-search__results">
            {results.map((p) => (
              <li key={p.slug}>
                <Link href={`/loja/produto/${p.slug}`} onClick={close} tabIndex={ti}>
                  <span className="lj-search__thumb frame">
                    <Image src={cardImages(p).main} alt="" fill sizes="64px" />
                  </span>
                  <span className="lj-search__name">
                    <span className="link">{p.name}</span>
                    <span className="eyebrow muted">{categoryLabel(p.category)}</span>
                  </span>
                  <span className="lj-price">{formatPrice(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted lj-search__none">Nada encontrado para “{q.trim()}”. Tente outro termo.</p>
        )}
      </div>
    </div>
  );
}
