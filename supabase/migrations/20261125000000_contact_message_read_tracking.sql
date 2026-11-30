alter table public.contact_messages
  add column read_at timestamptz;

create index contact_messages_unread_idx
  on public.contact_messages (created_at desc)
  where read_at is null;

grant update (read_at) on public.contact_messages to authenticated;

create policy "Admins can update contact message read status"
  on public.contact_messages for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
