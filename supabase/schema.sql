-- =====================================================================
--  BookNest Library Management System — Supabase schema
--  Run this whole file once in Supabase → SQL Editor → New query → Run.
--  It is idempotent: re-running it is safe.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null,
  role        text not null default 'student' check (role in ('student', 'admin')),
  student_id  text unique,
  phone       text,
  department  text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  description text,
  icon        text default 'book',
  color       text default '#6366f1',
  created_at  timestamptz not null default now()
);

create table if not exists public.books (
  id               bigint generated always as identity primary key,
  title            text not null,
  author           text not null,
  isbn             text unique,
  category_id      bigint references public.categories (id) on delete set null,
  publisher        text,
  published_year   int,
  description      text,
  cover_url        text,
  shelf            text,
  total_copies     int not null default 1 check (total_copies >= 0),
  available_copies int not null default 1 check (available_copies >= 0),
  created_at       timestamptz not null default now(),
  constraint available_lte_total check (available_copies <= total_copies)
);

create table if not exists public.issues (
  id            bigint generated always as identity primary key,
  book_id       bigint not null references public.books (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  status        text not null default 'requested'
                check (status in ('requested', 'issued', 'returned', 'rejected')),
  requested_at  timestamptz not null default now(),
  issued_at     timestamptz,
  due_date      date,
  returned_at   timestamptz,
  fine_amount   numeric(10, 2) not null default 0,
  fine_paid     boolean not null default false,
  note          text
);

create table if not exists public.contact_messages (
  id          bigint generated always as identity primary key,
  name        text not null,
  email       text not null,
  subject     text,
  message     text not null,
  created_at  timestamptz not null default now()
);

create index if not exists books_category_idx on public.books (category_id);
create index if not exists issues_user_idx    on public.issues (user_id);
create index if not exists issues_status_idx  on public.issues (status);
create index if not exists issues_book_idx    on public.issues (book_id);

-- A student cannot hold two active requests/loans for the same book.
create unique index if not exists issues_one_active_per_book
  on public.issues (user_id, book_id)
  where status in ('requested', 'issued');

-- ---------- Profile auto-creation on sign-up --------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, student_id, phone, department)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'student_id', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'department', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Helpers ---------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Approve a pending request: atomically takes one copy off the shelf.
create or replace function public.approve_issue(p_issue_id bigint, p_loan_days int)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.issues;
begin
  select * into v from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Issue record not found';
  end if;
  if v.status <> 'requested' then
    raise exception 'Only pending requests can be approved (current status: %)', v.status;
  end if;

  update public.books
     set available_copies = available_copies - 1
   where id = v.book_id and available_copies > 0;
  if not found then
    raise exception 'No copies of this book are available right now';
  end if;

  update public.issues
     set status = 'issued',
         issued_at = now(),
         due_date = current_date + p_loan_days
   where id = p_issue_id
  returning * into v;

  return v;
end;
$$;

-- Return an issued book: puts the copy back and computes the fine.
create or replace function public.return_issue(p_issue_id bigint, p_fine_per_day numeric)
returns public.issues
language plpgsql
security definer
set search_path = public
as $$
declare
  v public.issues;
begin
  select * into v from public.issues where id = p_issue_id for update;
  if not found then
    raise exception 'Issue record not found';
  end if;
  if v.status <> 'issued' then
    raise exception 'Only issued books can be returned (current status: %)', v.status;
  end if;

  update public.books
     set available_copies = least(available_copies + 1, total_copies)
   where id = v.book_id;

  update public.issues
     set status = 'returned',
         returned_at = now(),
         fine_amount = greatest(0, current_date - due_date) * p_fine_per_day,
         fine_paid = (greatest(0, current_date - due_date) = 0)
   where id = p_issue_id
  returning * into v;

  return v;
end;
$$;

-- Only the backend (service role) may run the stock-changing functions.
revoke execute on function public.approve_issue(bigint, int)    from public, anon, authenticated;
revoke execute on function public.return_issue(bigint, numeric) from public, anon, authenticated;
grant  execute on function public.approve_issue(bigint, int)    to service_role;
grant  execute on function public.return_issue(bigint, numeric) to service_role;

-- ---------- Table privileges ------------------------------------------
-- Newer Supabase projects no longer auto-grant access to tables created
-- in the SQL editor, so grant explicitly. (Same as supabase/grants.sql.)

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select on public.categories, public.books to anon, authenticated;
grant select on public.profiles, public.issues  to authenticated;
grant execute on function public.is_admin() to authenticated, service_role;

-- ---------- Row Level Security ---------------------------------------
-- The Express backend uses the service-role key (bypasses RLS).
-- These policies protect the data if anyone queries Supabase directly
-- with the public anon key.

alter table public.profiles         enable row level security;
alter table public.categories       enable row level security;
alter table public.books            enable row level security;
alter table public.issues           enable row level security;
alter table public.contact_messages enable row level security;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "books: public read" on public.books;
create policy "books: public read" on public.books
  for select to anon, authenticated using (true);

drop policy if exists "issues: read own or admin" on public.issues;
create policy "issues: read own or admin" on public.issues
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- contact_messages: no client policies → only the backend can read/write.
