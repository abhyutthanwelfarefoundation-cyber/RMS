import { useState } from 'react';

export default function ColumnModal({ mode, initial, onSave, onCancel }) {
  const [label, setLabel] = useState(initial?.label || '');
  const [type, setType] = useState(initial?.type || 'text');
  const [optionsText, setOptionsText] = useState((initial?.options || []).join(', '));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isNew = mode === 'add';

  async function handleSubmit(e) {
    e.preventDefault();
    if (!label.trim()) {
      setError('Please enter a column label');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const options = type === 'select' ? optionsText.split(',').map((o) => o.trim()).filter(Boolean) : undefined;
      await onSave({ label: label.trim(), type, options });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{isNew ? 'Add column' : 'Rename column'}</h3>
        <p className="modal-sub">
          {isNew ? 'New columns appear at the end of the grid.' : 'Updates the header shown across every row.'}
        </p>
        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <div className="field">
            <label>Column label</label>
            <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} autoFocus placeholder="e.g. Notice Period" />
          </div>
          {isNew && (
            <div className="field">
              <label>Field type</label>
              <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="text">Text</option>
                <option value="date">Date</option>
                <option value="select">Dropdown</option>
              </select>
            </div>
          )}
          {type === 'select' && (
            <div className="field">
              <label>Dropdown options (comma-separated)</label>
              <input
                className="input"
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                placeholder="e.g. Yes, No, Pending"
              />
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : isNew ? 'Add column' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
