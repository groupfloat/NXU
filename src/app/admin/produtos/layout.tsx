import { redirect } from "next/navigation";
import { AdminShell, type ShellCategory } from "@/components/admin/AdminShell";
import { getAdminContext, listAdminProducts } from "@/lib/admin-products";
import { CATEGORIES } from "@/lib/loja/catalog";
import { CATEGORY_COLORS } from "@/components/admin/format";
import { signOut } from "../actions";
import "./produtos.css";

export const dynamic = "force-dynamic";

export default async function ProdutosLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminContext();

  if (ctx.mode === "unconfigured") {
    return <main className="admin-main">Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.</main>;
  }
  if (ctx.mode === "anonymous") redirect("/admin/login");
  if (ctx.mode === "denied") {
    return (
      <main className="admin-main admin-denied">
        <p>
          A conta <strong>{ctx.email}</strong> não tem acesso a este painel.
        </p>
        <form action={signOut}>
          <button className="admin-btn">Sair</button>
        </form>
      </main>
    );
  }

  const { rows } = await listAdminProducts();
  const categories: ShellCategory[] = CATEGORIES.filter((c) => c.slug !== "todos" && c.slug !== "sale").map((c) => ({
    slug: c.slug,
    label: c.label,
    count: rows.filter((r) => r.category === c.slug).length,
    color: CATEGORY_COLORS[c.slug] ?? "#999",
  }));

  return (
    <AdminShell email={ctx.email} demo={ctx.mode === "demo"} total={rows.length} categories={categories}>
      {children}
    </AdminShell>
  );
}
