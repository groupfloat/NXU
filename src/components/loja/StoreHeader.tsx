"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { m } from "framer-motion";
import { Logo } from "@/components/Logo";
import { EASE } from "@/components/Reveal";
import { smoothScrollTo } from "@/components/scroll";
import { useStore } from "./StoreProvider";
import { HeartIcon, SearchIcon, UserIcon } from "./icons";

const NAV = [
  { href: "/loja/categoria/todos", label: "Loja" },
  { href: "/loja/categoria/sale", label: "Sale" },
  { href: "/loja/sobre", label: "Sobre" },
  { href: "#clube", label: "Ganhe 10% off" },
];

/** Mesmo critério da landing: há uma área escura (data-tone="dark") atrás do header? */
function useHeaderState(pathname: string) {
  const [state, setState] = useState({ onDark: false, scrolled: false });
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const y = 36;
      const onDark = Array.from(document.querySelectorAll<HTMLElement>("[data-tone='dark']:not(.lj-header)")).some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
      const scrolled = window.scrollY > 24;
      setState((s) => (s.onDark === onDark && s.scrolled === scrolled ? s : { onDark, scrolled }));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return state;
}

/** Leva até o clube no rodapé com a mesma rolagem suave da landing. */
export function scrollToClub() {
  const el = document.getElementById("clube");
  if (!el) return;
  smoothScrollTo(el.getBoundingClientRect().top + window.scrollY, () =>
    el.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true }),
  );
}

export function StoreHeader() {
  const pathname = usePathname();
  const { cartCount, setCartOpen, setSearchOpen, favorites } = useStore();
  const { onDark, scrolled } = useHeaderState(pathname);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  const tone = menuOpen ? "light" : onDark ? "dark" : scrolled ? "frost" : "light";

  const navClick = (href: string) => (e: React.MouseEvent) => {
    if (href !== "#clube") return;
    e.preventDefault();
    setMenuOpen(false);
    scrollToClub();
  };

  return (
    <>
      <m.header
        className="lj-header"
        data-tone={tone}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, ease: EASE }}
      >
        <nav className="lj-header__nav" aria-label="Principal">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="lj-header__link"
              aria-current={pathname === n.href ? "page" : undefined}
              onClick={navClick(n.href)}
            >
              <span className="link">{n.label}</span>
            </Link>
          ))}
        </nav>

        <Link href="/loja" className="brand lj-header__brand" aria-label="NXU — Next You, início da loja">
          <Logo className="brand__mark" title={null} />
          <span className="brand__sub">Next You</span>
        </Link>

        <div className="lj-header__actions">
          <Link href="/loja/sobre#contato" className="lj-icon-btn lj-hide-mobile" aria-label="Atendimento">
            <UserIcon width={20} height={20} />
          </Link>
          <button type="button" className="lj-icon-btn" aria-label="Buscar" onClick={() => setSearchOpen(true)}>
            <SearchIcon width={20} height={20} />
          </button>
          <Link
            href="/loja/favoritos"
            className="lj-icon-btn lj-hide-mobile"
            aria-label={`Favoritos (${favorites.length})`}
          >
            <HeartIcon width={20} height={20} />
          </Link>
          <button
            type="button"
            className="lj-bag"
            aria-label={`Abrir sacola (${cartCount} ${cartCount === 1 ? "item" : "itens"})`}
            onClick={() => setCartOpen(true)}
          >
            <span className="lj-hide-mobile">Sacola</span>
            <span className="lj-bag__count">{cartCount}</span>
          </button>
          <button
            type="button"
            className="lj-burger lj-show-mobile"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            data-open={menuOpen || undefined}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </m.header>

      <div className="lj-mobile-menu" data-open={menuOpen || undefined} aria-hidden={!menuOpen}>
        <nav aria-label="Menu">
          {[...NAV, { href: "/loja/favoritos", label: `Favoritos (${favorites.length})` }].map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              style={{ transitionDelay: menuOpen ? `${0.08 + i * 0.05}s` : "0s" }}
              onClick={(e) => (n.href === "#clube" ? navClick(n.href)(e) : setMenuOpen(false))}
              tabIndex={menuOpen ? 0 : -1}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <p className="eyebrow lj-mobile-menu__foot">NXU — Next You</p>
      </div>
    </>
  );
}
