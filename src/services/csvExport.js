/**
 * RFC-4180 CSV serialization helper for Horizon ledger audit exports.
 */

function escapeCsvCell(value) {
  const str =
    value === null || value === undefined
      ? ''
      : typeof value === 'bigint'
      ? value.toString()
      : typeof value === 'object'
      ? JSON.stringify(value)
      : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeRowsToCsv(columns, rows) {
  const header = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const body = rows.map((row) =>
    columns.map((c) => escapeCsvCell(row?.[c.key])).join(',')
  );
  return [header, ...body].join('\r\n');
}

export function triggerCsvDownload(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
