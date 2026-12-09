"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { categoryLabel, discountPct, formatPrice, isOnSale, productImage, type Product } from "@/lib/loja/catalog";
import { FavoriteButton, ProductRow } from "./ProductCard";
import { useStore } from "./StoreProvider";
import { MinusIcon, PlusIcon } from "./icons";

const TABS = [
  { id: "material", label: "Material" },
  { id: "care", label: "Cuidados" },
  { id: "warranty", label: "Garantia" },
] as const;

export function ProductView({ product, look }: { product: Product; look: Product[] }) {
  const { addToCart } = useStore();
  const tabs = TABS.filter((t) => product.details?.[t.id]);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"] | undefined>(tabs[0]?.id);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [active, setActive] = useState(0);
  const imgs = Array.from({ length: product.images }, (_, i) => productImage(product, i + 1));
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  // Destaca a miniatura da foto que está na tela.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        });
      },
      { threshold: 0.55 },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [product.slug]);

  const needsSize = !!product.sizes?.length;
  const add = () => {
    if (needsSize && !size) {
      setSizeError(true);
      return;
    }
    addToCart(product.slug, size, qty);
  };

  const buyNowHref = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(
        `Olá! Quero comprar: ${qty}x ${product.name}${size ? ` (${size})` : ""} — ${formatPrice(product.price * qty)}`,
      )}`
    : null;

  const badges = [
    product.collections.includes("mais-vendidos") ? "Mais vendido" : null,
    product.isNew ? "Novo" : null,
    isOnSale(product) ? `-${discountPct(product)}%` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="lj-pdp">
      <div className="lj-pdp__info">
        <div className="lj-pdp__sticky">
          <nav className="lj-crumbs" aria-label="Você está em">
            <Link href="/loja">Início</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/loja/categoria/${product.category}`}>{categoryLabel(product.category)}</Link>
          </nav>
          {badges.length ? (
            <div className="lj-pdp__badges">
              {badges.map((b) => (
                <span key={b} className="lj-badge lj-badge--dark">
                  {b}
                </span>
              ))}
            </div>
          ) : null}
          <div className="lj-pdp__title">
            <h1 className="lj-h2">{product.name}</h1>
            <FavoriteButton slug={product.slug} className="lj-fav lj-fav--outline" />
          </div>
          <p className="lj-pdp__price">
            {isOnSale(product) ? <s>{formatPrice(product.compareAt as number)}</s> : null}
            {formatPrice(product.price)}
            <span className="lj-muted"> ou 3x de {formatPrice(product.price / 3)} sem juros</span>
          </p>
          <p className="lj-pdp__desc">{product.description}</p>

          {tabs.length ? (
            <div className="lj-pdp__tabs">
              <div role="tablist" aria-label="Detalhes do produto">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls="tab-panel"
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
                {tab ? product.details?.[tab] : null}
              </p>
            </div>
          ) : null}

          {needsSize ? (
            <fieldset className="lj-pdp__sizes">
              <legend className="lj-eyebrow">
                Tamanho{sizeError ? <span className="lj-error"> · escolha um tamanho</span> : null}
              </legend>
              <div>
                {product.sizes!.map((s) => (
                  <label key={s} className="lj-size">
                    <input
                      type="radio"
                      name="size"
                      value={s}
                      checked={size === s}
                      onChange={() => {
                        setSize(s);
                        setSizeError(false);
                      }}
                    />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="lj-pdp__qty">
            <span className="lj-eyebrow">Quantidade</span>
            <div className="lj-qty">
              <button type="button" aria-label="Diminuir quantidade" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                <MinusIcon width={16} height={16} />
              </button>
              <span aria-live="polite">{qty}</span>
              <button type="button" aria-label="Aumentar quantidade" onClick={() => setQty((q) => Math.min(99, q + 1))}>
                <PlusIcon width={16} height={16} />
              </button>
            </div>
          </div>

          <div className="lj-pdp__buttons">
            <button type="button" className="lj-btn lj-btn--dark lj-btn--block lj-btn--lg" onClick={add}>
              Adicionar à sacola
            </button>
            {buyNowHref ? (
              <a href={buyNowHref} target="_blank" rel="noopener noreferrer" className="lj-btn lj-btn--soft lj-btn--block lj-btn--lg">
                Comprar pelo WhatsApp
              </a>
            ) : null}
          </div>

          {look.length ? (
            <div className="lj-pdp__look">
              <p className="lj-eyebrow">Complete o look</p>
              {look.map((p) => (
                <ProductRow key={p.slug} product={p} />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="lj-pdp__gallery">
        {imgs.map((src, i) => (
          <div
            key={src}
            className="lj-pdp__shot"
            data-i={i}
            id={`foto-${i + 1}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
          >
            <Image src={src} alt={`${product.name} — foto ${i + 1}`} fill priority={i === 0} sizes="(max-width: 809px) 100vw, 50vw" className="lj-cover" />
          </div>
        ))}
        {imgs.length > 1 ? (
          <div className="lj-pdp__thumbs" aria-label="Fotos">
            {imgs.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`Ver foto ${i + 1}`}
                aria-current={active === i || undefined}
                onClick={() => refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                <Image src={src} alt="" fill sizes="40px" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
