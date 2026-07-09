import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import PipelineRail from '../components/PipelineRail';
import ConfirmModal from '../components/ConfirmModal';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await api.get('/dashboard/summary');
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleReset() {
    setResetBusy(true);
    try {
      await api.post('/dashboard/reset');
      await load();
      setResetOpen(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <div className="page-subtitle">Welcome back, {user?.name?.split(' ')[0]}. Here's where things stand today.</div>
        </div>
        {user?.role === 'ADMIN' && (
          <div className="page-actions">
            <button className="btn btn-danger" onClick={() => setResetOpen(true)}>
              Reset all data
            </button>
          </div>
        )}
      </div>

      <PipelineRail activeKey={null} />

      {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}

      {loading ? (
        <div className="loading-state">Loading summary…</div>
      ) : (
        <>
          <div className="stat-grid">
            {summary.trackers.map((t) => (
              <Link key={t.trackerKey} to={`/trackers/${t.trackerKey}`} className="card stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="stat-value">{t.rowCount}</div>
                <div className="stat-label">{t.name}</div>
              </Link>
            ))}
            <Link to="/clients" className="card stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="stat-value">{summary.clientCount}</div>
              <div className="stat-label">Clients</div>
            </Link>
            <Link to="/clients" className="card stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="stat-value">{summary.totalSubmissions}</div>
              <div className="stat-label">Client submissions</div>
            </Link>
          </div>
        </>
      )}

      {resetOpen && (
        <ConfirmModal
          title="Reset all tracker and client data?"
          message="This permanently deletes every tracker row, client, and client submission. User accounts are kept. This can't be undone."
          confirmLabel="Reset data"
          danger
          busy={resetBusy}
          onCancel={() => setResetOpen(false)}
          onConfirm={handleReset}
        />
      )}
    </div>
  );
}
