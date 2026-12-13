-- =====================================================================
--  BookNest — sample data. Run after schema.sql. Safe to re-run.
-- =====================================================================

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
