import type { Metadata } from "next";
import { site } from "@/config/site";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/Reveal";
import { StoreFrame } from "@/components/loja/StoreFrame";
import { getStoreContent } from "@/lib/loja/data";

export const metadata: Metadata = { title: "Sobre", alternates: { canonical: "/loja/sobre" } };

const STOCKISTS = [
  ["NXU Store", "São Paulo"],
  ["Concept Lab", "Rio de Janeiro"],
  ["Estúdio 21", "Belo Horizonte"],
  ["Casa Sul", "Porto Alegre"],
];

export default async function SobrePage() {
  const { about } = await getStoreContent();
  const handle = site.instagramUrl.replace(/\/$/, "").split("/").pop();
  const insta = handle && !handle.includes(".") ? `@${handle}` : "Instagram";
  return (
    <div className="lj-about">
      <Reveal className="lj-about__media" y={40} blur={false} amount={0.1} duration={1.3}>
        <StoreFrame
          src={about.image}
          focus={about.focus}
          alt="Foto da coleção NXU"
          priority
          sizes="(max-width: 809px) 100vw, 45vw"
          className="lj-about__frame"
        />
      </Reveal>
      <div className="lj-about__text">
        <Reveal as="p" className="eyebrow muted" y={10}>
          Sobre a NXU
        </Reveal>
        <Reveal as="h1" className="lj-title" delay={0.08}>
          <span className="line">Onde a rua</span>
          <span className="line">encontra o jogo.</span>
        </Reveal>

        <Reveal className="lj-about__block" delay={0.16}>
          <p className="eyebrow">Nossa história</p>
          <p className="lj-lead">
            Nascida no concreto, nossa coleção de estreia é crua: doze peças que apagam a linha entre o dia de jogo e o dia a
            dia.
          </p>
          <p className="muted">
            Cada design homenageia os treinos depois do expediente, sob a luz dos postes, e a energia elétrica das
            arquibancadas.
          </p>
        </Reveal>

        <Reveal className="lj-about__block">
          <p className="eyebrow">Onde encontrar</p>
          <ul className="lj-about__table">
            {STOCKISTS.map(([n, c]) => (
              <li key={n}>
                <span>{n}</span>
                <span className="muted">{c}</span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="lj-about__block">
          <p className="eyebrow" id="contato">
            Contato
          </p>
          <ul className="lj-about__contact">
            {site.whatsappNumber ? (
              <li>
                <span className="muted">WhatsApp</span>
                <a href={`https://wa.me/${site.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="link">
                  Fale com a gente
                </a>
              </li>
            ) : null}
            <li>
              <span className="muted">Siga</span>
              <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="link">
                {insta}
              </a>
            </li>
          </ul>
        </Reveal>

        <Reveal className="lj-about__sign" amount={0.8}>
          <span className="signature">
            <Logo className="signature__mark" />
            <span className="signature__sub">Next You.</span>
          </span>
        </Reveal>
      </div>
    </div>
  );
}
