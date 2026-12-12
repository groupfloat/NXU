"use client";

import Image from "next/image";
import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";

/**
 * Foto editorial da loja: mesmo comportamento das imagens da landing
 * (zoom muito discreto acompanhando o scroll + leve zoom no hover).
 */
export function StoreFrame({
  src,
  alt = "",
  sizes,
  className = "",
  priority,
  zoom = 1.06,
  cursor = null,
  focus = "50% 50%",
  children,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  zoom?: number;
  cursor?: string | null;
  /** Ponto de foco da foto (object-position). */
  focus?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, zoom]);

  return (
    <div ref={ref} className={`frame ${className}`} data-cursor={cursor ?? undefined}>
      <m.div className="frame__media" style={reduce ? undefined : { scale }}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} style={{ objectFit: "cover", objectPosition: focus }} />
      </m.div>
      {children}
    </div>
  );
}
