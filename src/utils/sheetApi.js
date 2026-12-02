const STORAGE_KEY = 'pssm_apps_script_url';
const ADMIN_PIN_KEY = 'pssm_admin_pin';
const DEFAULT_SHEET_URL =
  'https://script.google.com/macros/s/AKfycbyGv5gTnW3ZCVVxN1JFTueaHDdlK6VCtsMcIscwdeBamEw4LMXHqKlrsM_r4MRJ4KKa/exec';

export function getInitialSheetUrl() {
  const envUrl = import.meta.env.VITE_APPS_SCRIPT_URL || '';
  try {
    return envUrl || localStorage.getItem(STORAGE_KEY) || DEFAULT_SHEET_URL;
  } catch {
    return envUrl || DEFAULT_SHEET_URL;
  }
}

export function saveSheetUrl(url) {
  try {
    if (url) {
      localStorage.setItem(STORAGE_KEY, url);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function getSavedAdminPin() {
  try {
    return localStorage.getItem(ADMIN_PIN_KEY) || '';
  } catch {
    return '';
  }
}

export function saveAdminPin(pin) {
  try {
    if (pin) {
      localStorage.setItem(ADMIN_PIN_KEY, pin);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function clearAdminPin() {
  try {
    localStorage.removeItem(ADMIN_PIN_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function formatTimestamp(value) {
  if (!value) return '';
  const parsed = value instanceof Date ? value : new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
  return String(value);
}

export function downloadCsvFile({ filename, columns, rows }) {
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const lines = [columns.join(',')].concat(rows.map((row) => row.map(esc).join(',')));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function downloadExcelWorkbook({ filename, sheets }) {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();
  sheets.forEach(({ name, columns, rows }) => {
    const data = [columns, ...rows];
    const worksheet = XLSX.utils.aoa_to_sheet(data);
    worksheet['!cols'] = columns.map((col, idx) => {
      const maxCell = rows.reduce((max, row) => {
        const len = String(row[idx] ?? '').length;
        return len > max ? len : max;
      }, col.length);
      return { wch: Math.min(Math.max(maxCell + 3, 12), 42) };
    });
    XLSX.utils.book_append_sheet(workbook, worksheet, name.slice(0, 31));
  });
  XLSX.writeFile(workbook, filename);
}

export async function fetchAdminData(sheetUrl, adminPin) {
  const sep = sheetUrl.includes('?') ? '&' : '?';
  const res = await fetch(
    `${sheetUrl}${sep}action=all&key=${encodeURIComponent(adminPin || '')}`
  );
  return res.json();
}

export async function postSheetEntry(sheetUrl, payload) {
  return fetch(sheetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
}

export async function updateSheetStatus(sheetUrl, { key, form, row, status }) {
  const res = await fetch(sheetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'updateStatus',
      key,
      form,
      row,
      status,
    }),
  });
  return res.json();
}
