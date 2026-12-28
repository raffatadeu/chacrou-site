-- Chacrou: executar no SQL Editor do projeto Supabase "chacrou" (sa-east-1)
create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,
 name text, email text unique, phone text, role text default 'locatario',
 verified boolean default false, mercado_pago_status text default 'not_connected',
 is_admin boolean default false, created_at timestamptz default now());
create table if not exists public.listings(
 id bigint generated always as identity primary key,
 owner_id uuid references public.profiles(id), title text not null, city text not null,
 neighborhood text, price numeric not null, weekend numeric, cleaning numeric default 0,
 bedrooms int default 2, capacity int default 10, amenities text[] default '{}',
 description text, img text, likes int default 0, loves int default 0,
 rating numeric default 5, reviews int default 0, active boolean default true,
 boosted boolean default false, example boolean default false, created_at timestamptz default now());
create table if not exists public.listing_photos(id bigint generated always as identity primary key,listing_id bigint references public.listings(id) on delete cascade,url text not null,position int default 0);
create table if not exists public.favorites(user_id uuid references public.profiles(id),listing_id bigint references public.listings(id),primary key(user_id,listing_id));
create table if not exists public.reactions(user_id uuid references public.profiles(id),listing_id bigint references public.listings(id),kind text check(kind in('like','love')),primary key(user_id,listing_id,kind));
create table if not exists public.visits(id uuid primary key default gen_random_uuid(),listing_id bigint references public.listings(id),visitor_id uuid references public.profiles(id),visit_at timestamptz,status text default 'scheduled');
create table if not exists public.reservations(
 id uuid primary key default gen_random_uuid(),listing_id bigint references public.listings(id),
 guest_id uuid references public.profiles(id),checkin date,checkout date,total numeric,deposit numeric,
 contract_signed_at timestamptz,signature_name text,status text default 'reserved',
 payout_release_at timestamptz,created_at timestamptz default now());
create table if not exists public.reviews(
 id uuid primary key default gen_random_uuid(),listing_id bigint references public.listings(id),
 reservation_id uuid references public.reservations(id),author_id uuid references public.profiles(id),
 stars int check(stars between 1 and 5),text text,owner_approved boolean default false,
 owner_reply text,created_at timestamptz default now(),
 publish_at timestamptz generated always as (created_at + interval '15 days') stored);
create table if not exists public.boosts(id uuid primary key default gen_random_uuid(),listing_id bigint references public.listings(id),channel text,amount numeric,status text default 'pending_admin',created_at timestamptz default now());
create table if not exists public.site_ads(id uuid primary key default gen_random_uuid(),company text,title text,amount numeric,status text default 'pending_admin',created_at timestamptz default now());
create table if not exists public.platform_settings(id int primary key default 1,free_until date default '2027-03-28',fee_percent numeric default 5);
insert into public.platform_settings(id) values(1) on conflict(id) do nothing;
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.favorites enable row level security;
alter table public.reactions enable row level security;
alter table public.visits enable row level security;
alter table public.reservations enable row level security;
alter table public.reviews enable row level security;
drop policy if exists "listings public read" on public.listings;
create policy "listings public read" on public.listings for select using(active=true);
drop policy if exists "reviews public read published" on public.reviews;
create policy "reviews public read published" on public.reviews for select using(owner_approved=true or publish_at<=now());
-- Políticas de escrita por dono/usuário devem ser ativadas junto do Supabase Auth em produção.
-- Storage: criar bucket público "listing-photos" no painel (limite sugerido: 8 fotos/anúncio no app).
