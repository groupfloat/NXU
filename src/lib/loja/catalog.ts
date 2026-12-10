/**
 * Catálogo da loja NXU: tipos, constantes e utilitários.
 *
 * Os produtos vêm do Supabase (tabela public.nxu_products, gerenciada em /admin/produtos).
 * STATIC_PRODUCTS é o catálogo de origem: serve de fallback enquanto o banco não está
 * configurado e é a base do seed da migração.
 */

export const CATEGORY_SLUGS = ["camisas", "leggings", "acessorios"] as const;
export type CategorySlug = (typeof CATEGORY_SLUGS)[number];
export const COLLECTION_SLUGS = ["mais-vendidos", "lancamentos"] as const;
export type CollectionSlug = (typeof COLLECTION_SLUGS)[number];

export type Product = {
  slug: string;
  name: string;
  description: string;
  category: CategorySlug;
  collections: CollectionSlug[];
  /** Cor principal: a das fotos em `images`. */
  color: ColorSlug;
  /** Outras cores disponíveis, cada uma com as próprias fotos (vazio = usa as fotos principais). */
  variants?: ColorVariant[];
  price: number;
  /** Preço "de" quando o produto está em promoção. */
  compareAt?: number;
  isNew?: boolean;
  sizes?: string[];
  details?: { material?: string; care?: string; warranty?: string };
  /** URLs das fotos, na ordem: a 1ª é a principal do card, a 2ª aparece no hover. */
  images: string[];
  /** Produtos sugeridos em "Complete o look". */
  completeTheLook?: string[];
  /** Data de entrada no catálogo (ordenação "Mais recentes"). */
  addedAt: string;
};

export const COLORS = {
  preto: { label: "Preto", hex: "#000000" },
  areia: { label: "Areia", hex: "#aea58a" },
  verde: { label: "Verde", hex: "#2f5a3c" },
  rosa: { label: "Rosa", hex: "#f2b9b7" },
  azul: { label: "Azul", hex: "#1a73e8" },
  cinza: { label: "Cinza", hex: "#b7b7b7" },
  marinho: { label: "Marinho", hex: "#1c1f6b" },
  laranja: { label: "Laranja", hex: "#ff7a1a" },
  "off-white": { label: "Off-white", hex: "#efeee8" },
  vinho: { label: "Vinho", hex: "#4a1f2a" },
} as const;
export type ColorSlug = keyof typeof COLORS;
export type ColorVariant = { color: ColorSlug; images: string[] };
export const MAX_COLOR_VARIANTS = 9;

/** Todas as cores do produto, a principal primeiro. */
export const productColors = (p: Pick<Product, "color" | "variants">): ColorSlug[] => [
  p.color,
  ...(p.variants ?? []).map((v) => v.color).filter((c) => c !== p.color),
];

/** Fotos de uma cor; sem fotos próprias, usa as principais. */
export function imagesForColor(p: Pick<Product, "color" | "variants" | "images">, color: ColorSlug | null | undefined): string[] {
  if (!color || color === p.color) return p.images;
  const own = p.variants?.find((v) => v.color === color)?.images ?? [];
  return own.length ? own : p.images;
}

export const SIZES = ["PP", "P", "M", "G", "GG", "XGG"];

export const CATEGORIES: { slug: "todos" | CategorySlug | "sale"; label: string }[] = [
  { slug: "todos", label: "Todos" },
  { slug: "camisas", label: "Camisas" },
  { slug: "leggings", label: "Leggings" },
  { slug: "acessorios", label: "Acessórios" },
  { slug: "sale", label: "Sale" },
];

export const COLLECTIONS: { slug: CollectionSlug; label: string }[] = [
  { slug: "mais-vendidos", label: "Mais vendidos" },
  { slug: "lancamentos", label: "Lançamentos" },
];

const cotton = {
  material: "100% algodão. Feito no Brasil.",
  care: "Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.",
  warranty: "Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação.",
};
const leather = {
  material: "100% couro legítimo. Feito no Brasil.",
  care: "Limpar com pano úmido. Não deixar exposta ao sol por longos períodos.",
  warranty: "Garantia de 1 ano contra defeitos de fabricação.",
};
const steel = {
  material: "100% aço inoxidável. Livre de BPA.",
  care: "Lavar à mão. Não colocar na lava-louças nem no freezer.",
  warranty: "Garantia vitalícia na vedação da tampa.",
};

type SeedProduct = Omit<Product, "images"> & { images: number };

