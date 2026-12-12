-- ═════════════════════════════════════════════════════════════
-- NXU — NEXT YOU · Setup completo do banco (projeto Supabase novo)
--
-- Junta, na ordem, as migrações de supabase/migrations:
--   1. 20261002000000_nxu_waitlist.sql  → waitlist, admins, rate limit, RPCs
--   2. 20261210000000_nxu_products.sql  → produtos da loja, bucket de fotos, seed
--   3. 20261211000000_nxu_product_variants.sql → várias cores por produto, com fotos por cor
--   4. 20261212000000_nxu_site_content.sql      → banners e slides da loja editáveis no admin
-- e termina com a configuração (segredo da API e usuário admin), que você edita antes de rodar.
--
-- Como usar: Supabase → SQL Editor → New query → cole tudo → ajuste o passo 3 → Run.
-- Pode rodar de novo sem quebrar (idempotente): não duplica tabelas, policies nem produtos.
-- Gerado a partir das migrações; se mudar uma migração, gere este arquivo de novo.
-- ═════════════════════════════════════════════════════════════

begin;

-- ═════════════════════════════════════════════════════════════
-- 1. WAITLIST
-- ═════════════════════════════════════════════════════════════
-- NXU — NEXT YOU · Waitlist
-- Modelo de segurança:
--   • public.nxu_waitlist tem RLS ligado e NENHUMA policy para anon → o público não lê nem escreve direto.
--   • Inserção só via public.nxu_join_waitlist(), que exige um segredo conhecido apenas pelo
--     servidor Next.js (WAITLIST_API_SECRET). Assim o RPC não pode ser chamado do navegador.
--   • Leitura só para usuários autenticados cadastrados em nxu_private.admins.
--   • Nenhuma service role key é necessária.

create extension if not exists pgcrypto with schema extensions;

-- ─────────────────────────────────────────────────────────────
-- Schema privado (não exposto pela API do Supabase)
-- ─────────────────────────────────────────────────────────────
create schema if not exists nxu_private;
revoke all on schema nxu_private from public, anon, authenticated;

create table if not exists nxu_private.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists nxu_private.settings (
  key   text primary key,
  value text not null
);

create table if not exists nxu_private.attempts (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists attempts_ip_created_idx on nxu_private.attempts (ip_hash, created_at desc);
create index if not exists attempts_created_idx on nxu_private.attempts (created_at desc);

-- ─────────────────────────────────────────────────────────────
-- Tabela principal
-- ─────────────────────────────────────────────────────────────
create table if not exists public.nxu_waitlist (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(name) between 2 and 80),
  phone           text not null unique check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  country_code    text not null default '+55' check (country_code ~ '^\+[1-9][0-9]{0,3}$'),
  source          text,
  utm_source      text,
  utm_medium      text,
  utm_campaign    text,
  utm_content     text,
  utm_term        text,
  landing_variant text,
  device_type     text check (device_type in ('mobile', 'tablet', 'desktop', 'unknown')),
  referrer        text,
  consent_at      timestamptz not null default now(),
  consent_version text not null default '2026-10',
  created_at      timestamptz not null default now()
);

create index if not exists nxu_waitlist_created_idx on public.nxu_waitlist (created_at desc);
create index if not exists nxu_waitlist_utm_source_idx on public.nxu_waitlist (utm_source);
create index if not exists nxu_waitlist_utm_campaign_idx on public.nxu_waitlist (utm_campaign);

alter table public.nxu_waitlist enable row level security;

revoke all on public.nxu_waitlist from anon;
revoke insert, update, delete, truncate on public.nxu_waitlist from authenticated;
grant select on public.nxu_waitlist to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Admin check
-- ─────────────────────────────────────────────────────────────
create or replace function public.nxu_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from nxu_private.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.nxu_is_admin() from public;
grant execute on function public.nxu_is_admin() to authenticated;

drop policy if exists "admins read waitlist" on public.nxu_waitlist;
create policy "admins read waitlist"
  on public.nxu_waitlist
  for select
  to authenticated
  using ((select public.nxu_is_admin()));

