/**
 * Conteúdo editável da home da loja (slides do topo e banners), gerenciado em /admin/produtos/banners.
 * Fica na tabela public.nxu_site_content (chave "loja"). Os valores abaixo são o padrão: valem
 * enquanto o banco não tem nada salvo e completam qualquer campo que faltar.
 */

export type HeroSlide = {
  image: string;
  /** Ponto da foto que fica sempre visível ao cortar (CSS object-position), ex.: "72% 30%". */
  focus: string;
  eyebrow: string;
  /** Título em até 2 linhas (quebra de linha separa as linhas). */
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
};

export type CategoryTile = { image: string; focus: string; label: string; href: string };

export type StoreContent = {
  slides: HeroSlide[];
  tiles: CategoryTile[];
  story: { image: string; focus: string; eyebrow: string; title: string; text: string };
  sale: { image: string; focus: string };
  about: { image: string; focus: string };
};

export const MAX_SLIDES = 6;
export const TILE_COUNT = 3;
/** Pasta no bucket de fotos para as imagens dos banners. */
export const BANNER_FOLDER = "banners";

export const DEFAULT_CONTENT: StoreContent = {
  slides: [
    {
      image: "/loja/hero-canyon.jpg",
      focus: "72% 30%",
      eyebrow: "Nova coleção — Vintage Road",
      title: "Feita para\na estrada.",
      subtitle: "Camisas e acessórios de edição limitada. Já disponíveis.",
      ctaLabel: "Comprar agora",
      ctaHref: "/loja/categoria/todos",
    },
  ],
  tiles: [
    { image: "/loja/cat-acessorios.webp", focus: "50% 50%", label: "Acessórios", href: "/loja/categoria/acessorios" },
    { image: "/loja/cat-camisas.webp", focus: "50% 50%", label: "Camisas", href: "/loja/categoria/camisas" },
    { image: "/loja/cat-sale.webp", focus: "50% 50%", label: "Sale", href: "/loja/categoria/sale" },
  ],
  story: {
    image: "/loja/historia.webp",
    focus: "50% 50%",
    eyebrow: "Nossa história",
    title: "Da rua\npara o jogo.",
    text: "Nascida no concreto, nossa coleção de estreia é crua: doze peças que apagam a linha entre o dia de jogo e o dia a dia.",
  },
  sale: { image: "/loja/sale.webp", focus: "50% 50%" },
  about: { image: "/loja/sobre.webp", focus: "50% 50%" },
};

/** Links sugeridos no admin. */
export const LINK_OPTIONS = [
  { href: "/loja/categoria/todos", label: "Todos os produtos" },
  { href: "/loja/categoria/camisas", label: "Camisas" },
  { href: "/loja/categoria/leggings", label: "Leggings" },
  { href: "/loja/categoria/acessorios", label: "Acessórios" },
  { href: "/loja/categoria/sale", label: "Sale" },
  { href: "/loja/categoria/todos?colecao=lancamentos", label: "Lançamentos" },
  { href: "/loja/categoria/todos?colecao=mais-vendidos", label: "Mais vendidos" },
  { href: "/loja/sobre", label: "Sobre" },
];

const FOCUS_RE = /^\d{1,3}% \d{1,3}%$/;
/** Link interno ("/loja/...") ou externo https. */
export const isSafeHref = (v: string) => /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v);

const str = (v: unknown, fallback: string, max: number) =>
  typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : fallback;
const img = (v: unknown, fallback: string, ok: (u: string) => boolean) =>
  typeof v === "string" && v && ok(v) ? v : fallback;
const focus = (v: unknown, fallback: string) => (typeof v === "string" && FOCUS_RE.test(v) ? v : fallback);
const href = (v: unknown, fallback: string) => (typeof v === "string" && isSafeHref(v.trim()) ? v.trim() : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * Junta o que veio do banco com o padrão, descartando o que for inválido.
 * `okImage` diz quais URLs de imagem são aceitas (fotos do site ou do bucket).
 */
export function normalizeContent(raw: unknown, okImage: (u: string) => boolean): StoreContent {
  const r = obj(raw);
  const d = DEFAULT_CONTENT;
  const base = d.slides[0];

  const slidesRaw = Array.isArray(r.slides) ? r.slides.slice(0, MAX_SLIDES) : null;
  const slides = (slidesRaw ?? d.slides)
    .map((s) => {
      const o = obj(s);
      return {
        image: img(o.image, "", okImage),
        focus: focus(o.focus, "50% 50%"),
        eyebrow: str(o.eyebrow, "", 80),
        title: str(o.title, "", 80),
        subtitle: str(o.subtitle, "", 200),
        ctaLabel: str(o.ctaLabel, "", 40),
        ctaHref: href(o.ctaHref, base.ctaHref),
      };
    })
    .filter((s) => s.image);

  const tilesRaw = Array.isArray(r.tiles) ? r.tiles : [];
  const tiles = d.tiles.map((t, i) => {
    const o = obj(tilesRaw[i]);
    return {
      image: img(o.image, t.image, okImage),
      focus: focus(o.focus, t.focus),
      label: str(o.label, t.label, 40) || t.label,
      href: href(o.href, t.href),
    };
  });

  const st = obj(r.story);
  const sa = obj(r.sale);
  const ab = obj(r.about);
  return {
    slides: slides.length ? slides : d.slides,
    tiles,
    story: {
      image: img(st.image, d.story.image, okImage),
      focus: focus(st.focus, d.story.focus),
      eyebrow: str(st.eyebrow, d.story.eyebrow, 60),
      title: str(st.title, d.story.title, 80),
      text: str(st.text, d.story.text, 400),
    },
    sale: { image: img(sa.image, d.sale.image, okImage), focus: focus(sa.focus, d.sale.focus) },
    about: { image: img(ab.image, d.about.image, okImage), focus: focus(ab.focus, d.about.focus) },
  };
}

/** Todas as imagens usadas no conteúdo (para apagar do bucket as que saíram). */
export const contentImages = (c: StoreContent) => [
  ...c.slides.map((s) => s.image),
  ...c.tiles.map((t) => t.image),
  c.story.image,
  c.sale.image,
  c.about.image,
];

/** Título com quebra de linha → linhas. */
export const titleLines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