const SEED: SeedProduct[] = [
  {
    slug: "legging-canyon",
    name: "Legging Canyon",
    description: "Cintura alta, toque macio e compressão na medida para treinar, andar e ficar.",
    category: "leggings",
    collections: ["mais-vendidos", "lancamentos"],
    color: "vinho",
    price: 229,
    isNew: true,
    sizes: SIZES,
    details: {
      material: "Poliamida com elastano. Feito no Brasil.",
      care: "Lavar do avesso em água fria, ciclo delicado. Não usar amaciante nem secadora.",
      warranty: "Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação.",
    },
    images: 3,
    addedAt: "2026-12-09",
  },
  {
    slug: "dust-bowl-jersey",
    name: "Camisa Dust Bowl",
    description: "O bege clássico se funde ao vinho num visual atemporal, pronto para a rua.",
    category: "camisas",
    collections: [],
    color: "areia",
    price: 199,
    compareAt: 289,
    sizes: SIZES,
    details: cotton,
    images: 4,
    addedAt: "2026-08-10",
  },
  {
    slug: "after-hours-jersey",
    name: "Camisa After Hours",
    description: "Ondas de cobalto que se desfazem em água-marinha sob as luzes da cidade.",
    category: "camisas",
    collections: ["mais-vendidos"],
    color: "azul",
    price: 289,
    sizes: SIZES,
    details: cotton,
    images: 4,
    addedAt: "2026-08-20",
  },
  {
    slug: "midnight-shift-jersey",
    name: "Camisa Midnight Shift",
    description: "Detalhes dourados que cortam o preto, feita para quem é dono da noite.",
    category: "camisas",
    collections: ["mais-vendidos", "lancamentos"],
    color: "preto",
    price: 319,
    isNew: true,
    sizes: SIZES,
    details: cotton,
    images: 4,
    completeTheLook: ["football-blackout", "water-bottle-stealth"],
    addedAt: "2026-11-15",
  },
  {
    slug: "neon-nights-jersey",
    name: "Camisa Neon Nights",
    description: "Rosa contra marinho: perfeita para se destacar na multidão.",
    category: "camisas",
    collections: ["mais-vendidos"],
    color: "rosa",
    price: 289,
    sizes: SIZES,
    details: cotton,
    images: 2,
    addedAt: "2026-09-12",
  },
  {
    slug: "heat-wave-jersey",
    name: "Camisa Heat Wave",
    description: "O laranja escorre para o vermelho e traz o calor do verão para o seu giro.",
    category: "camisas",
    collections: [],
    color: "laranja",
    price: 179,
    compareAt: 289,
    sizes: SIZES,
    details: cotton,
    images: 4,
    completeTheLook: ["football-flare"],
    addedAt: "2026-07-30",
  },
  {
    slug: "football-blackout",
    name: "Bola Blackout",
    description: "Bola de jogo toda preta, que impõe respeito.",
    category: "acessorios",
    collections: [],
    color: "preto",
    price: 149,
    compareAt: 219,
    details: leather,
    images: 2,
    completeTheLook: ["midnight-shift-jersey", "water-bottle-stealth"],
    addedAt: "2026-07-01",
  },
  {
    slug: "gift-card",
    name: "Gift Card",
    description:
      "A chave para a coleção inteira. Presenteie com NXU, válido na loja online e nas lojas físicas. Máximo de 1 por cliente.",
    category: "acessorios",
    collections: ["lancamentos"],
    color: "off-white",
    price: 250,
    isNew: true,
    images: 4,
    addedAt: "2026-11-20",
  },
  {
    slug: "water-bottle-stealth",
    name: "Garrafa Stealth",
    description: "Hidratação em preto fosco para os minimalistas.",
    category: "acessorios",
    collections: [],
    color: "preto",
    price: 129,
    details: steel,
    images: 2,
    completeTheLook: ["midnight-shift-jersey", "football-blackout"],
    addedAt: "2026-06-15",
  },
  {
    slug: "football-flare",
    name: "Bola Flare",
    description: "Couro laranja-fogo que ilumina o campo.",
    category: "acessorios",
    collections: [],
    color: "laranja",
    price: 219,
    details: leather,
    images: 2,
    completeTheLook: ["heat-wave-jersey"],
    addedAt: "2026-06-20",
  },
  {
    slug: "football-concrete",
    name: "Bola Concrete",
    description: "Um cinza limpo em homenagem às raízes do futebol de rua.",
    category: "acessorios",
    collections: ["lancamentos"],
    color: "cinza",
    price: 219,
    isNew: true,
    details: leather,
    images: 2,
    completeTheLook: ["water-bottle-ghost"],
    addedAt: "2026-11-10",
  },
  {
    slug: "water-bottle-ghost",
    name: "Garrafa Ghost",
    description: "Um cinza sutil que se move como fumaça.",
    category: "acessorios",
    collections: [],
    color: "cinza",
    price: 129,
    details: steel,
    images: 2,
    completeTheLook: ["football-concrete"],
    addedAt: "2026-06-10",
  },
  {
    slug: "classic-duffel",
    name: "Bolsa Classic Duffel",
    description: "Visual vintage na medida certa, disponível em 4 combinações de cores.",
    category: "acessorios",
    collections: ["lancamentos"],
    color: "marinho",
    price: 349,
    isNew: true,
    images: 4,
    addedAt: "2026-11-25",
  },
];

/** Catálogo de origem com as fotos de /public/loja/<slug>-<n>.webp. */
export const STATIC_PRODUCTS: Product[] = SEED.map((p) => ({
  ...p,
  images: Array.from({ length: p.images }, (_, i) => `/loja/${p.slug}-${i + 1}.webp`),
}));

/** Foto usada quando um produto ainda não tem nenhuma. */
export const PLACEHOLDER_IMAGE = "/loja/placeholder.webp";

export const getProduct = (list: Product[], slug: string) => list.find((p) => p.slug === slug);

/** n começa em 1. */
export const productImage = (p: Pick<Product, "images">, n: number) => p.images[n - 1] ?? PLACEHOLDER_IMAGE;

/** Imagem principal do card (vista frontal) e a de hover. */
export const cardImages = (p: Pick<Product, "images">) => ({
  main: p.images[0] ?? PLACEHOLDER_IMAGE,
  hover: p.images[1] ?? null,
});

export const isOnSale = (p: Product) => !!p.compareAt && p.compareAt > p.price;

export const discountPct = (p: Product) =>
  isOnSale(p) ? Math.round((1 - p.price / (p.compareAt as number)) * 100) : 0;

export const byCollection = (list: Product[], c: CollectionSlug) => list.filter((p) => p.collections.includes(c));

export const saleProducts = (list: Product[]) => list.filter(isOnSale);

export const categoryLabel = (c: CategorySlug) =>
  c === "camisas" ? "Camisas" : c === "leggings" ? "Leggings" : "Acessórios";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatPrice = (v: number) => brl.format(v);

/** Frete grátis acima deste valor (faixa preta da home e carrinho). */
export const FREE_SHIPPING_FROM = 499;
