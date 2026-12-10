"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/produtos", label: "Visão geral", exact: true },
  { href: "/admin/produtos/lista", label: "Lista" },
  { href: "/admin/produtos/quadro", label: "Quadro" },
  { href: "/admin/produtos/fotos", label: "Fotos" },
];

/** Cabeçalho das telas de produtos: trilha, título grande, ferramentas à direita e abas. */
export function PageHead({
  crumb = "Produtos",
  title,
  tools,
  tabs = true,
}: {
  crumb?: React.ReactNode;
  title: string;
  tools?: React.ReactNode;
  tabs?: boolean;
}) {
  const pathname = usePathname();
  return (
    <header className="pa-head">
      <p className="pa-head__crumb">{crumb}</p>
      <div className="pa-head__row">
        <h1 className="pa-head__title">{title}</h1>
        {tools ? <div className="pa-head__tools">{tools}</div> : null}
      </div>
      {tabs ? (
        <nav className="pa-tabs" aria-label="Visualizações">
          {TABS.map((t) => {
            const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}>
                {t.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
