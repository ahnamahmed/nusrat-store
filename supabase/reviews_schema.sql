-- Run this in your Supabase SQL Editor to set up the reviews table and photo storage bucket

create table if not exists public.reviews (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    name text not null,
    contact_or_order text not null,
    rating integer not null check (rating >= 1 and rating <= 5),
    title text,
    product text,
    size text,
    comment text not null,
    photo_url text,
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    is_verified boolean not null default false
);

create index if not exists reviews_status_created_idx
    on public.reviews (status, created_at desc);

-- Public storage bucket for customer review photos
insert into storage.buckets (id, name, public)
values ('review-photos', 'review-photos', true)
on conflict (id) do nothing;
