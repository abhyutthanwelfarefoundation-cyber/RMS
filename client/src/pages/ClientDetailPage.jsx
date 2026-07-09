import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import DataGrid from '../components/DataGrid';
import { downloadCsv } from '../lib/download';

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingInfo, setEditingInfo] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [clientData, rowsData] = await Promise.all([
        api.get(`/clients/${id}`),
        api.get(`/clients/${id}/rows`),
      ]);
      setClient(clientData);
      setColumns(rowsData.columns);
      setRows(rowsData.rows);
    } catch (err) {
      setError(err.message);
      if (err.status === 404) navigate('/clients');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAddRow() {
    const row = await api.post(`/clients/${id}/rows`, { data: {} });
    setRows((r) => [...r, row]);
  }

  async function handleUpdateCell(rowId, field, value) {
    const updated = await api.patch(`/clients/${id}/rows/${rowId}`, { data: { [field]: value } });
    setRows((r) => r.map((row) => (row.id === rowId ? updated : row)));
  }

  async function handleDeleteRow(rowId) {
    await api.delete(`/clients/${id}/rows/${rowId}`);
    setRows((r) => r.filter((row) => row.id !== rowId));
  }

  async function handleAddColumn(payload) {
    await api.post(`/clients/${id}/columns`, payload);
    await load();
  }

  async function handleRenameColumn(colKey, payload) {
    await api.patch(`/clients/${id}/columns/${colKey}`, payload);
    await load();
  }

  async function handleDeleteColumn(colKey) {
    await api.delete(`/clients/${id}/columns/${colKey}`);
    await load();
  }

  async function handleExport() {
    await downloadCsv(`/api/clients/${id}/export`, `${client?.name || 'client'}.csv`);
  }

  async function handleImport(csv, mode) {
    const result = await api.post(`/clients/${id}/import`, { csv, mode });
    await load();
    return result;
  }

  if (loading && !client) {
    return <div className="loading-state">Loading client…</div>;
  }
  if (!client) return null;

  return (
    <div>
      <div style={{ marginBottom: 4 }}>
        <Link to="/clients" className="text-muted" style={{ fontSize: 13, textDecoration: 'none' }}>
          ← Client Submissions
        </Link>
      </div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{client.name}</h1>
          <div className="page-subtitle">{rows.length} candidate{rows.length === 1 ? '' : 's'} submitted</div>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={() => setEditingInfo(true)}>
            Edit contact info
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: '16px 20px', marginBottom: 22, display: 'flex', gap: 32, flexWrap: 'wrap' }}>
        <InfoItem label="Contact person" value={client.info.contactPerson} />
        <InfoItem label="Phone" value={client.info.phone} />
        <InfoItem label="Email" value={client.info.email} />
        <InfoItem label="Notes" value={client.info.notes} />
      </div>

      {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}

      <DataGrid
        columns={columns}
        rows={rows}
        loading={loading}
        emptyTitle="No candidates submitted yet"
        emptyBody="Add a row to start tracking candidates for this client."
        onAddRow={handleAddRow}
        onUpdateCell={handleUpdateCell}
        onDeleteRow={handleDeleteRow}
        onAddColumn={handleAddColumn}
        onRenameColumn={handleRenameColumn}
        onDeleteColumn={handleDeleteColumn}
        onExport={handleExport}
        onImport={handleImport}
      />

      {editingInfo && (
        <EditInfoModal
          client={client}
          onCancel={() => setEditingInfo(false)}
          onSaved={async () => {
            setEditingInfo(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div>
      <div className="stat-label" style={{ marginBottom: 2 }}>
        {label}
      </div>
      <div style={{ fontSize: 13.5 }}>{value || <span className="text-muted">Not set</span>}</div>
    </div>
  );
}

function EditInfoModal({ client, onCancel, onSaved }) {
  const [contactPerson, setContactPerson] = useState(client.info.contactPerson || '');
  const [phone, setPhone] = useState(client.info.phone || '');
  const [email, setEmail] = useState(client.info.email || '');
  const [notes, setNotes] = useState(client.info.notes || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.patch(`/clients/${client.id}`, { contactPerson, phone, email, notes });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit contact info</h3>
        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="field">
            <label>Contact person</label>
            <input className="input" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
          </div>
          <div className="field">
            <label>Phone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label>Notes</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
