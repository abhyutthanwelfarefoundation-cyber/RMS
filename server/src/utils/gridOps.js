import { db } from '../db/index.js';
import { slugifyKey, rowsToCsv, parseCsv } from './helpers.js';

// A "grid" is either a tracker (rows in tracker_rows, config in tracker_configs)
// or a client's submission grid (rows in client_rows, config in clients.columns).
// `ctx` describes how to read/write columns and rows for a given owner id.
export function makeGridOps({ getColumns, setColumns, rowTable, ownerColumn, ownerId }) {
  function listRows() {
    const rows = db
      .prepare(`SELECT * FROM ${rowTable} WHERE ${ownerColumn} = ? ORDER BY id ASC`)
      .all(ownerId);
    return rows.map((r) => ({ ...r, data: JSON.parse(r.data) }));
  }

  function addRow({ data, userId, userName }) {
    const columns = getColumns();
    const clean = {};
    for (const col of columns) {
      if (data && Object.prototype.hasOwnProperty.call(data, col.key)) {
        clean[col.key] = data[col.key];
      }
    }
    const result = db
      .prepare(
        `INSERT INTO ${rowTable} (${ownerColumn}, data, created_by_id, created_by_name) VALUES (?, ?, ?, ?)`
      )
      .run(ownerId, JSON.stringify(clean), userId, userName);
    return db.prepare(`SELECT * FROM ${rowTable} WHERE id = ?`).get(Number(result.lastInsertRowid));
  }

  function updateRow(rowId, patch) {
    const existing = db
      .prepare(`SELECT * FROM ${rowTable} WHERE id = ? AND ${ownerColumn} = ?`)
      .get(rowId, ownerId);
    if (!existing) return null;

    const columns = getColumns();
    const currentData = JSON.parse(existing.data);
    for (const col of columns) {
      if (patch && Object.prototype.hasOwnProperty.call(patch, col.key)) {
        currentData[col.key] = patch[col.key];
      }
    }
    db.prepare(
      `UPDATE ${rowTable} SET data = ?, updated_at = datetime('now') WHERE id = ?`
    ).run(JSON.stringify(currentData), rowId);
    return db.prepare(`SELECT * FROM ${rowTable} WHERE id = ?`).get(rowId);
  }

  function deleteRow(rowId) {
    const result = db
      .prepare(`DELETE FROM ${rowTable} WHERE id = ? AND ${ownerColumn} = ?`)
      .run(rowId, ownerId);
    return result.changes > 0;
  }

  function addColumn(label, type = 'text', options = undefined) {
    const columns = getColumns();
    const key = slugifyKey(label, columns.map((c) => c.key));
    const newCol = { key, label: String(label).trim(), type };
    if (type === 'select' && Array.isArray(options)) {
      newCol.options = options.filter((o) => typeof o === 'string' && o.trim()).map((o) => o.trim());
    }
    const updated = [...columns, newCol];
    setColumns(updated);
    return newCol;
  }

  function renameColumn(key, newLabel, newOptions) {
    const columns = getColumns();
    const idx = columns.findIndex((c) => c.key === key);
    if (idx === -1) return null;
    const updated = columns.slice();
    updated[idx] = {
      ...updated[idx],
      label: newLabel ? String(newLabel).trim() : updated[idx].label,
    };
    if (Array.isArray(newOptions)) {
      updated[idx].options = newOptions.filter((o) => typeof o === 'string' && o.trim()).map((o) => o.trim());
    }
    setColumns(updated);
    return updated[idx];
  }

  function deleteColumn(key) {
    const columns = getColumns();
    const updated = columns.filter((c) => c.key !== key);
    if (updated.length === columns.length) return false;
    setColumns(updated);

    // Strip the key from every row's JSON data.
    const rows = db.prepare(`SELECT id, data FROM ${rowTable} WHERE ${ownerColumn} = ?`).all(ownerId);
    const stmt = db.prepare(`UPDATE ${rowTable} SET data = ? WHERE id = ?`);
    for (const row of rows) {
      const data = JSON.parse(row.data);
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        delete data[key];
        stmt.run(JSON.stringify(data), row.id);
      }
    }
    return true;
  }

  function exportCsv() {
    const columns = getColumns();
    const rows = listRows();
    return rowsToCsv(columns, rows);
  }

  function importCsv(text, mode, userId, userName) {
    const columns = getColumns();
    const parsed = parseCsv(text);
    if (parsed.length === 0) {
      return { imported: 0 };
    }

    const header = parsed[0].map((h) => h.trim());
    // Map header labels (or keys) back to column keys.
    const labelToKey = new Map();
    columns.forEach((c) => {
      labelToKey.set(c.label.toLowerCase(), c.key);
      labelToKey.set(c.key.toLowerCase(), c.key);
    });

    const dataRows = parsed.slice(1);

    db.exec('BEGIN TRANSACTION');
    try {
      if (mode === 'replace') {
        db.prepare(`DELETE FROM ${rowTable} WHERE ${ownerColumn} = ?`).run(ownerId);
      }

      const insert = db.prepare(
        `INSERT INTO ${rowTable} (${ownerColumn}, data, created_by_id, created_by_name) VALUES (?, ?, ?, ?)`
      );

      let count = 0;
      for (const line of dataRows) {
        if (line.every((cell) => cell === '' || cell === undefined)) continue;
        const rowData = {};
        header.forEach((h, i) => {
          const key = labelToKey.get(h.toLowerCase());
          if (key && line[i] !== undefined) {
            rowData[key] = line[i];
          }
        });
        insert.run(ownerId, JSON.stringify(rowData), userId, userName);
        count += 1;
      }

      db.exec('COMMIT');
      return { imported: count };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  return {
    listRows,
    addRow,
    updateRow,
    deleteRow,
    addColumn,
    renameColumn,
    deleteColumn,
    exportCsv,
    importCsv,
  };
}
