import { useEffect, useRef, useState } from 'react';
import ColumnModal from './ColumnModal';
import ImportModal from './ImportModal';
import ConfirmModal from './ConfirmModal';

export default function DataGrid({
  columns,
  rows,
  loading,
  emptyTitle = 'No rows yet',
  emptyBody = 'Add your first row to get started.',
  onAddRow,
  onUpdateCell,
  onDeleteRow,
  onAddColumn,
  onRenameColumn,
  onDeleteColumn,
  onExport,
  onImport,
}) {
  const [openMenuKey, setOpenMenuKey] = useState(null);
  const [columnModal, setColumnModal] = useState(null); // { mode, initial }
  const [importOpen, setImportOpen] = useState(false);
  const [pendingDeleteRow, setPendingDeleteRow] = useState(null);
  const [pendingDeleteColumn, setPendingDeleteColumn] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuKey(null);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div>
      <div className="grid-toolbar">
        <div className="grid-toolbar-actions">
          <button className="btn btn-primary btn-sm" onClick={onAddRow}>
            + Add row
          </button>
          <button className="btn btn-sm" onClick={() => setColumnModal({ mode: 'add' })}>
            + Add column
          </button>
        </div>
        <div className="grid-toolbar-actions">
          <button className="btn btn-sm" onClick={() => setImportOpen(true)}>
            Import CSV
          </button>
          <button className="btn btn-sm" onClick={onExport}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid-wrap">
        {loading ? (
          <div className="loading-state">Loading rows…</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">{emptyTitle}</div>
            <div>{emptyBody}</div>
          </div>
        ) : (
          <table className="grid">
            <thead>
              <tr>
                <th className="row-num" style={{ position: 'sticky', left: 0 }}>
                  #
                </th>
                {columns.map((col) => (
                  <th key={col.key}>
                    <div className="th-inner">
                      <span>{col.label}</span>
                      <button
                        className="th-col-menu-btn"
                        onClick={() => setOpenMenuKey(openMenuKey === col.key ? null : col.key)}
                      >
                        ⋮
                      </button>
                      {openMenuKey === col.key && (
                        <div
                          ref={menuRef}
                          className="card"
                          style={{
                            position: 'absolute',
                            marginTop: 28,
                            zIndex: 10,
                            minWidth: 140,
                            padding: 6,
                          }}
                        >
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ width: '100%', justifyContent: 'flex-start' }}
                            onClick={() => {
                              setColumnModal({ mode: 'rename', initial: col });
                              setOpenMenuKey(null);
                            }}
                          >
                            Rename
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)' }}
                            onClick={() => {
                              setPendingDeleteColumn(col);
                              setOpenMenuKey(null);
                            }}
                          >
                            Delete column
                          </button>
                        </div>
                      )}
                    </div>
                  </th>
                ))}
                <th className="row-meta">Added by</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id}>
                  <td className="row-num">{idx + 1}</td>
                  {columns.map((col) => (
                    <td key={col.key}>
                      <Cell
                        column={col}
                        value={row.data[col.key]}
                        onCommit={(value) => onUpdateCell(row.id, col.key, value)}
                      />
                    </td>
                  ))}
                  <td className="row-meta">
                    {row.created_by_name || '—'}
                    <br />
                    <span className="text-muted">{formatDate(row.created_at)}</span>
                  </td>
                  <td className="row-actions">
                    <button className="icon-btn" title="Delete row" onClick={() => setPendingDeleteRow(row)}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {columnModal && (
        <ColumnModal
          mode={columnModal.mode}
          initial={columnModal.initial}
          onCancel={() => setColumnModal(null)}
          onSave={async (payload) => {
            if (columnModal.mode === 'add') {
              await onAddColumn(payload);
            } else {
              await onRenameColumn(columnModal.initial.key, payload);
            }
            setColumnModal(null);
          }}
        />
      )}

      {importOpen && (
        <ImportModal onCancel={() => setImportOpen(false)} onImport={(text, mode) => onImport(text, mode)} />
      )}

      {pendingDeleteRow && (
        <ConfirmModal
          title="Delete this row?"
          message="This can't be undone."
          confirmLabel="Delete row"
          danger
          busy={busyAction}
          onCancel={() => setPendingDeleteRow(null)}
          onConfirm={async () => {
            setBusyAction(true);
            await onDeleteRow(pendingDeleteRow.id);
            setBusyAction(false);
            setPendingDeleteRow(null);
          }}
        />
      )}

      {pendingDeleteColumn && (
        <ConfirmModal
          title={`Delete "${pendingDeleteColumn.label}"?`}
          message="This removes the column and its data from every row. This can't be undone."
          confirmLabel="Delete column"
          danger
          busy={busyAction}
          onCancel={() => setPendingDeleteColumn(null)}
          onConfirm={async () => {
            setBusyAction(true);
            await onDeleteColumn(pendingDeleteColumn.key);
            setBusyAction(false);
            setPendingDeleteColumn(null);
          }}
        />
      )}
    </div>
  );
}

function Cell({ column, value, onCommit }) {
  if (column.type === 'select') {
    return (
      <select className="cell-input" value={value || ''} onChange={(e) => onCommit(e.target.value)}>
        <option value=""></option>
        {(column.options || []).map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  return (
    <EditableInput type={column.type === 'date' ? 'date' : 'text'} value={value} onCommit={onCommit} />
  );
}

function EditableInput({ type, value, onCommit }) {
  const [local, setLocal] = useState(value ?? '');

  useEffect(() => {
    setLocal(value ?? '');
  }, [value]);

  return (
    <input
      className="cell-input"
      type={type}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        if (local !== (value ?? '')) onCommit(local);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.target.blur();
      }}
    />
  );
}

function formatDate(iso) {
  if (!iso) return '';
  // SQLite datetime('now') gives "YYYY-MM-DD HH:MM:SS" (UTC)
  const d = new Date(iso.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
