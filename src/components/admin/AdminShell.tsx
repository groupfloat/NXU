"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { signOut } from "@/app/admin/actions";
import { ToastProvider } from "./Toast";
import { IBoard, IBox, ICollapse, IExternal, IHome, IImage, ILogout, IMenu, IPlus, ISearch, ISlides, IUsers } from "./icons";

export type ShellCategory = { slug: string; label: string; count: number; color: string };

type Props = {
  email: string;
  demo: boolean;
  total: number;
  categories: ShellCategory[];
  children: React.ReactNode;
};

const NAV = [
  { href: "/admin/produtos", label: "Visão geral", icon: IHome, exact: true },
  { href: "/admin/produtos/lista", label: "Produtos", icon: IBox },
  { href: "/admin/produtos/quadro", label: "Quadro", icon: IBoard },
  { href: "/admin/produtos/fotos", label: "Fotos", icon: IImage },
  { href: "/admin/produtos/banners", label: "Banners", icon: ISlides },
];

export function AdminShell({ email, demo, total, categories, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  // ⌘K / Ctrl+K foca a busca, como na referência.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  return (
    <ToastProvider>
    <div className="pa" data-nav-open={open || undefined}>
      <header className="pa-topbar">
        <button type="button" className="pa-icon-btn" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <IMenu />
        </button>
        <Link href="/admin/produtos" className="pa-topbar__brand" aria-label="Painel da loja">
          <Logo className="pa-topbar__logo" title={null} />
          <span>Loja</span>
        </Link>
        <Link href="/admin/produtos/novo" className="pa-icon-btn pa-icon-btn--dark" aria-label="Novo produto">
          <IPlus />
        </Link>
      </header>

      <div className="pa-scrim" onClick={() => setOpen(false)} aria-hidden="true" />

      <aside className="pa-side" aria-label="Navegação do painel">
        <div className="pa-account">
          <span className="pa-account__mark">
            <Logo title={null} />
          </span>
          <span className="pa-account__text">
            <strong>NXU Loja</strong>
            <small title={email}>{email}</small>
          </span>
          <button type="button" className="pa-icon-btn pa-account__collapse" aria-label="Fechar menu" onClick={() => setOpen(false)}>
            <ICollapse />
          </button>
        </div>

        <form
          className="pa-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = searchRef.current?.value.trim() ?? "";
            router.push(`/admin/produtos/lista${q ? `?q=${encodeURIComponent(q)}` : ""}`);
          }}
        >
          <ISearch />
          <input ref={searchRef} type="search" placeholder="Buscar produto" aria-label="Buscar produto" />
          <kbd>⌘K</kbd>
        </form>

        <nav className="pa-nav">
          <p className="pa-nav__title">Essenciais</p>
          {NAV.map(({ href, label, icon: Icon, exact }) => (
            <Link key={href} href={href} className="pa-nav__item" aria-current={isActive(href, exact) ? "page" : undefined}>
              <Icon />
              <span>{label}</span>
              {href === "/admin/produtos/lista" ? <em>{total}</em> : null}
            </Link>
          ))}
          <Link href="/admin/waitlist" className="pa-nav__item">
            <IUsers />
            <span>Waitlist</span>
          </Link>
        </nav>

        <div className="pa-group">
          <div className="pa-group__head">
            <button type="button" className="pa-group__toggle" aria-expanded={catsOpen} onClick={() => setCatsOpen((v) => !v)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d={catsOpen ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
              </svg>
              Categorias
            </button>
            <Link href="/admin/produtos/novo" className="pa-icon-btn pa-icon-btn--sm" aria-label="Novo produto">
              <IPlus />
            </Link>
          </div>
          {catsOpen ? (
            <div className="pa-group__items">
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/admin/produtos/lista?categoria=${c.slug}`}
                  className="pa-nav__item pa-nav__item--cat"
                >
                  <span className="pa-swatch" style={{ background: c.color }} aria-hidden="true" />
                  <span>{c.label}</span>
                  <em>{c.count}</em>
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="pa-side__foot">
          <a href="/loja" target="_blank" rel="noreferrer" className="pa-nav__item">
            <IExternal />
            <span>Ver loja</span>
          </a>
          {demo ? null : (
            <form action={signOut}>
              <button className="pa-nav__item" type="submit">
                <ILogout />
                <span>Sair</span>
              </button>
            </form>
          )}
        </div>
      </aside>

      <main className="pa-main">
        {demo ? (
          <p className="pa-demo">
            <strong>Modo demonstração.</strong> Supabase não configurado neste ambiente: o painel mostra o catálogo estático e
            não salva alterações.
          </p>
        ) : null}
        {children}
      </main>
    </div>
    </ToastProvider>
  );
}
