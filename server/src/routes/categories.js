import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { HttpError, check, required } from '../utils/http.js';

const router = Router();
const pick = ({ name, description, icon, color }) => ({ name, description, icon, color });

router.get('/', async (_req, res) => {
  const { data, error } = await supabase
    .from('categories').select('*, books(count)').order('name');
  check(error);
  res.json(data.map(({ books, ...c }) => ({ ...c, book_count: books?.[0]?.count ?? 0 })));
});

router.post('/', requireAuth, requireAdmin, async (req, res) => {
  required(req.body, ['name']);
  const { data, error } = await supabase.from('categories').insert(pick(req.body)).select().single();
  check(error);
  res.status(201).json(data);
});

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { data, error } = await supabase.from('categories').update(pick(req.body)).eq('id', req.params.id).select().single();
  check(error);
  if (!data) throw new HttpError(404, 'Category not found');
  res.json(data);
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { error } = await supabase.from('categories').delete().eq('id', req.params.id);
  check(error);
  res.status(204).end();
});

export default router;
