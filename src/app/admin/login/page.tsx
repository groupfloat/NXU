"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseUrl } from "@/lib/supabase/env";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { Logo } from "@/components/Logo";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createBrowserSupabase().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      const code = (error as { code?: string }).code;
      setError(
        code === "email_not_confirmed"
          ? "E-mail ainda não confirmado. No Supabase, confirme o usuário em Authentication → Users."
          : code === "invalid_credentials"
            ? "E-mail ou senha inválidos."
            : error.status === 0 || /fetch/i.test(error.message)
              ? `Não foi possível falar com o Supabase em ${supabaseUrl() || "(URL vazia)"}. Confira NEXT_PUBLIC_SUPABASE_URL na Vercel.`
              : `Não foi possível entrar (${code ?? error.status ?? "erro"}).`,
      );
      return;
    }
    router.replace("/admin/produtos");
    router.refresh();
  }

  return (
    <main className="admin-login">
      <form onSubmit={onSubmit} className="admin-login__card">
        <div className="admin-brand">
          <Logo className="admin-logo" /> <span>Admin</span>
        </div>
        <label>
          E-mail
          <input type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Senha
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error ? <p className="admin-error">{error}</p> : null}
        <button className="admin-btn admin-btn--primary" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
