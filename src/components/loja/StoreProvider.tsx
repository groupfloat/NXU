"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type CartLine = { slug: string; size: string | null; qty: number };

type Store = {
  cart: CartLine[];
  favorites: string[];
  cartCount: number;
  addToCart: (slug: string, size: string | null, qty: number) => void;
  setQty: (slug: string, size: string | null, qty: number) => void;
  removeFromCart: (slug: string, size: string | null) => void;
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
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

  const same = (l: CartLine, slug: string, size: string | null) => l.slug === slug && l.size === size;

  const addToCart = useCallback((slug: string, size: string | null, qty: number) => {
    setCart((c) =>
      c.some((l) => same(l, slug, size))
        ? c.map((l) => (same(l, slug, size) ? { ...l, qty: Math.min(99, l.qty + qty) } : l))
        : [...c, { slug, size, qty }],
    );
    setCartOpen(true);
  }, []);

  const setQty = useCallback((slug: string, size: string | null, qty: number) => {
    setCart((c) =>
      qty <= 0 ? c.filter((l) => !same(l, slug, size)) : c.map((l) => (same(l, slug, size) ? { ...l, qty: Math.min(99, qty) } : l)),
    );
  }, []);

  const removeFromCart = useCallback((slug: string, size: string | null) => {
    setCart((c) => c.filter((l) => !same(l, slug, size)));
  }, []);

  const toggleFavorite = useCallback((slug: string) => {
    setFavorites((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }, []);

  const value = useMemo<Store>(
    () => ({
      cart,
      favorites,
      cartCount: cart.reduce((n, l) => n + l.qty, 0),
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
    [cart, favorites, addToCart, setQty, removeFromCart, toggleFavorite, cartOpen, searchOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore precisa estar dentro de <StoreProvider>");
  return s;
}
