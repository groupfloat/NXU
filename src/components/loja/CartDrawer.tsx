"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { site } from "@/config/site";
import { cardImages, formatPrice, FREE_SHIPPING_FROM, getProduct } from "@/lib/loja/catalog";
import { useStore } from "./StoreProvider";
import { CloseIcon, MinusIcon, PlusIcon } from "./icons";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, removeFromCart } = useStore();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  const lines = cart
    .map((l) => ({ ...l, product: getProduct(l.slug) }))
    .filter((l): l is typeof l & { product: NonNullable<typeof l.product> } => !!l.product);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const missing = Math.max(0, FREE_SHIPPING_FROM - subtotal);

  const checkoutText = [
    "Olá! Quero finalizar este pedido na loja NXU:",
    ...lines.map((l) => `• ${l.qty}x ${l.product.name}${l.size ? ` (${l.size})` : ""} — ${formatPrice(l.product.price * l.qty)}`),
    `Subtotal: ${formatPrice(subtotal)}`,
  ].join("\n");
  const checkoutHref = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(checkoutText)}`
    : null;

  return (
    <div className="lj-drawer" data-open={cartOpen || undefined} aria-hidden={!cartOpen}>
      <button type="button" className="lj-drawer__scrim" aria-label="Fechar sacola" tabIndex={-1} onClick={() => setCartOpen(false)} />
      <aside className="lj-drawer__panel" role="dialog" aria-modal="true" aria-label="Sacola">
        <div className="lj-drawer__head">
          <h2>Sacola</h2>
          <button type="button" className="lj-icon-btn" aria-label="Fechar sacola" onClick={() => setCartOpen(false)} tabIndex={cartOpen ? 0 : -1}>
            <CloseIcon />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="lj-drawer__empty">
            <p>Sua sacola está vazia.</p>
            <Link href="/loja/categoria/todos" className="lj-btn lj-btn--dark" onClick={() => setCartOpen(false)} tabIndex={cartOpen ? 0 : -1}>
              Ver produtos
            </Link>
          </div>
        ) : (
          <>
            <p className="lj-drawer__ship">
              {missing > 0 ? (
                <span>
                  Faltam <strong>{formatPrice(missing)}</strong> para frete grátis
                </span>
              ) : (
                <span>Você ganhou frete grátis</span>
              )}
              <span className="lj-drawer__bar">
                <span style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100)}%` }} />
              </span>
            </p>
            <ul className="lj-drawer__list">
              {lines.map((l) => (
                <li key={`${l.slug}-${l.size}`} className="lj-line">
                  <Link href={`/loja/produto/${l.slug}`} className="lj-line__media" onClick={() => setCartOpen(false)} tabIndex={cartOpen ? 0 : -1}>
                    <Image src={cardImages(l.product).main} alt={l.product.name} fill sizes="88px" />
                  </Link>
                  <div className="lj-line__info">
                    <div className="lj-line__top">
                      <span>{l.product.name}</span>
                      <span>{formatPrice(l.product.price * l.qty)}</span>
                    </div>
                    {l.size ? <span className="lj-line__meta">Tamanho {l.size}</span> : null}
                    <div className="lj-line__bottom">
                      <div className="lj-qty lj-qty--sm">
                        <button type="button" aria-label="Diminuir" onClick={() => setQty(l.slug, l.size, l.qty - 1)} tabIndex={cartOpen ? 0 : -1}>
                          <MinusIcon width={14} height={14} />
                        </button>
                        <span aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label="Aumentar" onClick={() => setQty(l.slug, l.size, l.qty + 1)} tabIndex={cartOpen ? 0 : -1}>
                          <PlusIcon width={14} height={14} />
                        </button>
                      </div>
                      <button type="button" className="lj-line__remove" onClick={() => removeFromCart(l.slug, l.size)} tabIndex={cartOpen ? 0 : -1}>
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="lj-drawer__foot">
              <div className="lj-drawer__total">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <p className="lj-drawer__note">Frete e descontos calculados na finalização.</p>
              {checkoutHref ? (
                <a href={checkoutHref} target="_blank" rel="noopener noreferrer" className="lj-btn lj-btn--dark lj-btn--block" tabIndex={cartOpen ? 0 : -1}>
                  Finalizar compra
                </a>
              ) : (
                <button type="button" className="lj-btn lj-btn--dark lj-btn--block" disabled title="Checkout ainda não configurado">
                  Finalizar compra
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
