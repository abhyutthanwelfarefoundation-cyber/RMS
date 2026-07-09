// Generate a safe internal column key from a user-provided label.
// e.g. "Current CTC (INR)" -> "currentCtcInr"
export function slugifyKey(label, existingKeys = []) {
  let base = String(label)
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word, i) =>
      i === 0
        ? word.charAt(0).toLowerCase() + word.slice(1)
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join('');

  if (!base) base = 'field';
  // Never allow a key that collides with reserved words used elsewhere.
  const reserved = new Set(['id', 'createdAt', 'updatedAt', 'createdBy']);
  if (reserved.has(base)) base = `${base}Field`;

  let key = base;
  let counter = 2;
  const existing = new Set(existingKeys);
  while (existing.has(key)) {
    key = `${base}${counter}`;
    counter += 1;
  }
  return key;
}

// Escape a single CSV field, guarding against formula injection
// (values starting with =, +, -, @ get a leading apostrophe / are neutralized).
export function csvEscapeField(value) {
  let str = value === null || value === undefined ? '' : String(value);

  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export function rowsToCsv(columns, rows) {
  const header = ['#', ...columns.map((c) => c.label), 'Added By', 'Added At'];
  const lines = [header.map(csvEscapeField).join(',')];

  rows.forEach((row, idx) => {
    const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
    const line = [
      idx + 1,
      ...columns.map((c) => data[c.key] ?? ''),
      row.created_by_name ?? '',
      row.created_at ?? '',
    ];
    lines.push(line.map(csvEscapeField).join(','));
  });

  return lines.join('\r\n');
}

// Minimal RFC4180-ish CSV parser (handles quoted fields, commas, and CRLF/LF).
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\r') {
      // skip, \n will terminate the row
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}
