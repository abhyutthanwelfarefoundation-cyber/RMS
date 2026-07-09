import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import DataGrid from '../components/DataGrid';
import PipelineRail from '../components/PipelineRail';
import { TRACKERS } from '../components/Sidebar';
import { downloadCsv } from '../lib/download';

export default function TrackerPage() {
  const { key } = useParams();
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const meta = TRACKERS.find((t) => t.key === key);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.get(`/trackers/${key}/rows`);
      setColumns(data.columns);
      setRows(data.rows);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  async function handleAddRow() {
    const row = await api.post(`/trackers/${key}/rows`, { data: {} });
    setRows((r) => [...r, row]);
  }

  async function handleUpdateCell(rowId, field, value) {
    const updated = await api.patch(`/trackers/${key}/rows/${rowId}`, { data: { [field]: value } });
    setRows((r) => r.map((row) => (row.id === rowId ? updated : row)));
  }

  async function handleDeleteRow(rowId) {
    await api.delete(`/trackers/${key}/rows/${rowId}`);
    setRows((r) => r.filter((row) => row.id !== rowId));
  }

  async function handleAddColumn(payload) {
    await api.post(`/trackers/${key}/columns`, payload);
    await load();
  }

  async function handleRenameColumn(colKey, payload) {
    await api.patch(`/trackers/${key}/columns/${colKey}`, payload);
    await load();
  }

  async function handleDeleteColumn(colKey) {
    await api.delete(`/trackers/${key}/columns/${colKey}`);
    await load();
  }

  async function handleExport() {
    await downloadCsv(`/api/trackers/${key}/export`, `${key}.csv`);
  }

  async function handleImport(csv, mode) {
    const result = await api.post(`/trackers/${key}/import`, { csv, mode });
    await load();
    return result;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{meta?.name || 'Tracker'}</h1>
          <div className="page-subtitle">{rows.length} row{rows.length === 1 ? '' : 's'}</div>
        </div>
      </div>

      <PipelineRail activeKey={key} />

      {error && <div className="auth-error" style={{ marginBottom: 16 }}>{error}</div>}

      <DataGrid
        columns={columns}
        rows={rows}
        loading={loading}
        emptyTitle="No entries yet"
        emptyBody="Add a row to start tracking candidates here."
        onAddRow={handleAddRow}
        onUpdateCell={handleUpdateCell}
        onDeleteRow={handleDeleteRow}
        onAddColumn={handleAddColumn}
        onRenameColumn={handleRenameColumn}
        onDeleteColumn={handleDeleteColumn}
        onExport={handleExport}
        onImport={handleImport}
      />
    </div>
  );
}
