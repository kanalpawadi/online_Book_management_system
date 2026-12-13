-- =====================================================================
--  BookNest — COMPLETE SETUP (schema + permissions + RLS + sample data)
--  Paste this whole file into Supabase → SQL Editor → Run.
--  Safe to re-run: it never drops or duplicates data.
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



insert into public.categories (name, description, icon, color) values
  ('Science',        'Physics, biology, chemistry and the wonders of nature.', 'flask',     '#0ea5e9'),
  ('Technology',     'Programming, software engineering and computing.',      'cpu',       '#6366f1'),
  ('Fiction',        'Novels and stories that transport you to other worlds.', 'feather',   '#ec4899'),
  ('History',        'The story of humankind, empires and civilisations.',     'landmark',  '#f59e0b'),
  ('Mathematics',    'Numbers, logic, proofs and puzzles.',                    'sigma',     '#14b8a6'),
  ('Biography',      'Lives of remarkable people.',                            'user',      '#8b5cf6'),
  ('Business',       'Startups, strategy, finance and leadership.',            'briefcase', '#10b981'),
  ('Self-Help',      'Habits, productivity and personal growth.',              'sparkles',  '#f97316'),
  ('Art & Design',   'Design thinking, visual arts and creativity.',           'palette',   '#e11d48'),
  ('Children',       'Magical reads for young minds.',                         'baby',      '#84cc16')
on conflict (name) do nothing;

insert into public.books
  (title, author, isbn, category_id, publisher, published_year, description, cover_url, shelf, total_copies, available_copies)
select b.title, b.author, b.isbn, c.id, b.publisher, b.year, b.description,
       'https://covers.openlibrary.org/b/isbn/' || b.isbn || '-L.jpg?default=false',
       b.shelf, b.copies, b.copies
from (values
  ('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 'Fiction', 'Harper Perennial', 1960, 'A gripping tale of racial injustice and childhood innocence in the American South.', 'F-01', 4),
  ('1984', 'George Orwell', '9780451524935', 'Fiction', 'Signet Classic', 1949, 'A chilling dystopia about surveillance, truth and totalitarian power.', 'F-02', 5),
  ('The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 'Fiction', 'Scribner', 1925, 'Wealth, love and longing in the Jazz Age.', 'F-03', 3),
  ('Pride and Prejudice', 'Jane Austen', '9780141439518', 'Fiction', 'Penguin Classics', 1813, 'The timeless romance of Elizabeth Bennet and Mr. Darcy.', 'F-04', 3),
  ('The Alchemist', 'Paulo Coelho', '9780062315007', 'Fiction', 'HarperOne', 1988, 'A shepherd boy''s journey in pursuit of his personal legend.', 'F-05', 6),
  ('A Brief History of Time', 'Stephen Hawking', '9780553380163', 'Science', 'Bantam', 1988, 'From the Big Bang to black holes, explained for everyone.', 'S-01', 4),
  ('The Selfish Gene', 'Richard Dawkins', '9780198788607', 'Science', 'Oxford University Press', 1976, 'A gene-centred view of evolution.', 'S-02', 2),
  ('Cosmos', 'Carl Sagan', '9780345539434', 'Science', 'Ballantine Books', 1980, 'A personal voyage through the universe.', 'S-03', 3),
  ('The Gene: An Intimate History', 'Siddhartha Mukherjee', '9781476733500', 'Science', 'Scribner', 2016, 'The story of the gene, from Mendel to CRISPR.', 'S-04', 2),
  ('Clean Code', 'Robert C. Martin', '9780132350884', 'Technology', 'Prentice Hall', 2008, 'A handbook of agile software craftsmanship.', 'T-01', 5),
  ('The Pragmatic Programmer', 'David Thomas & Andrew Hunt', '9780135957059', 'Technology', 'Addison-Wesley', 2019, 'Your journey to mastery, 20th anniversary edition.', 'T-02', 3),
  ('Introduction to Algorithms', 'Thomas H. Cormen et al.', '9780262046305', 'Technology', 'MIT Press', 2022, 'The definitive algorithms textbook.', 'T-03', 4),
  ('Designing Data-Intensive Applications', 'Martin Kleppmann', '9781449373320', 'Technology', 'O''Reilly Media', 2017, 'The big ideas behind reliable, scalable systems.', 'T-04', 2),
  ('Sapiens', 'Yuval Noah Harari', '9780062316097', 'History', 'Harper', 2015, 'A brief history of humankind.', 'H-01', 5),
  ('Guns, Germs, and Steel', 'Jared Diamond', '9780393354324', 'History', 'W. W. Norton', 1997, 'The fates of human societies.', 'H-02', 2),
  ('Gödel, Escher, Bach', 'Douglas Hofstadter', '9780465026562', 'Mathematics', 'Basic Books', 1979, 'An eternal golden braid of minds, machines and mathematics.', 'M-01', 2),
  ('How Not to Be Wrong', 'Jordan Ellenberg', '9780143127536', 'Mathematics', 'Penguin', 2014, 'The power of mathematical thinking.', 'M-02', 3),
  ('Steve Jobs', 'Walter Isaacson', '9781451648539', 'Biography', 'Simon & Schuster', 2011, 'The exclusive biography of Apple''s co-founder.', 'B-01', 3),
  ('Wings of Fire', 'A. P. J. Abdul Kalam', '9788173711466', 'Biography', 'Universities Press', 1999, 'The autobiography of India''s Missile Man.', 'B-02', 6),
  ('Long Walk to Freedom', 'Nelson Mandela', '9780316548182', 'Biography', 'Little, Brown', 1994, 'The autobiography of Nelson Mandela.', 'B-03', 2),
  ('Zero to One', 'Peter Thiel', '9780804139298', 'Business', 'Crown Business', 2014, 'Notes on startups, or how to build the future.', 'BU-01', 3),
  ('The Lean Startup', 'Eric Ries', '9780307887894', 'Business', 'Crown Business', 2011, 'How continuous innovation creates successful businesses.', 'BU-02', 3),
  ('Atomic Habits', 'James Clear', '9780735211292', 'Self-Help', 'Avery', 2018, 'Tiny changes, remarkable results.', 'SH-01', 6),
  ('Deep Work', 'Cal Newport', '9781455586691', 'Self-Help', 'Grand Central', 2016, 'Rules for focused success in a distracted world.', 'SH-02', 3),
  ('The Design of Everyday Things', 'Don Norman', '9780465050659', 'Art & Design', 'Basic Books', 2013, 'The classic on human-centred design.', 'AD-01', 2),
  ('Harry Potter and the Sorcerer''s Stone', 'J. K. Rowling', '9780590353427', 'Children', 'Scholastic', 1997, 'The boy who lived begins his magical education.', 'C-01', 5),
  ('Charlotte''s Web', 'E. B. White', '9780064400558', 'Children', 'HarperCollins', 1952, 'A pig, a spider and a friendship for the ages.', 'C-02', 3)
) as b(title, author, isbn, category, publisher, year, description, shelf, copies)
join public.categories c on c.name = b.category
on conflict (isbn) do nothing;

-- ---------------------------------------------------------------------
--  Make yourself an admin: register in the app first, then run
--    update public.profiles set role = 'admin' where email = 'you@example.com';
-- ---------------------------------------------------------------------
