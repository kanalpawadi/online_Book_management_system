import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { HttpError, check, cleanSearch } from '../utils/http.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/', async (req, res) => {
  let q = supabase.from('profiles').select('*, issues(status)').order('created_at', { ascending: false });
  const search = cleanSearch(req.query.search);
  if (search) q = q.or(`full_name.ilike.%${search}%,email.ilike.%${search}%,student_id.ilike.%${search}%`);
  if (req.query.role) q = q.eq('role', req.query.role);

  const { data, error } = await q;
  check(error);
  res.json(
    data.map(({ issues = [], ...u }) => ({
      ...u,
      active_loans: issues.filter((i) => i.status === 'issued').length,
      pending_requests: issues.filter((i) => i.status === 'requested').length,
      total_borrowed: issues.filter((i) => ['issued', 'returned'].includes(i.status)).length,
    })),
  );
});

router.patch('/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['student', 'admin'].includes(role)) throw new HttpError(400, 'Role must be student or admin');
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot change your own role');
  const { data, error } = await supabase.from('profiles').update({ role }).eq('id', req.params.id).select().single();
  check(error);
  res.json(data);
});

router.delete('/:id', async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, 'You cannot delete your own account');
  const { count } = await supabase
    .from('issues').select('id', { count: 'exact', head: true })
    .eq('user_id', req.params.id).eq('status', 'issued');
  if (count > 0) throw new HttpError(400, 'This student still has books on loan');
  const { error } = await supabase.auth.admin.deleteUser(req.params.id);
  check(error);
  res.status(204).end();
});

export default router;
