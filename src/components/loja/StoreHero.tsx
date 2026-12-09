"use client";

import Image from "next/image";
import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { LinkButton } from "./LinkButton";
import { EASE_APPLE } from "@/components/Reveal";

/** Abertura da loja: mesma entrada (blur → foco) e mesma saída no scroll do hero da landing. */
export function StoreHero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.14]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const y = useTransform(scrollYProgress, [0, 1], [0, -60]);

  const enter = (delay: number, dy = 20) => ({
    initial: { opacity: 0, y: dy, ...(reduce ? {} : { filter: "blur(12px)" }) },
    animate: { opacity: 1, y: 0, ...(reduce ? {} : { filter: "blur(0px)" }) },
    transition: { duration: 1.2, delay, ease: EASE_APPLE },
  });

  return (
    <section ref={ref} className="lj-hero" id="top" data-tone="dark" aria-labelledby="lj-hero-title">
      <m.div className="lj-hero__media" style={reduce ? undefined : { scale: imgScale }}>
        <Image src="/loja/hero-canyon.jpg" alt="" fill priority quality={92} sizes="100vw" style={{ objectFit: "cover", objectPosition: "72% 30%" }} />
      </m.div>
      <div className="lj-hero__shade" />
      <m.div className="lj-hero__content" style={reduce ? undefined : { opacity, y }}>
        <m.p className="eyebrow lj-hero__eyebrow" data-reveal {...enter(0.2, 10)}>
          Nova coleção — Vintage Road
        </m.p>
        <h1 id="lj-hero-title" className="lj-display">
          <m.span className="line" data-reveal {...enter(0.4, 28)}>
            Feita para
          </m.span>
          <m.span className="line" data-reveal {...enter(0.55, 28)}>
            a estrada.
          </m.span>
        </h1>
        <m.p className="lj-lead lj-hero__lead" data-reveal {...enter(1, 14)}>
          Camisas e acessórios de edição limitada. Já disponíveis.
        </m.p>
        <m.div className="lj-hero__cta" data-reveal {...enter(1.3, 12)}>
          <LinkButton href="/loja/categoria/todos" variant="light">
            Comprar agora
          </LinkButton>
        </m.div>
      </m.div>
      <m.span className="lj-hero__scroll eyebrow" aria-hidden="true" data-reveal {...enter(1.8, 0)}>
        Role
      </m.span>
    </section>
  );
}
