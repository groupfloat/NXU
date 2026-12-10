"use client";

import { useState } from "react";
import { money } from "./format";

const niceMax = (v: number, step: number) => Math.max(step, Math.ceil(v / step) * step);

/** Barras finas empilhadas: preço atual + desconto (preço "de" − atual), uma por produto. */
export function PriceBars({ items }: { items: { name: string; price: number; compareAt: number | null; href: string }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...items.map((i) => i.compareAt ?? i.price)), 100);
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => Math.round(max * t));

  return (
    <div className="pa-bars" onMouseLeave={() => setHover(null)}>
      <div className="pa-bars__axis" aria-hidden="true">
        {ticks
          .slice()
          .reverse()
          .map((t) => (
            <span key={t}>{t}</span>
          ))}
      </div>
      <div className="pa-bars__plot">
        {items.map((it, i) => {
          const off = it.compareAt && it.compareAt > it.price ? it.compareAt - it.price : 0;
          return (
            <a
              key={it.href}
              href={it.href}
              className="pa-bars__col"
              data-active={hover === i || undefined}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              aria-label={`${it.name}: ${money(it.price)}${off ? `, desconto de ${money(off)}` : ""}`}
            >
              <span className="pa-bars__stack" style={{ height: `${((it.price + off) / max) * 100}%` }}>
                {off ? <span className="pa-bars__seg pa-bars__seg--off" style={{ flexGrow: off }} /> : null}
                <span className="pa-bars__seg pa-bars__seg--gap" />
                <span className="pa-bars__seg pa-bars__seg--price" style={{ flexGrow: it.price }} />
              </span>
              <span className="pa-bars__label">{it.name.replace(/^(Camisa|Legging|Bola|Garrafa|Bolsa)\s+/i, "")}</span>
              {hover === i ? (
                <span className="pa-tip" role="tooltip">
                  {it.name}
                  <br />
                  <b>{money(it.price)}</b>
                  {off ? <> · −{money(off)}</> : null}
                </span>
              ) : null}
            </a>
          );
        })}
      </div>
    </div>
  );
}

/** Linha com pontos sobre trama de linhas finas: produtos no catálogo mês a mês. */
export function GrowthLine({ points }: { points: { label: string; total: number; added: number }[] }) {
  const [hover, setHover] = useState(points.length - 1);
  const W = 560;
  const H = 220;
  const pad = { l: 8, r: 8, t: 16, b: 8 };
  const max = niceMax(Math.max(1, ...points.map((p) => p.total)) * 1.15, 5);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, points.length - 1);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.total).toFixed(1)}`).join(" ");
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => Math.round(max * t));
  const h = points[hover];

  return (
    <div className="pa-line">
      <div className="pa-bars__axis" aria-hidden="true">
        {ticks
          .slice()
          .reverse()
          .map((t) => (
            <span key={t}>{t}</span>
          ))}
      </div>
      <div className="pa-line__plot">
        <div className="pa-line__area">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Produtos no catálogo por mês">
          {Array.from({ length: 56 }, (_, i) => {
            const xx = pad.l + (i * (W - pad.l - pad.r)) / 55;
            return <line key={i} x1={xx} x2={xx} y1={pad.t} y2={H - pad.b} className="pa-line__hair" />;
          })}
          {h ? (() => {
            const step = (W - pad.l - pad.r) / Math.max(1, points.length - 1);
            const x0 = Math.max(pad.l, x(hover) - step / 2.6);
            const x1 = Math.min(W - pad.r, x(hover) + step / 2.6);
            return <rect x={x0} width={x1 - x0} y={y(h.total)} height={H - pad.b - y(h.total)} className="pa-line__band" />;
          })() : null}
          <path d={d} className="pa-line__path" vectorEffect="non-scaling-stroke" />
        </svg>
        {points.map((p, i) => (
          <button
            key={p.label}
            type="button"
            className="pa-line__dot"
            style={{ left: `${(x(i) / W) * 100}%`, top: `${(y(p.total) / H) * 100}%` }}
            data-active={hover === i || undefined}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            aria-label={`${p.label}: ${p.total} produtos, ${p.added} novos`}
          />
        ))}
        {h ? (
          <span
            className="pa-tip pa-tip--dark"
            data-side={x(hover) > W / 2 ? "left" : "right"}
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(h.total) / H) * 100}%` }}
            role="tooltip"
          >
            Total: <b>{h.total}</b>
            <br />
            Novos: <b>{h.added}</b>
          </span>
        ) : null}
        </div>
        <div className="pa-line__labels" aria-hidden="true">
          {points.map((p) => (
            <span key={p.label}>{p.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
