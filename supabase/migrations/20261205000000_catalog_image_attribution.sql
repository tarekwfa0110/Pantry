alter table public.catalog_items
  add column if not exists image_attribution jsonb;

comment on column public.catalog_items.image_attribution is
  'Creator, source, and license metadata for the selected catalog image.';
