"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { LinkButton } from "./LinkButton";
import { EASE_APPLE } from "@/components/Reveal";
import { titleLines, type HeroSlide } from "@/lib/loja/content";

const INTERVAL = 6000;

/**
 * Abertura da loja: mesma entrada (blur → foco) e mesma saída no scroll do hero da landing.
 * Com mais de um slide (definidos no admin, em Banners), as fotos trocam sozinhas com fade.
 */
export function StoreHero({ slides }: { slides: HeroSlide[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.14]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, -60]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  /** Na 1ª exibição o texto entra devagar (abertura); nas trocas, mais rápido. */
  const [first, setFirst] = useState(true);
  const many = slides.length > 1;

  useEffect(() => {
    if (!many || paused || reduce) return;
    const t = window.setTimeout(() => {
      setFirst(false);
      setIndex((i) => (i + 1) % slides.length);
    }, INTERVAL);
    return () => window.clearTimeout(t);
  }, [index, many, paused, reduce, slides.length]);

  // Pausa quando a aba não está visível.
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const go = (i: number) => {
    setFirst(false);
    setIndex(i);
  };

  const s = slides[index] ?? slides[0];
  const lines = titleLines(s.title);
  const k = first ? 1 : 0.45;
  const enter = (delay: number, dy = 20) => ({
    initial: { opacity: 0, y: dy, ...(reduce ? {} : { filter: "blur(12px)" }) },
    animate: { opacity: 1, y: 0, ...(reduce ? {} : { filter: "blur(0px)" }) },
    transition: { duration: first ? 1.2 : 0.9, delay: delay * k, ease: EASE_APPLE },
  });

  return (
    <section
      ref={ref}
      className="lj-hero"
      id="top"
      data-tone="dark"
      aria-labelledby="lj-hero-title"
      aria-roledescription={many ? "carrossel" : undefined}
    >
      <m.div className="lj-hero__media" style={reduce ? undefined : { scale: imgScale }}>
        {slides.map((sl, i) => (
          <div key={`${i}-${sl.image}`} className="lj-hero__slide" data-active={i === index || undefined} aria-hidden={i !== index}>
            <Image
              src={sl.image}
              alt=""
              fill
              priority={i === 0}
              quality={92}
              sizes="100vw"
              style={{ objectFit: "cover", objectPosition: sl.focus }}
            />
          </div>
        ))}
      </m.div>
      <div className="lj-hero__shade" />
      <m.div className="lj-hero__content" style={reduce ? undefined : { opacity, y }} key={index}>
        {s.eyebrow ? (
          <m.p className="eyebrow lj-hero__eyebrow" data-reveal {...enter(0.2, 10)}>
            {s.eyebrow}
          </m.p>
        ) : null}
        {lines.length ? (
          <h1 id="lj-hero-title" className="lj-display">
            {lines.slice(0, 3).map((l, i) => (
              <m.span key={i} className="line" data-reveal {...enter(0.4 + i * 0.15, 28)}>
                {l}
              </m.span>
            ))}
          </h1>
        ) : (
          <h1 id="lj-hero-title" className="sr-only">
            NXU Loja
          </h1>
        )}
        {s.subtitle ? (
          <m.p className="lj-lead lj-hero__lead" data-reveal {...enter(1, 14)}>
            {s.subtitle}
          </m.p>
        ) : null}
        {s.ctaLabel ? (
          <m.div className="lj-hero__cta" data-reveal {...enter(1.3, 12)}>
            <LinkButton href={s.ctaHref} variant="light">
              {s.ctaLabel}
            </LinkButton>
          </m.div>
        ) : null}
      </m.div>
      {many ? (
        <div className="lj-hero__dots" role="group" aria-label="Slides">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1} de ${slides.length}`}
              aria-current={i === index || undefined}
              data-paused={paused || reduce || undefined}
              onClick={() => go(i)}
            >
              <span key={`${index}-${paused}`} style={{ animationDuration: `${INTERVAL}ms` }} />
            </button>
          ))}
        </div>
      ) : null}
      <m.span className="lj-hero__scroll eyebrow" aria-hidden="true" data-reveal {...enter(1.8, 0)}>
        Role
      </m.span>
    </section>
  );
}
