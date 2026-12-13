import { Router } from 'express';
import { supabase } from '../supabase.js';
import { config } from '../config.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { HttpError, check, required } from '../utils/http.js';
import { todayISO, withFine } from '../utils/fine.js';

const router = Router();
router.use(requireAuth);

const SELECT =
  '*, book:books(id, title, author, cover_url, isbn, shelf), user:profiles(id, full_name, email, student_id, department)';

async function getIssue(id) {
  const { data, error } = await supabase.from('issues').select(SELECT).eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Record not found');
  return data;
}

async function createRequest(userId, bookId) {
  const { data: book } = await supabase.from('books').select('id, available_copies, title').eq('id', bookId).maybeSingle();
  if (!book) throw new HttpError(404, 'Book not found');
  if (book.available_copies < 1) throw new HttpError(400, `"${book.title}" is currently out of stock`);

  const { count } = await supabase
    .from('issues').select('id', { count: 'exact', head: true })
    .eq('user_id', userId).in('status', ['requested', 'issued']);
  if (count >= config.maxActiveLoans) {
    throw new HttpError(400, `Limit reached: a student can hold at most ${config.maxActiveLoans} books/requests at a time`);
  }

  const { data, error } = await supabase.from('issues').insert({ user_id: userId, book_id: bookId }).select('id').single();
  if (error?.code === '23505') throw new HttpError(409, 'There is already an active request or loan for this book');
  check(error);
  return data.id;
}

// GET /api/issues?status=issued&search=  (students only ever see their own)
router.get('/', async (req, res) => {
  let q = supabase.from('issues').select(SELECT).order('requested_at', { ascending: false }).limit(500);
  if (req.user.role !== 'admin') q = q.eq('user_id', req.user.id);
  else if (req.query.user_id) q = q.eq('user_id', req.query.user_id);
  if (req.query.status) q = q.in('status', String(req.query.status).split(','));

  const { data, error } = await q;
  check(error);
  res.json(data.map(withFine));
});

// GET /api/issues/fines — overdue loans and fined returns
router.get('/fines', async (req, res) => {
  let q = supabase
    .from('issues').select(SELECT)
    .or(`fine_amount.gt.0,and(status.eq.issued,due_date.lt.${todayISO()})`)
    .order('due_date', { ascending: true });
  if (req.user.role !== 'admin') q = q.eq('user_id', req.user.id);

  const { data, error } = await q;
  check(error);
  const rows = data.map(withFine);
  const summary = {
    fine_per_day: config.finePerDay,
    outstanding: rows.reduce((s, r) => s + r.fine_outstanding, 0),
    collected: rows.filter((r) => r.fine_paid).reduce((s, r) => s + r.current_fine, 0),
    overdue_count: rows.filter((r) => r.is_overdue).length,
  };
  res.json({ data: rows, summary });
});

router.get('/settings', (_req, res) =>
  res.json({ loan_days: config.loanDays, fine_per_day: config.finePerDay, max_active_loans: config.maxActiveLoans }),
);

// Student requests a book
router.post('/', async (req, res) => {
  required(req.body, ['book_id']);
  const id = await createRequest(req.user.id, Number(req.body.book_id));
  res.status(201).json(withFine(await getIssue(id)));
});

// Admin issues a book directly to a student (by student ID or email)
router.post('/direct', requireAdmin, async (req, res) => {
  required(req.body, ['student', 'book_id']);
  const key = String(req.body.student).trim();
  const { data: student } = await supabase
    .from('profiles').select('id')
    .or(`student_id.eq.${key.replace(/[,()]/g, '')},email.eq.${key.toLowerCase().replace(/[,()]/g, '')}`)
    .maybeSingle();
  if (!student) throw new HttpError(404, 'No student found with that ID or email');

  const id = await createRequest(student.id, Number(req.body.book_id));
  const { error } = await supabase.rpc('approve_issue', { p_issue_id: id, p_loan_days: config.loanDays });
  if (error) {
    await supabase.from('issues').delete().eq('id', id);
    check(error);
  }
  res.status(201).json(withFine(await getIssue(id)));
});

router.patch('/:id/approve', requireAdmin, async (req, res) => {
  const { error } = await supabase.rpc('approve_issue', { p_issue_id: Number(req.params.id), p_loan_days: config.loanDays });
  check(error);
  res.json(withFine(await getIssue(req.params.id)));
});

router.patch('/:id/reject', requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('issues').update({ status: 'rejected', note: req.body.note || 'Rejected by librarian' })
    .eq('id', req.params.id).eq('status', 'requested').select('id');
  check(error);
  if (!data.length) throw new HttpError(400, 'Only pending requests can be rejected');
  res.json(withFine(await getIssue(req.params.id)));
});

// Student cancels their own pending request
router.patch('/:id/cancel', async (req, res) => {
  const issue = await getIssue(req.params.id);
  if (issue.user_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(403, 'Not your request');
  if (issue.status !== 'requested') throw new HttpError(400, 'Only pending requests can be cancelled');
  const { error } = await supabase.from('issues').update({ status: 'rejected', note: 'Cancelled by student' }).eq('id', issue.id);
  check(error);
  res.json(withFine(await getIssue(issue.id)));
});

router.patch('/:id/return', async (req, res) => {
  const issue = await getIssue(req.params.id);
  if (issue.user_id !== req.user.id && req.user.role !== 'admin') throw new HttpError(403, 'Not your loan');
  const { error } = await supabase.rpc('return_issue', { p_issue_id: issue.id, p_fine_per_day: config.finePerDay });
  check(error);
  res.json(withFine(await getIssue(issue.id)));
});

router.patch('/:id/pay-fine', requireAdmin, async (req, res) => {
  const issue = await getIssue(req.params.id);
  if (issue.status !== 'returned') throw new HttpError(400, 'Return the book first; the fine is finalised on return');
  if (Number(issue.fine_amount) <= 0) throw new HttpError(400, 'There is no fine on this record');
  const { error } = await supabase.from('issues').update({ fine_paid: true }).eq('id', issue.id);
  check(error);
  res.json(withFine(await getIssue(issue.id)));
});

export default router;
