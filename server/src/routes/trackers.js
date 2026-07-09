import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { makeGridOps } from '../utils/gridOps.js';
import { TRACKER_KEYS } from '../db/seedTrackers.js';

const router = Router();
router.use(requireAuth);

function getConfig(trackerKey) {
  return db.prepare('SELECT * FROM tracker_configs WHERE tracker_key = ?').get(trackerKey);
}

function requireValidTracker(req, res, next) {
  if (!TRACKER_KEYS.includes(req.params.key)) {
    return res.status(404).json({ error: 'Unknown tracker' });
  }
  req.trackerConfig = getConfig(req.params.key);
  if (!req.trackerConfig) {
    return res.status(404).json({ error: 'Tracker config not found' });
  }
  req.gridOps = makeGridOps({
    getColumns: () => JSON.parse(req.trackerConfig.columns),
    setColumns: (cols) => {
      db.prepare('UPDATE tracker_configs SET columns = ? WHERE tracker_key = ?').run(
        JSON.stringify(cols),
        req.params.key
      );
    },
    rowTable: 'tracker_rows',
    ownerColumn: 'tracker_key',
    ownerId: req.params.key,
  });
  next();
}

// GET /api/trackers - list all tracker configs (with row counts)
router.get('/', (req, res) => {
  const configs = db.prepare('SELECT * FROM tracker_configs').all();
  const counts = db
    .prepare('SELECT tracker_key, COUNT(*) as count FROM tracker_rows GROUP BY tracker_key')
    .all();
  const countMap = Object.fromEntries(counts.map((c) => [c.tracker_key, c.count]));

  const ordered = TRACKER_KEYS.map((key) => {
    const cfg = configs.find((c) => c.tracker_key === key);
    return {
      trackerKey: key,
      name: cfg.name,
      columns: JSON.parse(cfg.columns),
      rowCount: countMap[key] || 0,
    };
  });
  res.json(ordered);
});

router.use('/:key', requireValidTracker);

// GET /api/trackers/:key/rows
router.get('/:key/rows', (req, res) => {
  res.json({
    columns: JSON.parse(req.trackerConfig.columns),
    rows: req.gridOps.listRows(),
  });
});

// POST /api/trackers/:key/rows
router.post('/:key/rows', (req, res) => {
  const row = req.gridOps.addRow({
    data: req.body?.data || {},
    userId: req.user.id,
    userName: req.user.name,
  });
  res.status(201).json({ ...row, data: JSON.parse(row.data) });
});

// PATCH /api/trackers/:key/rows/:id
router.patch('/:key/rows/:id', (req, res) => {
  const row = req.gridOps.updateRow(Number(req.params.id), req.body?.data || {});
  if (!row) return res.status(404).json({ error: 'Row not found' });
  res.json({ ...row, data: JSON.parse(row.data) });
});

// DELETE /api/trackers/:key/rows/:id
router.delete('/:key/rows/:id', (req, res) => {
  const ok = req.gridOps.deleteRow(Number(req.params.id));
  if (!ok) return res.status(404).json({ error: 'Row not found' });
  res.json({ ok: true });
});

// POST /api/trackers/:key/columns  { label, type, options }
router.post('/:key/columns', (req, res) => {
  const { label, type, options } = req.body || {};
  if (!label || !label.trim()) return res.status(400).json({ error: 'Column label is required' });
  const col = req.gridOps.addColumn(label, type || 'text', options);
  res.status(201).json(col);
});

// PATCH /api/trackers/:key/columns/:colKey  { label, options }
router.patch('/:key/columns/:colKey', (req, res) => {
  const col = req.gridOps.renameColumn(req.params.colKey, req.body?.label, req.body?.options);
  if (!col) return res.status(404).json({ error: 'Column not found' });
  res.json(col);
});

// DELETE /api/trackers/:key/columns/:colKey
router.delete('/:key/columns/:colKey', (req, res) => {
  const ok = req.gridOps.deleteColumn(req.params.colKey);
  if (!ok) return res.status(404).json({ error: 'Column not found' });
  res.json({ ok: true });
});

// GET /api/trackers/:key/export
router.get('/:key/export', (req, res) => {
  const csv = req.gridOps.exportCsv();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${req.params.key}.csv"`);
  res.send(csv);
});

// POST /api/trackers/:key/import  { csv, mode: 'replace'|'append' }
router.post('/:key/import', (req, res) => {
  const { csv, mode } = req.body || {};
  if (typeof csv !== 'string' || !csv.trim()) {
    return res.status(400).json({ error: 'CSV content is required' });
  }
  if (!['replace', 'append'].includes(mode)) {
    return res.status(400).json({ error: 'mode must be "replace" or "append"' });
  }
  try {
    const result = req.gridOps.importCsv(csv, mode, req.user.id, req.user.name);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Import failed, no changes were made', detail: err.message });
  }
});

export default router;
