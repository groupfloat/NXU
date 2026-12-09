"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/config/site";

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
    { href: "https://www.youtube.com/", label: "YouTube" },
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
    <footer className="lj-footer" id="clube">
      <div className="lj-footer__top">
        <div className="lj-footer__club">
          <p className="lj-footer__logo">NXU</p>
          <p>Entre para o clube e ganhe 10% off na primeira compra</p>
          <form className="lj-footer__form" onSubmit={join}>
            <input
              type="text"
              name="name"
              autoComplete="given-name"
              placeholder="Seu nome"
              aria-label="Seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button type="submit">Entrar</button>
          </form>
        </div>
        <div className="lj-footer__cols">
          <div>
            <p className="lj-footer__label">Loja</p>
            {SHOP.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </div>
          <div>
            <p className="lj-footer__label">Conecte-se</p>
            {connect.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </div>
      <p className="lj-footer__bottom">
        © {new Date().getFullYear()} NXU — NEXT YOU ·{" "}
        <Link href="/privacidade">Privacidade</Link>
      </p>
    </footer>
  );
}
