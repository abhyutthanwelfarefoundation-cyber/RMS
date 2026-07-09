import { useState } from 'react';

export default function ImportModal({ onImport, onCancel }) {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('append');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError('Please choose a CSV file');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const text = await file.text();
      const res = await onImport(text, mode);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Import CSV</h3>
        <p className="modal-sub">Matches columns by header name. Unknown columns are ignored.</p>
        {result ? (
          <>
            <div className="auth-error" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
              Imported {result.imported} row{result.imported === 1 ? '' : 's'} successfully.
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={onCancel}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form className="modal-form" onSubmit={handleSubmit}>
            {error && <div className="auth-error">{error}</div>}
            <div className="field">
              <label>CSV file</label>
              <input
                className="input"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <div className="field">
              <label>Import mode</label>
              <div className="radio-row">
                <label className="radio-option">
                  <input type="radio" name="mode" value="append" checked={mode === 'append'} onChange={() => setMode('append')} />
                  Append to existing rows
                </label>
                <label className="radio-option">
                  <input type="radio" name="mode" value="replace" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                  Replace all rows
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={onCancel} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Importing…' : 'Import'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
