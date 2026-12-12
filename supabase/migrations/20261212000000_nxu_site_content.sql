-- NXU — NEXT YOU · Banners da loja (slides do topo, categorias, "Nossa história", Sale, Sobre)
-- Conteúdo editável em /admin/produtos/banners, guardado como JSON por chave ('loja').
-- Modelo de segurança (mesmo padrão dos produtos):
--   • Qualquer visitante lê (a loja precisa mostrar os banners).
--   • Só admins (nxu_private.admins, via public.nxu_is_admin()) criam, alteram e apagam.
--   • As imagens ficam no bucket público 'nxu-produtos', na pasta banners/ (policies da migração de produtos).
-- Depende de 20261002000000_nxu_waitlist.sql (public.nxu_is_admin()) e de 20261210000000_nxu_products.sql
-- (nxu_private.touch_updated_at() e o bucket).

create table if not exists public.nxu_site_content (
  key        text primary key check (key ~ '^[a-z0-9-]{1,40}$'),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

drop trigger if exists nxu_site_content_touch on public.nxu_site_content;
create trigger nxu_site_content_touch
  before update on public.nxu_site_content
  for each row execute function nxu_private.touch_updated_at();

alter table public.nxu_site_content enable row level security;

revoke all on public.nxu_site_content from anon, authenticated;
grant select on public.nxu_site_content to anon, authenticated;
grant insert, update, delete on public.nxu_site_content to authenticated;

drop policy if exists "public reads site content" on public.nxu_site_content;
create policy "public reads site content"
  on public.nxu_site_content
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admins insert site content" on public.nxu_site_content;
create policy "admins insert site content"
  on public.nxu_site_content
  for insert
  to authenticated
  with check ((select public.nxu_is_admin()));

drop policy if exists "admins update site content" on public.nxu_site_content;
create policy "admins update site content"
  on public.nxu_site_content
  for update
  to authenticated
  using ((select public.nxu_is_admin()))
  with check ((select public.nxu_is_admin()));

drop policy if exists "admins delete site content" on public.nxu_site_content;
create policy "admins delete site content"
  on public.nxu_site_content
  for delete
  to authenticated
  using ((select public.nxu_is_admin()));

-- Faz a API (PostgREST) enxergar a tabela nova na hora.
notify pgrst, 'reload schema';
