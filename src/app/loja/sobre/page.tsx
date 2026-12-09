import type { Metadata } from "next";
import Image from "next/image";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Sobre", alternates: { canonical: "/loja/sobre" } };

const STOCKISTS = [
  ["NXU Store", "São Paulo"],
  ["Concept Lab", "Rio de Janeiro"],
  ["Estúdio 21", "Belo Horizonte"],
  ["Casa Sul", "Porto Alegre"],
];

export default function SobrePage() {
  const handle = site.instagramUrl.replace(/\/$/, "").split("/").pop();
  const insta = handle && !handle.includes(".") ? `@${handle}` : "Instagram";
  return (
    <div className="lj-about">
      <div className="lj-about__media">
        <Image src="/loja/sobre.webp" alt="Casal com uniformes verdes caminhando numa estrada de terra" fill priority sizes="(max-width: 809px) 100vw, 40vw" className="lj-cover" />
      </div>
      <div className="lj-about__text">
        <h1 className="lj-h2">NXU é onde a cultura de rua encontra o esporte.</h1>

        <p className="lj-eyebrow">Nossa história</p>
        <p className="lj-about__body">
          Nascida no concreto, nossa coleção de estreia é crua: doze peças que apagam a linha entre o dia de jogo e o dia a dia.
          Cada design homenageia os treinos depois do expediente, sob a luz dos postes, e a energia elétrica das arquibancadas.
        </p>

        <p className="lj-eyebrow">Onde encontrar</p>
        <ul className="lj-about__table">
          {STOCKISTS.map(([n, c]) => (
            <li key={n}>
              <span>{n}</span>
              <span>{c}</span>
            </li>
          ))}
        </ul>

        <p className="lj-eyebrow" id="contato">
          Contato
        </p>
        <ul className="lj-about__contact">
          {site.whatsappNumber ? (
            <li>
              WhatsApp{" "}
              <a href={`https://wa.me/${site.whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                fale com a gente
              </a>
            </li>
          ) : null}
          <li>
            Siga{" "}
            <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">
              {insta}
            </a>
          </li>
          <li>Ligue para quem você ama</li>
        </ul>
      </div>
    </div>
  );
}
