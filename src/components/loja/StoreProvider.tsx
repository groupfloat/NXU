"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/loja/catalog";

/** `color` só vem preenchida em produtos com mais de uma cor. */
export type CartLine = { slug: string; size: string | null; qty: number; color?: string | null };

type Store = {
  /** Produtos ativos, carregados no servidor pelo layout da loja. */
  products: Product[];
  getProduct: (slug: string) => Product | undefined;
  cart: CartLine[];
  favorites: string[];
  cartCount: number;
  addToCart: (slug: string, size: string | null, qty: number, color?: string | null) => void;
  setQty: (slug: string, size: string | null, qty: number, color?: string | null) => void;
  removeFromCart: (slug: string, size: string | null, color?: string | null) => void;
  clearCart: () => void;
  isFavorite: (slug: string) => boolean;
  toggleFavorite: (slug: string) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
};

const Ctx = createContext<Store | null>(null);
const CART_KEY = "nxu-loja-cart";
const FAV_KEY = "nxu-loja-favorites";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    setCart(read(CART_KEY, []));
    setFavorites(read(FAV_KEY, []));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
  }, [favorites, loaded]);

  // Trava o scroll da página com gaveta ou busca abertas.
  useEffect(() => {
    const lock = cartOpen || searchOpen;
    document.documentElement.style.overflow = lock ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [cartOpen, searchOpen]);

  const same = (l: CartLine, slug: string, size: string | null, color?: string | null) =>
    l.slug === slug && l.size === size && (l.color ?? null) === (color ?? null);

  const addToCart = useCallback((slug: string, size: string | null, qty: number, color?: string | null) => {
    setCart((c) =>
      c.some((l) => same(l, slug, size, color))
        ? c.map((l) => (same(l, slug, size, color) ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
        : [...c, { slug, size, qty, color: color ?? null }],
    );
    setCartOpen(true);
  }, []);

  const setQty = useCallback((slug: string, size: string | null, qty: number, color?: string | null) => {
    setCart((c) =>
      qty <= 0
        ? c.filter((l) => !same(l, slug, size, color))
        : c.map((l) => (same(l, slug, size, color) ? { ...l, qty: Math.min(99, qty) } : l)),
    );
  }, []);

  const removeFromCart = useCallback((slug: string, size: string | null, color?: string | null) => {
    setCart((c) => c.filter((l) => !same(l, slug, size, color)));
  }, []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }, []);

  const bySlug = useMemo(() => new Map(products.map((p) => [p.slug, p])), [products]);
  // Itens que saíram do catálogo (arquivados no admin) somem da sacola.
  const liveCart = useMemo(() => cart.filter((l) => bySlug.has(l.slug)), [cart, bySlug]);

  const value = useMemo<Store>(
    () => ({
      products,
      getProduct: (slug) => bySlug.get(slug),
      cart: liveCart,
      favorites,
      cartCount: liveCart.reduce((n, l) => n + l.qty, 0),
      addToCart,
      setQty,
      removeFromCart,
      clearCart: () => setCart([]),
      isFavorite: (slug) => favorites.includes(slug),
      toggleFavorite,
      cartOpen,
      setCartOpen,
      searchOpen,
      setSearchOpen,
    }),
    [products, bySlug, liveCart, favorites, addToCart, setQty, removeFromCart, toggleFavorite, cartOpen, searchOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore precisa estar dentro de <StoreProvider>");
  return s;
}
