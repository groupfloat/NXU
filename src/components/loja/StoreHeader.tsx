"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import { CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./icons";

const NAV = [
  { href: "/loja/categoria/todos", label: "Loja" },
  { href: "/loja/categoria/sale", label: "Sale" },
  { href: "/loja/sobre", label: "Sobre" },
  { href: "#clube", label: "Ganhe 10% off" },
];

export function StoreHeader() {
  const pathname = usePathname();
  const overHero = pathname === "/loja";
  const { cartCount, setCartOpen, setSearchOpen, favorites } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const light = overHero && !scrolled && !menuOpen;

  return (
    <>
      <header className="lj-header" data-light={light || undefined} data-solid={(scrolled && !menuOpen) || undefined}>
        <nav className="lj-header__nav" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="lj-header__link">
              {n.label}
            </Link>
          ))}
        </nav>

        <Link href="/loja" className="lj-header__logo" aria-label="NXU — início da loja">
          NXU
        </Link>

        <div className="lj-header__actions">
          <Link href="/loja/sobre#contato" className="lj-icon-btn lj-hide-mobile" aria-label="Minha conta">
            <UserIcon />
          </Link>
          <button type="button" className="lj-icon-btn" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <SearchIcon />
          </button>
          <Link href="/loja/favoritos" className="lj-icon-btn lj-hide-mobile" aria-label={`Favoritos (${favorites.length})`}>
            <HeartIcon />
          </Link>
          <button
            type="button"
            className="lj-icon-btn"
            aria-label={`Abrir sacola (${cartCount} ${cartCount === 1 ? "item" : "itens"})`}
            onClick={() => setCartOpen(true)}
          >
            <span className="lj-cart-count">{cartCount}</span>
          </button>
          <button
            type="button"
            className="lj-icon-btn lj-show-mobile"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </header>

      <div className="lj-mobile-menu" data-open={menuOpen || undefined} aria-hidden={!menuOpen}>
        <nav aria-label="Menu">
          {[...NAV, { href: "/loja/favoritos", label: `Favoritos (${favorites.length})` }].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? 0 : -1}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
