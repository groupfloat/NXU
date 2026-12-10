// Normaliza as variáveis do Supabase para tolerar erros comuns de cópia na Vercel:
// espaços/quebras de linha, aspas, barra final, "/rest/v1", URL sem https e o link do dashboard.
// As referências diretas a process.env.NEXT_PUBLIC_* precisam ficar aqui para o Next embutir no bundle.

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']+|["']+$/g, "").trim();

export function normalizeSupabaseUrl(raw: string | undefined): string {
  const v = clean(raw);
  if (!v) return "";
  const dash = v.match(/supabase\.com\/dashboard\/project\/([a-z0-9]{20})/i);
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`;
  if (/^[a-z0-9]{20}$/i.test(v)) return `https://${v.toLowerCase()}.supabase.co`;
  try {
    return new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`).origin;
  } catch {
    return v;
  }
}

export const supabaseUrl = () => normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseAnonKey = () => clean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const supabaseConfigured = () => Boolean(supabaseUrl() && supabaseAnonKey());
