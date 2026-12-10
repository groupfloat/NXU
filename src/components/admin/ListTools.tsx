"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IChevron, ISearch, ISort } from "./icons";

type Option = { value: string; label: string };

/** Busca + Status + Ordenar, no formato da barra de ferramentas da referência. Atualiza a URL. */
export function ListTools({ statuses, sorts }: { statuses: Option[]; sorts: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  const push = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    const s = next.toString();
    router.replace(`${pathname}${s ? `?${s}` : ""}`, { scroll: false });
  };

  const onSearch = (v: string) => {
    setQ(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => push({ q: v.trim() }), 250);
  };

  const status = params.get("status") ?? "";
  const sort = params.get("ordem") ?? "";

  return (
    <>
      <label className="pa-field pa-field--search">
        <ISearch />
        <input type="search" value={q} placeholder="Buscar" aria-label="Buscar produtos" onChange={(e) => onSearch(e.target.value)} />
      </label>
      <label className="pa-field pa-field--select">
        <span>Status:</span>
        <select value={status} onChange={(e) => push({ status: e.target.value })} aria-label="Filtrar por status">
          {statuses.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <IChevron />
      </label>
      <label className="pa-field pa-field--select">
        <ISort />
        <select value={sort} onChange={(e) => push({ ordem: e.target.value })} aria-label="Ordenar">
          {sorts.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
