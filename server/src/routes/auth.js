import { Router } from 'express';
import { supabase } from '../supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, check, required } from '../utils/http.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Create a student account (email is auto-confirmed so they can log in immediately).
router.post('/register', async (req, res) => {
  const { full_name, email, password, student_id, phone, department } = req.body;
  required(req.body, ['full_name', 'email', 'password', 'student_id']);
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address');
  if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');

  const { data: existing } = await supabase
    .from('profiles').select('id').eq('student_id', student_id.trim()).maybeSingle();
  if (existing) throw new HttpError(409, 'That student ID is already registered');

  const { data, error } = await supabase.auth.admin.createUser({
    email: email.trim().toLowerCase(),
    password,
    email_confirm: true,
    user_metadata: {
      full_name: full_name.trim(),
      student_id: student_id.trim(),
      phone: phone?.trim() || '',
      department: department?.trim() || '',
    },
  });
  if (error) {
    const dup = /already|registered|exists/i.test(error.message);
    throw new HttpError(dup ? 409 : 400, dup ? 'An account with this email already exists' : error.message);
  }
  res.status(201).json({ message: 'Account created', id: data.user.id });
});

router.get('/me', requireAuth, (req, res) => res.json(req.user));

router.put('/me', requireAuth, async (req, res) => {
  const allowed = ['full_name', 'phone', 'department', 'avatar_url'];
  const patch = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', req.user.id).select().single();
  check(error);
  res.json(data);
});

export default router;
