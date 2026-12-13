import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { check } from '../utils/http.js';
import { withFine } from '../utils/fine.js';

const router = Router();

// Public numbers for the landing page
router.get('/public', async (_req, res) => {
  const [books, cats, members, loans] = await Promise.all([
    supabase.from('books').select('total_copies'),
    supabase.from('categories').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('issues').select('id', { count: 'exact', head: true }).in('status', ['issued', 'returned']),
  ]);
  check(books.error);
  res.json({
    titles: books.data.length,
    copies: books.data.reduce((s, b) => s + b.total_copies, 0),
    categories: cats.count ?? 0,
    members: members.count ?? 0,
    loans: loans.count ?? 0,
  });
});

router.get('/admin', requireAuth, requireAdmin, async (_req, res) => {
  const [booksR, studentsR, issuesR, catsR] = await Promise.all([
    supabase.from('books').select('id, title, author, cover_url, total_copies, available_copies, category_id'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase
      .from('issues')
      .select('*, book:books(id, title, author, cover_url), user:profiles(full_name, student_id)')
      .order('requested_at', { ascending: false }),
    supabase.from('categories').select('id, name, color'),
  ]);
  for (const r of [booksR, issuesR, catsR]) check(r.error);

  const books = booksR.data;
  const issues = issuesR.data.map(withFine);

  // Issues vs returns for the last 6 months
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: d.toISOString().slice(0, 7), month: d.toLocaleString('en', { month: 'short' }), issued: 0, returned: 0 });
  }
  const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
  for (const i of issues) {
    if (i.issued_at && byKey[i.issued_at.slice(0, 7)]) byKey[i.issued_at.slice(0, 7)].issued++;
    if (i.returned_at && byKey[i.returned_at.slice(0, 7)]) byKey[i.returned_at.slice(0, 7)].returned++;
  }

  // Books per category
  const byCategory = catsR.data
    .map((c) => ({
      name: c.name,
      color: c.color,
      value: books.filter((b) => b.category_id === c.id).reduce((s, b) => s + b.total_copies, 0),
    }))
    .filter((c) => c.value > 0);

  // Most borrowed
  const borrowCount = {};
  for (const i of issues) if (['issued', 'returned'].includes(i.status)) borrowCount[i.book_id] = (borrowCount[i.book_id] || 0) + 1;
  const popular = books
    .map((b) => ({ ...b, borrows: borrowCount[b.id] || 0 }))
    .sort((a, b) => b.borrows - a.borrows || a.title.localeCompare(b.title))
    .slice(0, 6);

  res.json({
    totals: {
      titles: books.length,
      copies: books.reduce((s, b) => s + b.total_copies, 0),
      available: books.reduce((s, b) => s + b.available_copies, 0),
      students: studentsR.count ?? 0,
      issued: issues.filter((i) => i.status === 'issued').length,
      pending: issues.filter((i) => i.status === 'requested').length,
      overdue: issues.filter((i) => i.is_overdue).length,
      fines_outstanding: issues.reduce((s, i) => s + i.fine_outstanding, 0),
      fines_collected: issues.filter((i) => i.fine_paid).reduce((s, i) => s + i.current_fine, 0),
    },
    monthly: months,
    byCategory,
    popular,
    recent: issues.slice(0, 8),
  });
});

export default router;
