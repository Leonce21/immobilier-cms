alter table public.contact_messages
  add column if not exists phone text,
  add column if not exists read_at timestamptz,
  add column if not exists replied_at timestamptz,
  add column if not exists reply_body text;

grant update (replied_at, reply_body)
  on public.contact_messages to authenticated;

create policy "Admins can record contact message replies"
  on public.contact_messages for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
