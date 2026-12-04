-- Nuvio Avatar Gallery - schema iniziale
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

-- Crea automaticamente un profilo per ogni nuovo utente autenticato.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role) values (new.id, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.avatars (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text not null,
  category text not null default 'Altro',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists avatars_status_created_idx
  on public.avatars(status, created_at desc);
create index if not exists avatars_category_idx on public.avatars(category);

alter table public.profiles enable row level security;
alter table public.avatars enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create policy "Profiles readable by owner" on public.profiles
for select using (id = auth.uid() or public.is_admin());

create policy "Public can view approved avatars" on public.avatars
for select using (status = 'approved' or public.is_admin() or submitted_by = auth.uid());

create policy "Anyone can submit an avatar" on public.avatars
for insert with check (
  status = 'pending'
  and (submitted_by is null or submitted_by = auth.uid())
);

create policy "Admins update avatars" on public.avatars
for update using (public.is_admin()) with check (public.is_admin());

create policy "Admins delete avatars" on public.avatars
for delete using (public.is_admin());

-- Bucket pubblico per gli URL diretti delle immagini.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

create policy "Public can view avatar files" on storage.objects
for select using (bucket_id = 'avatars');

-- Upload anonimo consentito solo nel bucket avatar; moderazione dei record separata.
create policy "Anyone can upload avatar proposals" on storage.objects
for insert with check (bucket_id = 'avatars' and (storage.extension(name) in ('jpg','jpeg','png','webp','gif')));
