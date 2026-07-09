import { Router } from 'express';
import { db } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { makeGridOps } from '../utils/gridOps.js';

const router = Router();
router.use(requireAuth);

const DEFAULT_CLIENT_COLUMNS = [
  { key: 'candidate', label: 'Candidate', type: 'text' },
  { key: 'contact', label: 'Contact', type: 'text' },
  { key: 'positionApplied', label: 'Position Applied', type: 'text' },
  { key: 'source', label: 'Source', type: 'text' },
  {
    key: 'resumeStatus',
    label: 'Resume Status',
    type: 'select',
    options: ['Submitted', 'Shortlisted', 'Rejected'],
  },
  {
    key: 'interviewStatus',
    label: 'Interview Status',
    type: 'select',
    options: ['Scheduled', 'In Progress', 'Selected', 'Rejected'],
  },
  {
    key: 'offerStatus',
    label: 'Offer Status',
    type: 'select',
    options: ['Pending', 'Offered', 'Selected', 'Declined'],
  },
  {
    key: 'joiningStatus',
    label: 'Joining Status',
    type: 'select',
    options: ['Pending', 'Joined', 'Declined'],
  },
  { key: 'remark', label: 'Remark', type: 'text' },
];

function clientStats(clientId) {
  const rows = db.prepare('SELECT data FROM client_rows WHERE client_id = ?').all(clientId);
  let submitted = 0;
  let selected = 0;
  let joined = 0;
  for (const r of rows) {
    const data = JSON.parse(r.data);
    submitted += 1;
    if (data.offerStatus === 'Selected' || data.interviewStatus === 'Selected') selected += 1;
    if (data.joiningStatus === 'Joined') joined += 1;
  }
  return { submitted, selected, joined };
}

// GET /api/clients
router.get('/', (req, res) => {
  const clients = db.prepare('SELECT * FROM clients ORDER BY name ASC').all();
  res.json(
    clients.map((c) => ({
      id: c.id,
      name: c.name,
      info: JSON.parse(c.info),
      createdAt: c.created_at,
      stats: clientStats(c.id),
    }))
  );
});

// POST /api/clients
router.post('/', (req, res) => {
  const { name, contactPerson, phone, email, notes } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: 'Client name is required' });

  const existing = db.prepare('SELECT id FROM clients WHERE name = ?').get(name.trim());
  if (existing) return res.status(409).json({ error: 'A client with this name already exists' });

  const info = JSON.stringify({ contactPerson: contactPerson || '', phone: phone || '', email: email || '', notes: notes || '' });
  const result = db
    .prepare('INSERT INTO clients (name, info, columns) VALUES (?, ?, ?)')
    .run(name.trim(), info, JSON.stringify(DEFAULT_CLIENT_COLUMNS));

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    name: name.trim(),
    info: JSON.parse(info),
    stats: { submitted: 0, selected: 0, joined: 0 },
  });
});

function requireClient(req, res, next) {
  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(Number(req.params.id));
  if (!client) return res.status(404).json({ error: 'Client not found' });
  req.client = client;
  req.gridOps = makeGridOps({
    getColumns: () => JSON.parse(req.client.columns),
    setColumns: (cols) => {
      db.prepare('UPDATE clients SET columns = ? WHERE id = ?').run(JSON.stringify(cols), client.id);
    },
    rowTable: 'client_rows',
    ownerColumn: 'client_id',
    ownerId: client.id,
  });
  next();
}

router.use('/:id', requireClient);

// GET /api/clients/:id
router.get('/:id', (req, res) => {
  res.json({
    id: req.client.id,
    name: req.client.name,
    info: JSON.parse(req.client.info),
    columns: JSON.parse(req.client.columns),
    stats: clientStats(req.client.id),
  });
});

// PATCH /api/clients/:id - update contact info
router.patch('/:id', (req, res) => {
  const current = JSON.parse(req.client.info);
  const { contactPerson, phone, email, notes } = req.body || {};
  const updated = {
    contactPerson: contactPerson !== undefined ? contactPerson : current.contactPerson,
    phone: phone !== undefined ? phone : current.phone,
    email: email !== undefined ? email : current.email,
    notes: notes !== undefined ? notes : current.notes,
  };
  db.prepare('UPDATE clients SET info = ? WHERE id = ?').run(JSON.stringify(updated), req.client.id);
  res.json({ id: req.client.id, name: req.client.name, info: updated });
});

// DELETE /api/clients/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM clients WHERE id = ?').run(req.client.id);
  res.json({ ok: true });
});

// GET /api/clients/:id/rows
router.get('/:id/rows', (req, res) => {
  res.json({
    columns: JSON.parse(req.client.columns),
    rows: req.gridOps.listRows(),
  });
});

// POST /api/clients/:id/rows
router.post('/:id/rows', (req, res) => {
  const row = req.gridOps.addRow({ data: req.body?.data || {}, userId: req.user.id, userName: req.user.name });
  res.status(201).json({ ...row, data: JSON.parse(row.data) });
});

// PATCH /api/clients/:id/rows/:rowId
router.patch('/:id/rows/:rowId', (req, res) => {
  const row = req.gridOps.updateRow(Number(req.params.rowId), req.body?.data || {});
  if (!row) return res.status(404).json({ error: 'Row not found' });
  res.json({ ...row, data: JSON.parse(row.data) });
});

// DELETE /api/clients/:id/rows/:rowId
router.delete('/:id/rows/:rowId', (req, res) => {
  const ok = req.gridOps.deleteRow(Number(req.params.rowId));
  if (!ok) return res.status(404).json({ error: 'Row not found' });
  res.json({ ok: true });
});

// POST /api/clients/:id/columns
router.post('/:id/columns', (req, res) => {
  const { label, type, options } = req.body || {};
  if (!label || !label.trim()) return res.status(400).json({ error: 'Column label is required' });
  const col = req.gridOps.addColumn(label, type || 'text', options);
  res.status(201).json(col);
});

// PATCH /api/clients/:id/columns/:colKey
router.patch('/:id/columns/:colKey', (req, res) => {
  const col = req.gridOps.renameColumn(req.params.colKey, req.body?.label, req.body?.options);
  if (!col) return res.status(404).json({ error: 'Column not found' });
  res.json(col);
});

// DELETE /api/clients/:id/columns/:colKey
router.delete('/:id/columns/:colKey', (req, res) => {
  const ok = req.gridOps.deleteColumn(req.params.colKey);
  if (!ok) return res.status(404).json({ error: 'Column not found' });
  res.json({ ok: true });
});

// GET /api/clients/:id/export
router.get('/:id/export', (req, res) => {
  const csv = req.gridOps.exportCsv();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${req.client.name.replace(/[^a-z0-9]/gi, '_')}.csv"`);
  res.send(csv);
});

// POST /api/clients/:id/import
router.post('/:id/import', (req, res) => {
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
