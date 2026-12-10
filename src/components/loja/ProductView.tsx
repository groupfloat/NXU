"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { track } from "@/lib/analytics";
import { Reveal } from "@/components/Reveal";
import {
  categoryLabel,
  COLORS,
  discountPct,
  formatPrice,
  FREE_SHIPPING_FROM,
  imagesForColor,
  isOnSale,
  productColors,
  productImage,
  type ColorSlug,
  type Product,
} from "@/lib/loja/catalog";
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
  const colors = productColors(product);
  const multiColor = colors.length > 1;
  const [color, setColor] = useState<ColorSlug>(product.color);
  const colorImgs = imagesForColor(product, color);
  const imgs = colorImgs.length ? colorImgs : [productImage(product, 1)];
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const gallery = useRef<HTMLDivElement>(null);

  const pickColor = (c: ColorSlug) => {
    if (c === color) return;
    setColor(c);
    setActive(0);
    // Volta a galeria para a 1ª foto da nova cor (no mobile ela rola na horizontal).
    gallery.current?.scrollTo({ left: 0 });
    const top = gallery.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top, behavior: "smooth" });
  };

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
  }, [product.slug, color]);

  const needsSize = !!product.sizes?.length;
  const add = () => {
    if (needsSize && !size) {
      setSizeError(true);
      return;
    }
    addToCart(product.slug, size, qty, multiColor ? color : null);
    track("add_to_cart", { item: product.slug, size: size ?? undefined, qty, value: product.price * qty });
  };

  const buyNowHref = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(
        `Olá! Quero comprar: ${qty}x ${product.name}${
          [multiColor ? COLORS[color].label : null, size].filter(Boolean).length
            ? ` (${[multiColor ? COLORS[color].label : null, size].filter(Boolean).join(", ")})`
            : ""
        } — ${formatPrice(product.price * qty)}`,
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
        <Reveal className="lj-pdp__sticky" y={20} amount={0.05}>
          <nav className="lj-crumbs eyebrow" aria-label="Você está em">
            <Link href="/loja">Início</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/loja/categoria/${product.category}`}>{categoryLabel(product.category)}</Link>
          </nav>
          {badges.length ? (
            <div className="lj-pdp__badges">
              {badges.map((b) => (
                <span key={b} className="lj-badge lj-badge--static">
                  {b}
                </span>
              ))}
            </div>
          ) : null}
          <div className="lj-pdp__title">
            <h1 className="lj-title lj-pdp__name">{product.name}</h1>
            <FavoriteButton slug={product.slug} className="lj-fav lj-fav--outline" />
          </div>
          <p className="lj-pdp__price">
            {isOnSale(product) ? <s>{formatPrice(product.compareAt as number)}</s> : null}
            {formatPrice(product.price)}
            <span className="muted"> ou 3x de {formatPrice(product.price / 3)} sem juros</span>
          </p>
          <p className="lj-lead lj-pdp__desc">{product.description}</p>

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

          {multiColor ? (
            <fieldset className="lj-pdp__sizes lj-pdp__colors">
              <legend className="eyebrow">
                Cor <span className="lj-pdp__color-name">· {COLORS[color].label}</span>
              </legend>
              <div>
                {colors.map((c) => (
                  <label key={c} className="lj-swatch" title={COLORS[c].label}>
                    <input type="radio" name="color" value={c} checked={color === c} onChange={() => pickColor(c)} aria-label={COLORS[c].label} />
                    <span style={{ background: COLORS[c].hex }} />
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {needsSize ? (
            <fieldset className="lj-pdp__sizes" data-invalid={sizeError || undefined}>
              <legend className="eyebrow">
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
            <span className="eyebrow">Quantidade</span>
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
            <button type="button" className="btn btn--block" data-cursor="add" onClick={add}>
              <span className="btn__label">Adicionar à sacola</span>
              <span className="btn__arrow" aria-hidden="true">
                →
              </span>
            </button>
            {buyNowHref ? (
              <a
                href={buyNowHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--ghost btn--block"
                data-cursor="join"
                onClick={() => track("checkout_click", { item: product.slug, location: "pdp" })}
              >
                <span className="btn__label">Comprar pelo WhatsApp</span>
              </a>
            ) : null}
            <ul className="lj-pdp__perks">
              <li>Frete grátis acima de {formatPrice(FREE_SHIPPING_FROM).replace(",00", "")}</li>
              <li>Troca grátis em 30 dias</li>
              <li>Até 3x sem juros</li>
            </ul>
          </div>

          {look.length ? (
            <div className="lj-pdp__look">
              <p className="eyebrow muted">Complete o look</p>
              {look.map((p, i) => (
                <ProductRow key={p.slug} product={p} index={i} />
              ))}
            </div>
          ) : null}
        </Reveal>
      </div>

      <div className="lj-pdp__gallery" ref={gallery}>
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
            <Image src={src} alt={`${product.name} — foto ${i + 1}`} fill priority={i === 0} sizes="(max-width: 809px) 100vw, max(50vw, 80vh)" />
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
