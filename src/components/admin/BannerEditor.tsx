"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveStoreContent } from "@/app/admin/produtos/banners/actions";
import {
  BANNER_FOLDER,
  DEFAULT_CONTENT,
  LINK_OPTIONS,
  MAX_SLIDES,
  type HeroSlide,
  type StoreContent,
} from "@/lib/loja/content";
import { PHOTO_TYPES } from "@/lib/loja/photos";
import { IExternal, IPlus, ITrash, IUpload } from "./icons";
import { useToast } from "./Toast";
import { uploadPhoto } from "./upload";

/** Banners grandes podem ser maiores que as fotos de produto. */
const BANNER_MAX_SIDE = 2560;

/**
 * Uma imagem editável: trocar (envio para o bucket), restaurar a original e escolher o ponto de foco
 * clicando na foto (é o ponto que nunca é cortado em telas de outro formato).
 */
function ImageField({
  label,
  image,
  focus,
  aspect,
  fallback,
  disabled,
  onChange,
}: {
  label: string;
  image: string;
  focus: string;
  /** Proporção do lugar onde a imagem aparece na loja (CSS aspect-ratio). */
  aspect: string;
  /** Imagem original, para "Restaurar". */
  fallback?: string;
  disabled?: boolean;
  onChange: (next: { image?: string; focus?: string }) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  const send = async (file: File | undefined) => {
    if (!file || disabled) return;
    setBusy(true);
    setError(null);
    try {
      const url = await uploadPhoto(file, BANNER_FOLDER, BANNER_MAX_SIDE);
      onChange({ image: url, focus: "50% 50%" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar.");
    } finally {
      setBusy(false);
    }
  };

  const [fx, fy] = focus.split(" ");

  return (
    <div className="pa-imgfield">
      <div className="pa-imgfield__head">
        <span>{label}</span>
        <div>
          {fallback && image !== fallback ? (
            <button type="button" className="pa-link" onClick={() => onChange({ image: fallback, focus: "50% 50%" })} disabled={disabled}>
              Restaurar original
            </button>
          ) : null}
          <button type="button" className="pa-link" onClick={() => input.current?.click()} disabled={disabled || busy}>
            {image ? "Trocar imagem" : "Escolher imagem"}
          </button>
        </div>
      </div>
      <div
        className="pa-imgfield__frame"
        style={{ aspectRatio: aspect }}
        data-over={over || undefined}
        data-empty={!image || undefined}
        onDragOver={(e) => {
          if (disabled || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (disabled || !e.dataTransfer.files.length) return;
          e.preventDefault();
          setOver(false);
          send(e.dataTransfer.files[0]);
        }}
      >
        {image ? (
          <button
            type="button"
            className="pa-imgfield__pick"
            aria-label={`${label}: clique para escolher o ponto de foco`}
            title="Clique no ponto da foto que nunca pode ser cortado"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = Math.round(((e.clientX - r.left) / r.width) * 100);
              const y = Math.round(((e.clientY - r.top) / r.height) * 100);
              onChange({ focus: `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%` });
            }}
          >
            <Image src={image} alt="" fill sizes="(max-width: 959px) 100vw, 640px" style={{ objectFit: "cover", objectPosition: focus }} />
            <i className="pa-imgfield__focus" style={{ left: fx, top: fy }} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="pa-imgfield__empty" onClick={() => input.current?.click()} disabled={disabled}>
            <IUpload />
            <span>{disabled ? "Envio desativado no modo demonstração" : "Arraste uma imagem ou clique para escolher"}</span>
          </button>
        )}
        {busy ? <span className="pa-imgfield__busy">Enviando…</span> : null}
      </div>
      {error ? <p className="pa-field-error">{error}</p> : null}
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        hidden
        onChange={(e) => {
          send(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function LinkInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <>
      <input value={value} onChange={(e) => onChange(e.target.value)} list={`${id}-links`} placeholder="/loja/categoria/todos" />
      <datalist id={`${id}-links`}>
        {LINK_OPTIONS.map((o) => (
          <option key={o.href} value={o.href}>
            {o.label}
          </option>
        ))}
      </datalist>
    </>
  );
}

const EMPTY_SLIDE: HeroSlide = {
  image: "",
  focus: "50% 50%",
  eyebrow: "",
  title: "",
  subtitle: "",
  ctaLabel: "Comprar agora",
  ctaHref: "/loja/categoria/todos",
};

export function BannerEditor({ initial, demo }: { initial: StoreContent; demo: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [c, setC] = useState<StoreContent>(initial);
  const [saving, startSave] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(c) !== JSON.stringify(initial);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setSlide = (i: number, patch: Partial<HeroSlide>) =>
    setC((x) => ({ ...x, slides: x.slides.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const moveSlide = (i: number, to: number) =>
    setC((x) => {
      if (to < 0 || to >= x.slides.length) return x;
      const next = [...x.slides];
      const [it] = next.splice(i, 1);
      next.splice(to, 0, it);
      return { ...x, slides: next };
    });
  const setTile = (i: number, patch: Partial<StoreContent["tiles"][number]>) =>
    setC((x) => ({ ...x, tiles: x.tiles.map((t, k) => (k === i ? { ...t, ...patch } : t)) }));

  const save = () =>
    startSave(async () => {
      setError(null);
      const r = await saveStoreContent(c);
      if (!r.ok) {
        setError(r.error);
        toast(r.error, "error");
        return;
      }
      toast("Banners salvos. A loja já mostra as mudanças.");
      router.refresh();
    });

  return (
    <form
      className="pa-editor"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="pa-editor__main">
        <section className="pa-card pa-form-card" aria-labelledby="b-slides">
          <header className="pa-card__head">
            <h2 id="b-slides">
              Slides do topo <span>({c.slides.length}/{MAX_SLIDES})</span>
            </h2>
            <p className="pa-muted">Com mais de um slide, eles passam sozinhos a cada 6 segundos</p>
          </header>
          <ol className="pa-slides">
            {c.slides.map((s, i) => (
              <li key={i} className="pa-slide">
                <div className="pa-slide__bar">
                  <strong>Slide {i + 1}</strong>
                  <div>
                    <button type="button" className="pa-icon-btn pa-icon-btn--sm" onClick={() => moveSlide(i, i - 1)} disabled={i === 0} aria-label={`Subir slide ${i + 1}`}>
                      ↑
                    </button>
                    <button
                      type="button"
                      className="pa-icon-btn pa-icon-btn--sm"
                      onClick={() => moveSlide(i, i + 1)}
                      disabled={i === c.slides.length - 1}
                      aria-label={`Descer slide ${i + 1}`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="pa-icon-btn pa-icon-btn--sm is-danger"
                      onClick={() => setC((x) => ({ ...x, slides: x.slides.filter((_, k) => k !== i) }))}
                      disabled={c.slides.length === 1}
                      aria-label={`Remover slide ${i + 1}`}
                      title={c.slides.length === 1 ? "A loja precisa de ao menos um slide" : "Remover slide"}
                    >
                      <ITrash />
                    </button>
                  </div>
                </div>
                <div className="pa-slide__grid">
                  <ImageField
                    label="Imagem (ideal 2400×1350 ou maior)"
                    image={s.image}
                    focus={s.focus}
                    aspect="16 / 9"
                    fallback={i === 0 ? DEFAULT_CONTENT.slides[0].image : undefined}
                    disabled={demo}
                    onChange={(p) => setSlide(i, p)}
                  />
                  <div className="pa-slide__fields">
                    <label className="pa-input">
                      <span>Chamada (texto pequeno acima)</span>
                      <input value={s.eyebrow} maxLength={80} onChange={(e) => setSlide(i, { eyebrow: e.target.value })} placeholder="Nova coleção — Vintage Road" />
                    </label>
                    <label className="pa-input">
                      <span>Título (Enter quebra a linha)</span>
                      <textarea rows={2} value={s.title} maxLength={80} onChange={(e) => setSlide(i, { title: e.target.value })} placeholder={"Feita para\na estrada."} />
                    </label>
                    <label className="pa-input">
                      <span>Subtítulo</span>
                      <input value={s.subtitle} maxLength={200} onChange={(e) => setSlide(i, { subtitle: e.target.value })} />
                    </label>
                    <div className="pa-grid2">
                      <label className="pa-input">
                        <span>Texto do botão</span>
                        <input value={s.ctaLabel} maxLength={40} onChange={(e) => setSlide(i, { ctaLabel: e.target.value })} placeholder="Vazio = sem botão" />
                      </label>
                      <label className="pa-input">
                        <span>Link do botão</span>
                        <LinkInput id={`slide-${i}`} value={s.ctaHref} onChange={(v) => setSlide(i, { ctaHref: v })} />
                      </label>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {c.slides.length < MAX_SLIDES ? (
            <button type="button" className="pa-btn pa-btn--soft" onClick={() => setC((x) => ({ ...x, slides: [...x.slides, { ...EMPTY_SLIDE }] }))}>
              <IPlus /> Adicionar slide
            </button>
          ) : null}
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="b-tiles">
          <header className="pa-card__head">
            <h2 id="b-tiles">Banners de categoria</h2>
            <p className="pa-muted">Os 3 quadros entre “Mais vendidos” e “Lançamentos”</p>
          </header>
          <div className="pa-grid3">
            {c.tiles.map((t, i) => (
              <div key={i} className="pa-tile-edit">
                <ImageField
                  label={`Quadro ${i + 1}`}
                  image={t.image}
                  focus={t.focus}
                  aspect="4 / 5"
                  fallback={DEFAULT_CONTENT.tiles[i].image}
                  disabled={demo}
                  onChange={(p) => setTile(i, p)}
                />
                <label className="pa-input">
                  <span>Nome</span>
                  <input value={t.label} maxLength={40} onChange={(e) => setTile(i, { label: e.target.value })} />
                </label>
                <label className="pa-input">
                  <span>Link</span>
                  <LinkInput id={`tile-${i}`} value={t.href} onChange={(v) => setTile(i, { href: v })} />
                </label>
              </div>
            ))}
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="b-story">
          <header className="pa-card__head">
            <h2 id="b-story">Nossa história</h2>
            <p className="pa-muted">Faixa escura de tela inteira na home</p>
          </header>
          <div className="pa-slide__grid">
            <ImageField
              label="Imagem de fundo"
              image={c.story.image}
              focus={c.story.focus}
              aspect="16 / 9"
              fallback={DEFAULT_CONTENT.story.image}
              disabled={demo}
              onChange={(p) => setC((x) => ({ ...x, story: { ...x.story, ...p } }))}
            />
            <div className="pa-slide__fields">
              <label className="pa-input">
                <span>Chamada</span>
                <input value={c.story.eyebrow} maxLength={60} onChange={(e) => setC((x) => ({ ...x, story: { ...x.story, eyebrow: e.target.value } }))} />
              </label>
              <label className="pa-input">
                <span>Título (Enter quebra a linha)</span>
                <textarea rows={2} value={c.story.title} maxLength={80} onChange={(e) => setC((x) => ({ ...x, story: { ...x.story, title: e.target.value } }))} />
              </label>
              <label className="pa-input">
                <span>Texto</span>
                <textarea rows={3} value={c.story.text} maxLength={400} onChange={(e) => setC((x) => ({ ...x, story: { ...x.story, text: e.target.value } }))} />
              </label>
            </div>
          </div>
        </section>

        <section className="pa-card pa-form-card" aria-labelledby="b-more">
          <header className="pa-card__head">
            <h2 id="b-more">Outras imagens</h2>
          </header>
          <div className="pa-grid2">
            <ImageField
              label="Banner da Sale (home)"
              image={c.sale.image}
              focus={c.sale.focus}
              aspect="837 / 710"
              fallback={DEFAULT_CONTENT.sale.image}
              disabled={demo}
              onChange={(p) => setC((x) => ({ ...x, sale: { ...x.sale, ...p } }))}
            />
            <ImageField
              label="Foto da página Sobre"
              image={c.about.image}
              focus={c.about.focus}
              aspect="4 / 5"
              fallback={DEFAULT_CONTENT.about.image}
              disabled={demo}
              onChange={(p) => setC((x) => ({ ...x, about: { ...x.about, ...p } }))}
            />
          </div>
        </section>
      </div>

      <aside className="pa-editor__side">
        <section className="pa-card pa-form-card pa-pub--solo" aria-labelledby="b-pub">
          <header className="pa-card__head">
            <h2 id="b-pub">Publicação</h2>
          </header>
          <p className="pa-muted pa-seg__hint">Salvar publica na hora: a home da loja passa a mostrar estas imagens.</p>
          {error ? <p className="pa-alert pa-alert--sm">{error}</p> : null}
          <div className="pa-save">
            <button type="submit" className="pa-btn pa-btn--dark pa-btn--block" disabled={saving || demo || !dirty}>
              {saving ? "Salvando…" : "Salvar banners"}
            </button>
            {demo ? <p className="pa-muted pa-center">Salvar fica disponível com o Supabase configurado.</p> : null}
            {dirty && !demo ? <p className="pa-muted pa-center">Alterações não salvas</p> : null}
          </div>
        </section>
        <section className="pa-card pa-form-card">
          <p className="pa-muted">Dica: clique em qualquer foto para marcar o ponto que nunca pode ser cortado (rosto, produto). No celular a foto é cortada mais estreita.</p>
          <a href="/loja" target="_blank" rel="noreferrer" className="pa-link">
            Ver loja <IExternal />
          </a>
        </section>
      </aside>
    </form>
  );
}
