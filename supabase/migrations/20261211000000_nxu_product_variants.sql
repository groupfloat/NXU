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
notify pgrst, 'reload schema';
