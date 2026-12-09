"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/config/site";
import { track } from "@/lib/analytics";
import { ArrowButton } from "@/components/ArrowButton";
import { Logo } from "@/components/Logo";
import { PrivacyLink } from "@/components/PrivacySheet";
import { Reveal } from "@/components/Reveal";

const SHOP = [
  { href: "/loja/categoria/todos", label: "Todos" },
  { href: "/loja/categoria/camisas", label: "Camisas" },
  { href: "/loja/categoria/acessorios", label: "Acessórios" },
  { href: "/loja/categoria/sale", label: "Sale" },
];

export function StoreFooter() {
  const [name, setName] = useState("");
  const connect = [
    { href: site.instagramUrl, label: "Instagram" },
    ...(site.whatsappNumber ? [{ href: `https://wa.me/${site.whatsappNumber}`, label: "WhatsApp" }] : []),
    { href: "https://www.tiktok.com/", label: "TikTok" },
  ];

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = `Olá! Sou ${name.trim() || "cliente"} e quero entrar para o clube NXU e ganhar 10% off na primeira compra.`;
    if (site.whatsappNumber) {
      window.open(`https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    } else {
      window.location.href = "/#acesso";
    }
  };

  return (
    <footer data-tone="dark" className="lj-footer">
      <div className="lj-footer__club" id="clube">
        <Reveal as="p" className="eyebrow lj-footer__eyebrow" y={10}>
          Clube NXU
        </Reveal>
        <Reveal as="h2" className="lj-title" delay={0.08}>
          <span className="line">10% off na</span>
          <span className="line">primeira compra.</span>
        </Reveal>
        <Reveal as="p" className="lj-footer__sub" delay={0.16}>
          Entre para o clube e receba lançamentos, drops e ofertas antes de todo mundo.
        </Reveal>
        <Reveal delay={0.24} className="lj-footer__form-wrap">
          <form className="lj-footer__form" onSubmit={join}>
            <label className="field">
              <span className="sr-only">Seu nome</span>
              <input
                type="text"
                name="name"
                autoComplete="given-name"
                placeholder="Seu nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <ArrowButton type="submit" variant="light">
              Entrar para o clube
            </ArrowButton>
          </form>
        </Reveal>
      </div>

      <div className="lj-footer__cols">
        <div>
          <p className="eyebrow lj-footer__label">Loja</p>
          {SHOP.map((l) => (
            <Link key={l.href} href={l.href}>
              <span className="link">{l.label}</span>
            </Link>
          ))}
        </div>
        <div>
          <p className="eyebrow lj-footer__label">Conecte-se</p>
          {connect.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => l.label === "Instagram" && track("instagram_click", { location: "loja_footer" })}
            >
              <span className="link">{l.label}</span>
            </a>
          ))}
        </div>
        <div>
          <p className="eyebrow lj-footer__label">Ajuda</p>
          <Link href="/loja/sobre#contato">
            <span className="link">Atendimento</span>
          </Link>
          <Link href="/loja/sobre">
            <span className="link">Onde encontrar</span>
          </Link>
          <Link href="/">
            <span className="link">Lista de lançamento</span>
          </Link>
        </div>
      </div>

      {/* Mesma barra final da landing */}
      <div className="footer lj-footer__bar">
        <div className="footer__brand">
          <Logo className="footer__logo" />
          <span>Next You</span>
        </div>
        <nav className="footer__links" aria-label="Rodapé">
          <a href={site.instagramUrl} className="link" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <PrivacyLink className="link">Privacidade</PrivacyLink>
        </nav>
        <div className="footer__copy">© {new Date().getFullYear()} NXU</div>
      </div>
    </footer>
  );
}
