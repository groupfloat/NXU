"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { site } from "@/config/site";
import { track } from "@/lib/analytics";
import { cardImages, COLORS, formatPrice, FREE_SHIPPING_FROM, imagesForColor, type ColorSlug } from "@/lib/loja/catalog";
import { LinkButton } from "./LinkButton";
import { useStore } from "./StoreProvider";
import { CloseIcon, MinusIcon, PlusIcon } from "./icons";

const colorName = (c?: string | null) => (c ? (COLORS[c as ColorSlug]?.label ?? null) : null);

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, removeFromCart, cartCount, getProduct } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Esc fecha; o foco entra na gaveta e volta para quem abriu (como o sheet de Privacidade).
  useEffect(() => {
    if (!cartOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 60);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [cartOpen, setCartOpen]);

  const lines = cart
    .map((l) => ({ ...l, product: getProduct(l.slug) }))
    .filter((l): l is typeof l & { product: NonNullable<typeof l.product> } => !!l.product);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const missing = Math.max(0, FREE_SHIPPING_FROM - subtotal);
  const ti = cartOpen ? 0 : -1;
  const close = () => setCartOpen(false);

  const checkoutText = [
    "Olá! Quero finalizar este pedido na loja NXU:",
    ...lines.map((l) => {
      const opts = [colorName(l.color), l.size].filter(Boolean).join(", ");
      return `• ${l.qty}x ${l.product.name}${opts ? ` (${opts})` : ""} — ${formatPrice(l.product.price * l.qty)}`;
    }),
    `Subtotal: ${formatPrice(subtotal)}`,
  ].join("\n");
  const checkoutHref = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(checkoutText)}`
    : null;

  return (
    <div className="lj-layer lj-drawer" data-open={cartOpen || undefined} aria-hidden={!cartOpen}>
      <button type="button" className="lj-layer__scrim" aria-label="Fechar sacola" tabIndex={-1} onClick={close} />
      <aside className="lj-drawer__panel" role="dialog" aria-modal="true" aria-labelledby="lj-bag-title">
        <span className="sheet__grabber lj-show-mobile" aria-hidden="true" />
        <div className="lj-drawer__head">
          <div>
            <p className="eyebrow lj-drawer__eyebrow">
              {cartCount} {cartCount === 1 ? "item" : "itens"}
            </p>
            <h2 id="lj-bag-title" className="sheet__title">
              Sua sacola
            </h2>
          </div>
          <button ref={closeRef} type="button" className="sheet__close" aria-label="Fechar sacola" onClick={close} tabIndex={ti}>
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="lj-drawer__empty">
            <p className="lj-lead">Sua sacola está vazia.</p>
            <p className="muted">Que tal começar pelos mais vendidos?</p>
            <LinkButton href="/loja/categoria/todos" onClick={close} tabIndex={ti}>
              Ver produtos
            </LinkButton>
          </div>
        ) : (
          <>
            <div className="lj-drawer__ship">
              <p>
                {missing > 0 ? (
                  <>
                    Faltam <strong>{formatPrice(missing)}</strong> para o frete grátis
                  </>
                ) : (
                  <>Você ganhou frete grátis</>
                )}
              </p>
              <span className="lj-drawer__bar">
                <span style={{ transform: `scaleX(${Math.min(1, subtotal / FREE_SHIPPING_FROM)})` }} />
              </span>
            </div>
            <ul className="lj-drawer__list">
              {lines.map((l) => (
                <li key={`${l.slug}-${l.size}-${l.color ?? ""}`} className="lj-line">
                  <Link href={`/loja/produto/${l.slug}`} className="lj-line__media frame" onClick={close} tabIndex={ti}>
                    <Image
                      src={(l.color ? imagesForColor(l.product, l.color as ColorSlug)[0] : null) ?? cardImages(l.product).main}
                      alt={l.product.name}
                      fill
                      sizes="88px"
                    />
                  </Link>
                  <div className="lj-line__info">
                    <div className="lj-line__top">
                      <span>{l.product.name}</span>
                      <span>{formatPrice(l.product.price * l.qty)}</span>
                    </div>
                    {l.size || colorName(l.color) ? (
                      <span className="lj-line__meta eyebrow">
                        {[colorName(l.color), l.size ? `Tamanho ${l.size}` : null].filter(Boolean).join(" · ")}
                      </span>
                    ) : null}
                    <div className="lj-line__bottom">
                      <div className="lj-qty lj-qty--sm">
                        <button type="button" aria-label="Diminuir" onClick={() => setQty(l.slug, l.size, l.qty - 1, l.color)} tabIndex={ti}>
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label="Aumentar" onClick={() => setQty(l.slug, l.size, l.qty + 1, l.color)} tabIndex={ti}>
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <button type="button" className="lj-text-btn" onClick={() => removeFromCart(l.slug, l.size, l.color)} tabIndex={ti}>
                        <span className="link">Remover</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="lj-drawer__foot">
              <div className="lj-drawer__total">
                <span className="eyebrow">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <p className="lj-drawer__note">Frete e descontos calculados na finalização. Até 3x sem juros.</p>
              {checkoutHref ? (
                <a
                  href={checkoutHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--block"
                  data-cursor="join"
                  tabIndex={ti}
                  onClick={() => track("checkout_click", { items: cartCount, value: subtotal })}
                >
                  <span className="btn__label">Finalizar compra</span>
                  <span className="btn__arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              ) : (
                <button type="button" className="btn btn--block" disabled title="Checkout ainda não configurado">
                  <span className="btn__label">Finalizar compra</span>
                </button>
              )}
              <button type="button" className="lj-text-btn lj-drawer__keep" onClick={close} tabIndex={ti}>
                <span className="link">Continuar comprando</span>
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
