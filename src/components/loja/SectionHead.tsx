import Link from "next/link";
import { Reveal } from "@/components/Reveal";

/** Cabeçalho de seção no padrão da landing: eyebrow + título em caixa alta + link discreto. */
export function SectionHead({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="lj-section-head">
      <div>
        {eyebrow ? (
          <Reveal as="p" className="eyebrow lj-section-head__eyebrow" y={10}>
            {eyebrow}
          </Reveal>
        ) : null}
        <Reveal as="h2" className="lj-title" delay={0.08}>
          {title}
        </Reveal>
      </div>
      {href && linkLabel ? (
        <Reveal delay={0.2} y={10}>
          <Link href={href} className="lj-more">
            <span className="link">{linkLabel}</span>
            <span className="btn__arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </Reveal>
      ) : null}
    </div>
  );
}
