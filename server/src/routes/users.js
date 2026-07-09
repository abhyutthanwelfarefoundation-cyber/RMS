import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

// GET /api/users
router.get('/', (req, res) => {
  const users = db
    .prepare('SELECT id, name, email, role, active, created_at FROM users ORDER BY created_at ASC')
    .all();
  res.json(users);
});

// POST /api/users - create new user with temp password
router.post('/', (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Name, email, and an 8+ character password are required' });
  }
  if (!['ADMIN', 'RECRUITER'].includes(role)) {
    return res.status(400).json({ error: 'Role must be ADMIN or RECRUITER' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'A user with this email already exists' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role, active) VALUES (?, ?, ?, ?, 1)')
    .run(name.trim(), email.trim().toLowerCase(), hash, role);

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role,
    active: 1,
  });
});

// PATCH /api/users/:id - toggle active, change role
router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id && (req.body?.active === false || req.body?.active === 0)) {
    return res.status(400).json({ error: 'You cannot deactivate your own account' });
  }

  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  const active = req.body?.active !== undefined ? (req.body.active ? 1 : 0) : target.active;
  const role = req.body?.role && ['ADMIN', 'RECRUITER'].includes(req.body.role) ? req.body.role : target.role;

  db.prepare('UPDATE users SET active = ?, role = ? WHERE id = ?').run(active, role, id);
  res.json({ ...target, active, role });
});

// DELETE /api/users/:id
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

export default router;
