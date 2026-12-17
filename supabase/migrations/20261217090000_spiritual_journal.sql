create table if not exists public.spiritual_journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  scripture text not null default '' check (char_length(scripture) <= 120),
  learning text not null default '' check (char_length(learning) <= 10000),
  reflection text not null default '' check (char_length(reflection) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists spiritual_journal_entries_user_created_idx
  on public.spiritual_journal_entries (user_id, created_at desc);

alter table public.spiritual_journal_entries enable row level security;

drop policy if exists "Users can read their own spiritual journal entries" on public.spiritual_journal_entries;
create policy "Users can read their own spiritual journal entries"
  on public.spiritual_journal_entries for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own spiritual journal entries" on public.spiritual_journal_entries;
create policy "Users can create their own spiritual journal entries"
  on public.spiritual_journal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own spiritual journal entries" on public.spiritual_journal_entries;
create policy "Users can update their own spiritual journal entries"
  on public.spiritual_journal_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own spiritual journal entries" on public.spiritual_journal_entries;
create policy "Users can delete their own spiritual journal entries"
  on public.spiritual_journal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.spiritual_journal_entries to authenticated;
