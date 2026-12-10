"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteProduct, setProductStatus } from "@/app/admin/produtos/actions";
import type { ProductStatus } from "@/lib/loja/data";
import { IDots } from "./icons";
import { useToast } from "./Toast";

/** Menu ⋮ de cada produto: editar, ver na loja, publicar/despublicar, arquivar e excluir. */
export function RowMenu({ id, slug, name, status }: { id: string; slug: string; name: string; status: ProductStatus }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done: string) =>
    start(async () => {
      const r = await fn();
      setOpen(false);
      if (r.ok) {
        toast(done);
        router.refresh();
      } else toast(r.error ?? "Algo deu errado.", "error");
    });

  const go = (s: ProductStatus, msg: string) => run(() => setProductStatus(id, s), msg);

  return (
    <div className="pa-menu" ref={ref} data-busy={pending || undefined}>
      <button
        type="button"
        className="pa-icon-btn pa-icon-btn--sm"
        aria-label={`Ações de ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <IDots />
      </button>
      {open ? (
        <div className="pa-menu__list" role="menu">
          <Link role="menuitem" href={`/admin/produtos/${id}`}>
            Editar
          </Link>
          {status === "active" ? (
            <a role="menuitem" href={`/loja/produto/${slug}`} target="_blank" rel="noreferrer">
              Ver na loja ↗
            </a>
          ) : null}
          {status !== "active" ? (
            <button role="menuitem" type="button" onClick={() => go("active", "Produto publicado na loja.")}>
              Publicar
            </button>
          ) : (
            <button role="menuitem" type="button" onClick={() => go("draft", "Produto voltou para rascunho.")}>
              Despublicar
            </button>
          )}
          {status !== "archived" ? (
            <button role="menuitem" type="button" onClick={() => go("archived", "Produto arquivado.")}>
              Arquivar
            </button>
          ) : null}
          <hr />
          <button
            role="menuitem"
            type="button"
            className="is-danger"
            onClick={() => {
              if (confirm(`Excluir “${name}” e as fotos dele? Essa ação não pode ser desfeita.`))
                run(() => deleteProduct(id), "Produto excluído.");
            }}
          >
            Excluir
          </button>
        </div>
      ) : null}
    </div>
  );
}
