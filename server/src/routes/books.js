import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { HttpError, check, cleanSearch, required } from '../utils/http.js';

const router = Router();
const SELECT = '*, category:categories(id, name, color, icon)';

function bookFields(body) {
  const f = {};
  for (const k of ['title', 'author', 'isbn', 'publisher', 'description', 'cover_url', 'shelf']) {
    if (body[k] !== undefined) f[k] = body[k] === '' ? null : String(body[k]).trim();
  }
  if (body.category_id !== undefined) f.category_id = body.category_id ? Number(body.category_id) : null;
  if (body.published_year !== undefined) f.published_year = body.published_year ? Number(body.published_year) : null;
  return f;
}

// GET /api/books?search=&category=&available=true&sort=newest&page=1&limit=12
router.get('/', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));
  const search = cleanSearch(req.query.search);

  let q = supabase.from('books').select(SELECT, { count: 'exact' });
  if (search) q = q.or(`title.ilike.%${search}%,author.ilike.%${search}%,isbn.ilike.%${search}%`);
  if (req.query.category) q = q.eq('category_id', Number(req.query.category));
  if (req.query.available === 'true') q = q.gt('available_copies', 0);
  q = req.query.sort === 'newest' ? q.order('created_at', { ascending: false }) : q.order('title');

  const { data, count, error } = await q.range((page - 1) * limit, page * limit - 1);
  check(error);
  res.json({ data, total: count, page, limit, pages: Math.max(1, Math.ceil(count / limit)) });
});

router.get('/:id', async (req, res) => {
  const { data, error } = await supabase.from('books').select(SELECT).eq('id', req.params.id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Book not found');
  res.json(data);
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  required(req.body, ['title', 'author']);
  const total = Math.max(0, Number(req.body.total_copies) || 1);
  const { data, error } = await supabase
    .from('books')
    .insert({ ...bookFields(req.body), total_copies: total, available_copies: total })
    .select(SELECT).single();
  check(error);
  res.status(201).json(data);
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { data: current, error: e1 } = await supabase.from('books').select('*').eq('id', req.params.id).maybeSingle();
  check(e1);
  if (!current) throw new HttpError(404, 'Book not found');

  const patch = bookFields(req.body);
  if (req.body.total_copies !== undefined) {
    const total = Math.max(0, Number(req.body.total_copies));
    const available = current.available_copies + (total - current.total_copies);
    if (available < 0) {
      throw new HttpError(400, `${current.total_copies - current.available_copies} copies are on loan; total cannot go below that`);
    }
    patch.total_copies = total;
    patch.available_copies = available;
  }
  const { data, error } = await supabase.from('books').update(patch).eq('id', req.params.id).select(SELECT).single();
  check(error);
  res.json(data);
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { count } = await supabase
    .from('issues').select('id', { count: 'exact', head: true })
    .eq('book_id', req.params.id).in('status', ['requested', 'issued']);
  if (count > 0) throw new HttpError(400, 'This book has active requests or loans and cannot be deleted');
  const { error } = await supabase.from('books').delete().eq('id', req.params.id);
  check(error);
  res.status(204).end();
});

export default router;
