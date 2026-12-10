"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setProductStatus } from "@/app/admin/produtos/actions";
import { PLACEHOLDER_IMAGE } from "@/lib/loja/catalog";
import type { ProductStatus } from "@/lib/loja/data";
import { catLabel, money, STATUS_HINT, STATUS_LABEL } from "./format";
import { useToast } from "./Toast";

export type BoardItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string | null;
  photos: number;
  status: ProductStatus;
};

const COLUMNS: ProductStatus[] = ["active", "draft", "archived"];

/** Quadro por status: arraste um card para publicar, despublicar ou arquivar. */
export function Board({ items }: { items: BoardItem[] }) {
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const [over, setOver] = useState<ProductStatus | null>(null);
  const [optimistic, move] = useOptimistic(items, (list, m: { id: string; status: ProductStatus }) =>
    list.map((i) => (i.id === m.id ? { ...i, status: m.status } : i)),
  );

  const drop = (id: string, status: ProductStatus) => {
    const item = optimistic.find((i) => i.id === id);
    if (!item || item.status === status) return;
    start(async () => {
      move({ id, status });
      const r = await setProductStatus(id, status);
      if (r.ok) {
        toast(`“${item.name}” agora está em ${STATUS_LABEL[status].toLowerCase()}.`);
        router.refresh();
      } else toast(r.error, "error");
    });
  };

  return (
    <div className="pa-board">
      {COLUMNS.map((col) => {
        const list = optimistic.filter((i) => i.status === col);
        return (
          <section
            key={col}
            className="pa-board__col"
            data-over={over === col || undefined}
            aria-label={STATUS_LABEL[col]}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col);
            }}
            onDragLeave={() => setOver((o) => (o === col ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              drop(e.dataTransfer.getData("text/plain"), col);
            }}
          >
            <header className="pa-board__head">
              <span className="pa-status" data-s={col}>
                {STATUS_LABEL[col]}
              </span>
              <span className="pa-muted">
                {list.length} · {STATUS_HINT[col]}
              </span>
            </header>
            <div className="pa-board__list">
              {list.map((i) => (
                <article
                  key={i.id}
                  className="pa-board__card"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", i.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                >
                  <span className="pa-thumb pa-thumb--lg">
                    <Image src={i.image ?? PLACEHOLDER_IMAGE} alt="" fill sizes="64px" />
                  </span>
                  <div className="pa-board__info">
                    <Link href={`/admin/produtos/${i.id}`} className="pa-board__name">
                      {i.name}
                    </Link>
                    <span className="pa-muted">
                      {catLabel(i.category)} · {money(i.price)}
                    </span>
                    <span className="pa-photos" data-warn={i.photos < 2 || undefined}>
                      {i.photos} {i.photos === 1 ? "foto" : "fotos"}
                    </span>
                  </div>
                  <label className="pa-board__move">
                    <span className="sr-only">Mover {i.name} para</span>
                    <select value={i.status} onChange={(e) => drop(i.id, e.target.value as ProductStatus)}>
                      {COLUMNS.map((c) => (
                        <option key={c} value={c}>
                          {STATUS_LABEL[c]}
                        </option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
              {!list.length ? <p className="pa-board__empty">Arraste produtos para cá</p> : null}
            </div>
          </section>
        );
      })}
    </div>
  );
}
