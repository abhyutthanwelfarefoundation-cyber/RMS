import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { TRACKER_KEYS } from '../db/seedTrackers.js';

const router = Router();
router.use(requireAuth);

// GET /api/dashboard/summary
router.get('/summary', (req, res) => {
  const configs = db.prepare('SELECT tracker_key, name FROM tracker_configs').all();
  const trackerCounts = db
    .prepare('SELECT tracker_key, COUNT(*) as count FROM tracker_rows GROUP BY tracker_key')
    .all();
  const countMap = Object.fromEntries(trackerCounts.map((c) => [c.tracker_key, c.count]));

  const trackers = TRACKER_KEYS.map((key) => {
    const cfg = configs.find((c) => c.tracker_key === key);
    return { trackerKey: key, name: cfg?.name || key, rowCount: countMap[key] || 0 };
  });

  const { clientCount } = db.prepare('SELECT COUNT(*) as clientCount FROM clients').get();
  const { totalSubmissions } = db.prepare('SELECT COUNT(*) as totalSubmissions FROM client_rows').get();

  res.json({ trackers, clientCount, totalSubmissions });
});

// POST /api/dashboard/reset - admin only, wipes tracker/client data but keeps user accounts
router.post('/reset', requireAdmin, (req, res) => {
  db.exec('BEGIN TRANSACTION');
  try {
    db.exec('DELETE FROM tracker_rows');
    db.exec('DELETE FROM client_rows');
    db.exec('DELETE FROM clients');
    db.exec('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: 'Reset failed', detail: err.message });
  }
});

export default router;
