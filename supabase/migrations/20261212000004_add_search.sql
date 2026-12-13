-- Phase 4: full-text search over items.
-- extracted_text holds plain text taken from uploaded files (PDF and text files).
-- search_vector is generated, so it always matches the row.

alter table public.items
  add column if not exists extracted_text text;

alter table public.items
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(extracted_text, '')), 'C')
  ) stored;

create index if not exists items_search_vector_idx
  on public.items
  using gin (search_vector);

comment on column public.items.extracted_text is
  'Plain text extracted from the stored file. Null when the file has no readable text.';
