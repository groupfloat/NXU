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
(node:633) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///home/user/NXU/src/lib/loja/catalog.ts is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to /home/user/NXU/package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
