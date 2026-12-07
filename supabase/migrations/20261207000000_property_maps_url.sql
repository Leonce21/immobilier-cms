-- Optional Google Maps (or other map) link for a property.
alter table public.properties
  add column if not exists maps_url text not null default '';

alter table public.properties
  drop constraint if exists properties_maps_url_len;

alter table public.properties
  add constraint properties_maps_url_len
    check (char_length(maps_url) <= 500);

comment on column public.properties.maps_url is
  'Optional map link (e.g. https://maps.app.goo.gl/...). Empty = not set.';