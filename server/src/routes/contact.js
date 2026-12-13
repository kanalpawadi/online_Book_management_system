import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { HttpError, check, required } from '../utils/http.js';

const router = Router();

router.post('/', async (req, res) => {
  required(req.body, ['name', 'email', 'message']);
  const { name, email, subject, message } = req.body;
  if (String(message).length > 5000) throw new HttpError(400, 'Message is too long');
  const { error } = await supabase.from('contact_messages').insert({
    name: String(name).slice(0, 120), email: String(email).slice(0, 200),
    subject: subject ? String(subject).slice(0, 200) : null, message,
  });
  check(error);
  res.status(201).json({ message: 'Thanks! We will get back to you soon.' });
});

router.get('/', requireAuth, requireAdmin, async (_req, res) => {
  const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
  check(error);
  res.json(data);
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { error } = await supabase.from('contact_messages').delete().eq('id', req.params.id);
  check(error);
  res.status(204).end();
});

export default router;
