import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import ConfirmModal from '../components/ConfirmModal';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await api.get('/clients');
      setClients(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    setBusy(true);
    try {
      await api.delete(`/clients/${pendingDelete.id}`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Client Submissions</h1>
          <div className="page-subtitle">{clients.length} client{clients.length === 1 ? '' : 's'} on file</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setAddOpen(true)}>
            + Add client
          </button>
        </div>
      </div>

      {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <div className="loading-state">Loading clients…</div>
      ) : clients.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-title">No clients yet</div>
          <div>Add a client to start tracking submissions for them.</div>
        </div>
      ) : (
        <div className="client-grid">
          {clients.map((c) => (
            <div key={c.id} className="card client-card" style={{ position: 'relative' }}>
              <Link to={`/clients/${c.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="client-card-name">{c.name}</div>
                {c.info?.contactPerson && <div className="text-muted" style={{ fontSize: 12.5, marginTop: -6 }}>{c.info.contactPerson}</div>}
              </Link>
              <div className="client-card-stats">
                <div>
                  <div className="client-stat-value">{c.stats.submitted}</div>
                  <div className="client-stat-label">Submitted</div>
                </div>
                <div>
                  <div className="client-stat-value">{c.stats.selected}</div>
                  <div className="client-stat-label">Selected</div>
                </div>
                <div>
                  <div className="client-stat-value">{c.stats.joined}</div>
                  <div className="client-stat-label">Joined</div>
                </div>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                style={{ position: 'absolute', top: 10, right: 10, color: 'var(--danger)' }}
                onClick={() => setPendingDelete(c)}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {addOpen && (
        <AddClientModal
          onCancel={() => setAddOpen(false)}
          onCreated={async () => {
            setAddOpen(false);
            await load();
          }}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title={`Delete "${pendingDelete.name}"?`}
          message="This removes the client and all of their submission rows. This can't be undone."
          confirmLabel="Delete client"
          danger
          busy={busy}
          onCancel={() => setPendingDelete(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

function AddClientModal({ onCancel, onCreated }) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Client name is required');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.post('/clients', { name, contactPerson, phone, email });
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Add client</h3>
        <p className="modal-sub">You can add contact details now or later.</p>
        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="field">
            <label>Client name</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="e.g. Northwind Traders" />
          </div>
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
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Adding…' : 'Add client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