-- Admins podem apagar um lead (pedido de exclusão LGPD).
grant delete on public.nxu_waitlist to authenticated;
drop policy if exists "admins delete waitlist" on public.nxu_waitlist;
create policy "admins delete waitlist"
  on public.nxu_waitlist
  for delete
  to authenticated
  using ((select public.nxu_is_admin()));

-- ─────────────────────────────────────────────────────────────
-- Cadastro (chamado apenas pelo servidor)
-- Retorna: 'created' | 'exists' | 'rate_limited' | 'invalid' | 'forbidden'
-- ─────────────────────────────────────────────────────────────
create or replace function public.nxu_join_waitlist(
  p_secret          text,
  p_ip_hash         text,
  p_name            text,
  p_phone           text,
  p_country_code    text default '+55',
  p_source          text default null,
  p_utm_source      text default null,
  p_utm_medium      text default null,
  p_utm_campaign    text default null,
  p_utm_content     text default null,
  p_utm_term        text default null,
  p_landing_variant text default null,
  p_device_type     text default 'unknown',
  p_referrer        text default null
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_name     text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_phone    text := '+' || regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_id       uuid;
begin
  select s.value into v_expected from nxu_private.settings s where s.key = 'api_secret_sha256';
  if v_expected is null
     or encode(extensions.digest(coalesce(p_secret, ''), 'sha256'), 'hex') <> v_expected then
    return 'forbidden';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 80 or v_phone !~ '^\+[1-9][0-9]{7,14}$' then
    return 'invalid';
  end if;

  -- Rate limiting: por IP (5 em 10 min, 20 em 24 h) e global (300 por minuto).
  if p_ip_hash is not null then
    if (select count(*) from nxu_private.attempts a
          where a.ip_hash = p_ip_hash and a.created_at > now() - interval '10 minutes') >= 5
       or (select count(*) from nxu_private.attempts a
          where a.ip_hash = p_ip_hash and a.created_at > now() - interval '24 hours') >= 20 then
      return 'rate_limited';
    end if;
  end if;
  if (select count(*) from nxu_private.attempts a where a.created_at > now() - interval '1 minute') >= 300 then
    return 'rate_limited';
  end if;

  insert into nxu_private.attempts (ip_hash) values (coalesce(p_ip_hash, 'unknown'));
  delete from nxu_private.attempts a where a.created_at < now() - interval '2 days';

  insert into public.nxu_waitlist (
    name, phone, country_code, source,
    utm_source, utm_medium, utm_campaign, utm_content, utm_term,
    landing_variant, device_type, referrer
  ) values (
    v_name, v_phone, coalesce(nullif(p_country_code, ''), '+55'), left(p_source, 120),
    left(p_utm_source, 120), left(p_utm_medium, 120), left(p_utm_campaign, 200),
    left(p_utm_content, 200), left(p_utm_term, 200),
    left(p_landing_variant, 40),
    case when p_device_type in ('mobile', 'tablet', 'desktop') then p_device_type else 'unknown' end,
    left(p_referrer, 500)
  )
  on conflict (phone) do nothing
  returning id into v_id;

  return case when v_id is null then 'exists' else 'created' end;
end;
$$;

revoke all on function public.nxu_join_waitlist(text, text, text, text, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.nxu_join_waitlist(text, text, text, text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Contagem pública (só o número; usada pela prova social quando habilitada)
-- ─────────────────────────────────────────────────────────────
create or replace function public.nxu_waitlist_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) from public.nxu_waitlist;
$$;

revoke all on function public.nxu_waitlist_count() from public;
grant execute on function public.nxu_waitlist_count() to anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Estatísticas do painel (apenas admins)
-- ─────────────────────────────────────────────────────────────
create or replace function public.nxu_admin_stats(p_tz text default 'America/Sao_Paulo')
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today timestamptz := date_trunc('day', now() at time zone p_tz) at time zone p_tz;
begin
  if not public.nxu_is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  return json_build_object(
    'total',  (select count(*) from public.nxu_waitlist),
    'today',  (select count(*) from public.nxu_waitlist w where w.created_at >= v_today),
    'last_7', (select count(*) from public.nxu_waitlist w where w.created_at >= v_today - interval '6 days'),
    'by_source', coalesce((select json_agg(t) from (
        select coalesce(w.source, '—') as label, count(*) as total
        from public.nxu_waitlist w group by 1 order by 2 desc limit 12) t), '[]'::json),
    'by_utm_source', coalesce((select json_agg(t) from (
        select coalesce(w.utm_source, '—') as label, count(*) as total
        from public.nxu_waitlist w group by 1 order by 2 desc limit 12) t), '[]'::json),
    'by_utm_campaign', coalesce((select json_agg(t) from (
        select coalesce(w.utm_campaign, '—') as label, count(*) as total
        from public.nxu_waitlist w group by 1 order by 2 desc limit 12) t), '[]'::json)
  );
end;
$$;

revoke all on function public.nxu_admin_stats(text) from public;
grant execute on function public.nxu_admin_stats(text) to authenticated;

-- ═════════════════════════════════════════════════════════════
-- 2. PRODUTOS DA LOJA
-- ═════════════════════════════════════════════════════════════
-- NXU — NEXT YOU · Produtos da loja
-- Modelo de segurança (mesmo padrão da waitlist):
--   • public.nxu_products tem RLS: o público (anon) só lê produtos com status 'active'.
--   • Admins (nxu_private.admins, via public.nxu_is_admin()) leem tudo e criam, editam e apagam.
--   • Fotos no bucket público 'nxu-produtos': qualquer um vê pela URL pública; só admins enviam,
--     substituem ou apagam arquivos.
--   • Nenhuma service role key é necessária.
-- Depende de 20261002000000_nxu_waitlist.sql (nxu_private.admins e public.nxu_is_admin()).

-- ─────────────────────────────────────────────────────────────
-- Tabela
-- ─────────────────────────────────────────────────────────────
create table if not exists public.nxu_products (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name              text not null check (char_length(btrim(name)) between 2 and 120),
  description       text not null default '' check (char_length(description) <= 2000),
  category          text not null check (category in ('camisas', 'leggings', 'acessorios')),
  collections       text[] not null default '{}'
                      check (collections <@ array['mais-vendidos', 'lancamentos']::text[]),
  color             text not null default 'preto' check (color ~ '^[a-z-]{2,20}$'),
  price             numeric(10, 2) not null check (price >= 0),
  compare_at        numeric(10, 2) check (compare_at is null or compare_at > 0),
  is_new            boolean not null default false,
  sizes             text[] not null default '{}' check (cardinality(sizes) <= 12),
  details           jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  images            text[] not null default '{}' check (cardinality(images) <= 12),
  complete_the_look text[] not null default '{}' check (cardinality(complete_the_look) <= 6),
  status            text not null default 'draft' check (status in ('active', 'draft', 'archived')),
  stock             integer check (stock is null or stock >= 0),
  position          integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists nxu_products_status_position_idx on public.nxu_products (status, position, created_at desc);

create or replace function nxu_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists nxu_products_touch on public.nxu_products;
create trigger nxu_products_touch
  before update on public.nxu_products
  for each row execute function nxu_private.touch_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Permissões e RLS
-- ─────────────────────────────────────────────────────────────
alter table public.nxu_products enable row level security;

revoke all on public.nxu_products from anon, authenticated;
grant select on public.nxu_products to anon, authenticated;
grant insert, update, delete on public.nxu_products to authenticated;

drop policy if exists "public reads active products" on public.nxu_products;
create policy "public reads active products"
  on public.nxu_products
  for select
  to anon, authenticated
  using (status = 'active' or (select public.nxu_is_admin()));

drop policy if exists "admins insert products" on public.nxu_products;
create policy "admins insert products"
  on public.nxu_products
  for insert
  to authenticated
  with check ((select public.nxu_is_admin()));

drop policy if exists "admins update products" on public.nxu_products;
create policy "admins update products"
  on public.nxu_products
  for update
  to authenticated
  using ((select public.nxu_is_admin()))
  with check ((select public.nxu_is_admin()));

drop policy if exists "admins delete products" on public.nxu_products;
create policy "admins delete products"
  on public.nxu_products
  for delete
  to authenticated
  using ((select public.nxu_is_admin()));

-- ─────────────────────────────────────────────────────────────
-- Fotos (Supabase Storage)
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('nxu-produtos', 'nxu-produtos', true, 10485760, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "nxu admins upload product photos" on storage.objects;
create policy "nxu admins upload product photos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'nxu-produtos' and (select public.nxu_is_admin()));

drop policy if exists "nxu admins update product photos" on storage.objects;
create policy "nxu admins update product photos"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'nxu-produtos' and (select public.nxu_is_admin()))
  with check (bucket_id = 'nxu-produtos' and (select public.nxu_is_admin()));

drop policy if exists "nxu admins delete product photos" on storage.objects;
create policy "nxu admins delete product photos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'nxu-produtos' and (select public.nxu_is_admin()));

-- Leitura pela API (listar/baixar autenticado) só para admins; a URL pública do bucket não depende disso.
drop policy if exists "nxu admins read product photos" on storage.objects;
create policy "nxu admins read product photos"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'nxu-produtos' and (select public.nxu_is_admin()));

-- ─────────────────────────────────────────────────────────────
-- Seed: catálogo atual da loja (fotos em /public/loja). Não sobrescreve produtos já existentes.
-- ─────────────────────────────────────────────────────────────
insert into public.nxu_products
  (slug, name, description, category, collections, color, price, compare_at, is_new, sizes, details, images, complete_the_look, status, position, created_at)
values
  ('legging-canyon', 'Legging Canyon', 'Cintura alta, toque macio e compressão na medida para treinar, andar e ficar.', 'leggings', array['mais-vendidos', 'lancamentos']::text[], 'vinho', 229.00, null, true, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"Poliamida com elastano. Feito no Brasil.","care":"Lavar do avesso em água fria, ciclo delicado. Não usar amaciante nem secadora.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/legging-canyon-1.webp', '/loja/legging-canyon-2.webp', '/loja/legging-canyon-3.webp']::text[], array[]::text[], 'active', 0, '2026-12-09T12:00:00-03:00'),
  ('dust-bowl-jersey', 'Camisa Dust Bowl', 'O bege clássico se funde ao vinho num visual atemporal, pronto para a rua.', 'camisas', array[]::text[], 'areia', 199.00, 289.00, false, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"100% algodão. Feito no Brasil.","care":"Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/dust-bowl-jersey-1.webp', '/loja/dust-bowl-jersey-2.webp', '/loja/dust-bowl-jersey-3.webp', '/loja/dust-bowl-jersey-4.webp']::text[], array[]::text[], 'active', 1, '2026-08-10T12:00:00-03:00'),
  ('after-hours-jersey', 'Camisa After Hours', 'Ondas de cobalto que se desfazem em água-marinha sob as luzes da cidade.', 'camisas', array['mais-vendidos']::text[], 'azul', 289.00, null, false, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"100% algodão. Feito no Brasil.","care":"Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/after-hours-jersey-1.webp', '/loja/after-hours-jersey-2.webp', '/loja/after-hours-jersey-3.webp', '/loja/after-hours-jersey-4.webp']::text[], array[]::text[], 'active', 2, '2026-08-20T12:00:00-03:00'),
  ('midnight-shift-jersey', 'Camisa Midnight Shift', 'Detalhes dourados que cortam o preto, feita para quem é dono da noite.', 'camisas', array['mais-vendidos', 'lancamentos']::text[], 'preto', 319.00, null, true, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"100% algodão. Feito no Brasil.","care":"Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/midnight-shift-jersey-1.webp', '/loja/midnight-shift-jersey-2.webp', '/loja/midnight-shift-jersey-3.webp', '/loja/midnight-shift-jersey-4.webp']::text[], array['football-blackout', 'water-bottle-stealth']::text[], 'active', 3, '2026-11-15T12:00:00-03:00'),
  ('neon-nights-jersey', 'Camisa Neon Nights', 'Rosa contra marinho: perfeita para se destacar na multidão.', 'camisas', array['mais-vendidos']::text[], 'rosa', 289.00, null, false, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"100% algodão. Feito no Brasil.","care":"Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/neon-nights-jersey-1.webp', '/loja/neon-nights-jersey-2.webp']::text[], array[]::text[], 'active', 4, '2026-09-12T12:00:00-03:00'),
  ('heat-wave-jersey', 'Camisa Heat Wave', 'O laranja escorre para o vermelho e traz o calor do verão para o seu giro.', 'camisas', array[]::text[], 'laranja', 179.00, 289.00, false, array['PP', 'P', 'M', 'G', 'GG', 'XGG']::text[], '{"material":"100% algodão. Feito no Brasil.","care":"Lavar à mão ou na máquina em ciclo delicado, água fria. Não usar alvejante. Secar à sombra.","warranty":"Troca grátis em até 30 dias. Garantia de 90 dias contra defeitos de fabricação."}'::jsonb, array['/loja/heat-wave-jersey-1.webp', '/loja/heat-wave-jersey-2.webp', '/loja/heat-wave-jersey-3.webp', '/loja/heat-wave-jersey-4.webp']::text[], array['football-flare']::text[], 'active', 5, '2026-07-30T12:00:00-03:00'),
  ('football-blackout', 'Bola Blackout', 'Bola de jogo toda preta, que impõe respeito.', 'acessorios', array[]::text[], 'preto', 149.00, 219.00, false, array[]::text[], '{"material":"100% couro legítimo. Feito no Brasil.","care":"Limpar com pano úmido. Não deixar exposta ao sol por longos períodos.","warranty":"Garantia de 1 ano contra defeitos de fabricação."}'::jsonb, array['/loja/football-blackout-1.webp', '/loja/football-blackout-2.webp']::text[], array['midnight-shift-jersey', 'water-bottle-stealth']::text[], 'active', 6, '2026-07-01T12:00:00-03:00'),
  ('gift-card', 'Gift Card', 'A chave para a coleção inteira. Presenteie com NXU, válido na loja online e nas lojas físicas. Máximo de 1 por cliente.', 'acessorios', array['lancamentos']::text[], 'off-white', 250.00, null, true, array[]::text[], '{}'::jsonb, array['/loja/gift-card-1.webp', '/loja/gift-card-2.webp', '/loja/gift-card-3.webp', '/loja/gift-card-4.webp']::text[], array[]::text[], 'active', 7, '2026-11-20T12:00:00-03:00'),
  ('water-bottle-stealth', 'Garrafa Stealth', 'Hidratação em preto fosco para os minimalistas.', 'acessorios', array[]::text[], 'preto', 129.00, null, false, array[]::text[], '{"material":"100% aço inoxidável. Livre de BPA.","care":"Lavar à mão. Não colocar na lava-louças nem no freezer.","warranty":"Garantia vitalícia na vedação da tampa."}'::jsonb, array['/loja/water-bottle-stealth-1.webp', '/loja/water-bottle-stealth-2.webp']::text[], array['midnight-shift-jersey', 'football-blackout']::text[], 'active', 8, '2026-06-15T12:00:00-03:00'),
  ('football-flare', 'Bola Flare', 'Couro laranja-fogo que ilumina o campo.', 'acessorios', array[]::text[], 'laranja', 219.00, null, false, array[]::text[], '{"material":"100% couro legítimo. Feito no Brasil.","care":"Limpar com pano úmido. Não deixar exposta ao sol por longos períodos.","warranty":"Garantia de 1 ano contra defeitos de fabricação."}'::jsonb, array['/loja/football-flare-1.webp', '/loja/football-flare-2.webp']::text[], array['heat-wave-jersey']::text[], 'active', 9, '2026-06-20T12:00:00-03:00'),
  ('football-concrete', 'Bola Concrete', 'Um cinza limpo em homenagem às raízes do futebol de rua.', 'acessorios', array['lancamentos']::text[], 'cinza', 219.00, null, true, array[]::text[], '{"material":"100% couro legítimo. Feito no Brasil.","care":"Limpar com pano úmido. Não deixar exposta ao sol por longos períodos.","warranty":"Garantia de 1 ano contra defeitos de fabricação."}'::jsonb, array['/loja/football-concrete-1.webp', '/loja/football-concrete-2.webp']::text[], array['water-bottle-ghost']::text[], 'active', 10, '2026-11-10T12:00:00-03:00'),
  ('water-bottle-ghost', 'Garrafa Ghost', 'Um cinza sutil que se move como fumaça.', 'acessorios', array[]::text[], 'cinza', 129.00, null, false, array[]::text[], '{"material":"100% aço inoxidável. Livre de BPA.","care":"Lavar à mão. Não colocar na lava-louças nem no freezer.","warranty":"Garantia vitalícia na vedação da tampa."}'::jsonb, array['/loja/water-bottle-ghost-1.webp', '/loja/water-bottle-ghost-2.webp']::text[], array['football-concrete']::text[], 'active', 11, '2026-06-10T12:00:00-03:00'),
  ('classic-duffel', 'Bolsa Classic Duffel', 'Visual vintage na medida certa, disponível em 4 combinações de cores.', 'acessorios', array['lancamentos']::text[], 'marinho', 349.00, null, true, array[]::text[], '{}'::jsonb, array['/loja/classic-duffel-1.webp', '/loja/classic-duffel-2.webp', '/loja/classic-duffel-3.webp', '/loja/classic-duffel-4.webp']::text[], array[]::text[], 'active', 12, '2026-11-25T12:00:00-03:00')
on conflict (slug) do nothing;

-- ═════════════════════════════════════════════════════════════
-- 2b. CORES DOS PRODUTOS
-- ═════════════════════════════════════════════════════════════
-- NXU — NEXT YOU · Cores dos produtos
-- Cada produto tem uma cor principal (coluna color, fotos em images) e pode ter outras cores,
-- cada uma com as próprias fotos: variants = [{ "color": "preto", "images": ["https://…"] }, …].
-- Cor sem fotos próprias usa as fotos principais na loja.
-- As regras de acesso (RLS) da tabela continuam valendo; nada muda nas policies.

alter table public.nxu_products
  add column if not exists variants jsonb not null default '[]'::jsonb;

alter table public.nxu_products drop constraint if exists nxu_products_variants_check;
alter table public.nxu_products
  add constraint nxu_products_variants_check
  check (jsonb_typeof(variants) = 'array' and jsonb_array_length(variants) <= 9);

-- Faz a API (PostgREST) enxergar a coluna nova na hora.

-- ═════════════════════════════════════════════════════════════
-- 2c. BANNERS DA LOJA
-- ═════════════════════════════════════════════════════════════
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


-- ═════════════════════════════════════════════════════════════
-- 3. CONFIGURAÇÃO (edite os dois valores abaixo antes de rodar)
-- ═════════════════════════════════════════════════════════════

-- 3a. Segredo da API da waitlist: o MESMO valor de WAITLIST_API_SECRET na Vercel.
--     Gere com: openssl rand -hex 32. Só o hash fica salvo no banco.
--     Enquanto estiver com o texto de exemplo, nada é gravado e o cadastro responde "forbidden".
do $$
declare
  v_secret text := 'COLE_AQUI_O_WAITLIST_API_SECRET';
begin
  if v_secret <> 'COLE_AQUI_O_WAITLIST_API_SECRET' then
    insert into nxu_private.settings (key, value)
    values ('api_secret_sha256', encode(extensions.digest(v_secret, 'sha256'), 'hex'))
    on conflict (key) do update set value = excluded.value;
  else
    raise notice 'Passo 3a pulado: troque COLE_AQUI_O_WAITLIST_API_SECRET pelo segredo.';
  end if;
end $$;

-- 3b. Admin do painel (/admin): crie o usuário antes em Authentication → Users → Add user
--     (com senha e "Auto Confirm User"), depois troque o e-mail abaixo.
--     Pode repetir este insert para mais de um admin.
insert into nxu_private.admins (user_id)
select id from auth.users where email = 'admin@seudominio.com'
on conflict (user_id) do nothing;

commit;

-- Faz a API (PostgREST) enxergar as colunas novas na hora.
notify pgrst, 'reload schema';

-- Conferência rápida (rode depois, separado):
--   select count(*) as produtos from public.nxu_products;               -- 13
--   select u.email from nxu_private.admins a join auth.users u on u.id = a.user_id;
--   select key from nxu_private.settings;                                -- api_secret_sha256
