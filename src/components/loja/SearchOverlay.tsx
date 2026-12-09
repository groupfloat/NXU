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

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const t = setTimeout(() => input.current?.focus(), 50);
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

  const close = () => setSearchOpen(false);

  return (
    <div className="lj-search" data-open={searchOpen || undefined} aria-hidden={!searchOpen}>
      <button type="button" className="lj-drawer__scrim" aria-label="Fechar busca" tabIndex={-1} onClick={close} />
      <div className="lj-search__panel" role="dialog" aria-modal="true" aria-label="Buscar produtos">
        <div className="lj-search__bar">
          <SearchIcon />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar produtos"
            aria-label="Buscar produtos"
            tabIndex={searchOpen ? 0 : -1}
          />
          <button type="button" className="lj-icon-btn" aria-label="Fechar busca" onClick={close} tabIndex={searchOpen ? 0 : -1}>
            <CloseIcon />
          </button>
        </div>
        <p className="lj-eyebrow">{term ? `${results.length} resultado${results.length === 1 ? "" : "s"}` : "Lançamentos"}</p>
        <ul className="lj-search__results">
          {results.map((p) => (
            <li key={p.slug}>
              <Link href={`/loja/produto/${p.slug}`} onClick={close} tabIndex={searchOpen ? 0 : -1}>
                <span className="lj-search__thumb">
                  <Image src={cardImages(p).main} alt="" fill sizes="64px" />
                </span>
                <span>{p.name}</span>
                <span className="lj-muted">{formatPrice(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
