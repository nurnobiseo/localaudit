-- LocalAudit — Supabase schema
-- Run in the Supabase SQL editor. RLS: users only see their own rows.
-- The audit itself works without Supabase; login stays disabled until the
-- NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY env vars are set.
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  plan text default 'free',
  created_at timestamptz default now()
);

create table if not exists public.audit_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  business_name text,
  city text,
  service text,
  score integer,
  grade text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.audit_history enable row level security;

create policy "users see own profile" on public.profiles for all using (auth.uid() = id);
create policy "users manage own audits" on public.audit_history for all using (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
