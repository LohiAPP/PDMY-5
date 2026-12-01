import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../hooks/useToast';
import {
  clearAdminPin,
  downloadCsvFile,
  downloadExcelWorkbook,
  fetchAdminData,
  formatTimestamp,
  getInitialSheetUrl,
  getSavedAdminPin,
  saveAdminPin,
  saveSheetUrl,
  updateSheetStatus,
} from '../utils/sheetApi';

const LOST_ID_STATUSES = ['Pending', 'Printed', 'Resolved'];
const VOLUNTEER_STATUSES = ['New', 'Confirmed', 'Completed'];

export default function AdminDashboard() {
  const [sheetUrl, setSheetUrl] = useState(getInitialSheetUrl);
  const [adminPin, setAdminPin] = useState(getSavedAdminPin);
  const [rememberPin, setRememberPin] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastSynced, setLastSynced] = useState('');

  const [lostIds, setLostIds] = useState([]);
  const [volunteers, setVolunteers] = useState([]);

  const [activeTab, setActiveTab] = useState('lost-id');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingRowKey, setUpdatingRowKey] = useState('');

  const { toast, showToast } = useToast();
  const didAutoLoad = useRef(false);

  const loadData = useCallback(
    async (urlVal, pinVal, { silent = false, shouldRemember = true } = {}) => {
      const cleanUrl = (urlVal ?? sheetUrl).trim();
      const cleanPin = (pinVal ?? adminPin).trim();
      if (!cleanUrl) {
        if (!silent) showToast('Paste your Apps Script Web App URL first.');
        return;
      }
      if (!cleanPin) {
        if (!silent) showToast('Enter your Admin PIN.');
        return;
      }

      setLoading(true);
      try {
        const data = await fetchAdminData(cleanUrl, cleanPin);
        if (data && data.ok) {
          setLostIds(Array.isArray(data.lostIds) ? data.lostIds : []);
          setVolunteers(Array.isArray(data.volunteers) ? data.volunteers : []);
          setUnlocked(true);
          setLastSynced(new Date().toLocaleTimeString());
          saveSheetUrl(cleanUrl);
          if (shouldRemember) {
            saveAdminPin(cleanPin);
          } else {
            clearAdminPin();
          }
          if (!silent) {
            showToast('✓ Synced live data from Google Sheets.');
          }
        } else {
          setUnlocked(false);
          if (!silent) {
            showToast(data?.error || 'Could not unlock. Check your Apps Script URL and PIN.');
          }
        }
      } catch {
        if (!silent) {
          showToast('Could not reach Apps Script URL. Verify deployment is set to Anyone.');
        }
      } finally {
        setLoading(false);
      }
    },
    [sheetUrl, adminPin, showToast]
  );

  useEffect(() => {
    if (!didAutoLoad.current && sheetUrl.trim() && adminPin.trim()) {
      didAutoLoad.current = true;
      loadData(sheetUrl, adminPin, { silent: true, shouldRemember: true });
    }
  }, [sheetUrl, adminPin, loadData]);

  const handleUnlockSubmit = (e) => {
    e.preventDefault();
    loadData(sheetUrl, adminPin, { silent: false, shouldRemember: rememberPin });
  };

  const handleLock = () => {
    clearAdminPin();
    setAdminPin('');
    setUnlocked(false);
    setLostIds([]);
    setVolunteers([]);
    showToast('Admin panel locked.');
  };

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearch('');
    setStateFilter('All');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  const handleStatusChange = async (formType, rowNum, newStatus) => {
    const keyId = `${formType}-${rowNum}`;
    setUpdatingRowKey(keyId);

    const applyLocal = (list) =>
      list.map((item) => (item.row === rowNum ? { ...item, status: newStatus } : item));

    if (formType === 'volunteer') {
      setVolunteers(applyLocal);
    } else {
      setLostIds(applyLocal);
    }

    try {
      const res = await updateSheetStatus(sheetUrl.trim(), {
        key: adminPin.trim(),
        form: formType,
        row: rowNum,
        status: newStatus,
      });
      if (res && res.ok) {
        showToast(`✓ Status updated to "${newStatus}" in Google Sheet.`);
      } else {
        showToast(res?.error || 'Failed to update status in Google Sheet.');
      }
    } catch {
      showToast('Failed to reach Google Sheet to save status.');
    } finally {
      setUpdatingRowKey('');
    }
  };

  const lostStats = useMemo(
    () => ({
      total: lostIds.length,
      loss: lostIds.filter((x) => x.type === 'Loss').length,
      reprint: lostIds.filter((x) => x.type === 'Reprint').length,
      pending: lostIds.filter((x) => (x.status || 'Pending') === 'Pending').length,
    }),
    [lostIds]
  );

  const volunteerStats = useMemo(
    () => ({
      total: volunteers.length,
      fullEvent: volunteers.filter((x) => x.availability === 'Full Event').length,
      regDesk: volunteers.filter((x) => x.role === 'Registration & Help Desk').length,
      idDesk: volunteers.filter((x) => x.role === 'ID Card Desk').length,
    }),
    [volunteers]
  );

  const activeRows = activeTab === 'lost-id' ? lostIds : volunteers;

  const availableStates = useMemo(() => {
    const set = new Set(activeRows.map((r) => r.state).filter(Boolean));
    return Array.from(set).sort();
  }, [activeRows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeRows.filter((x) => {
      if (stateFilter !== 'All' && x.state !== stateFilter) return false;
      if (activeTab === 'lost-id') {
        if (categoryFilter !== 'All' && x.type !== categoryFilter) return false;
        if (statusFilter !== 'All' && (x.status || 'Pending') !== statusFilter) return false;
      } else {
        if (categoryFilter !== 'All' && x.role !== categoryFilter) return false;
        if (statusFilter !== 'All' && (x.status || 'New') !== statusFilter) return false;
      }
      if (!q) return true;
      return [
        x.name,
        x.phone,
        x.idNumber,
        x.email,
        x.state,
        x.district,
        x.area,
        x.type,
        x.role,
        x.availability,
        x.notes,
        x.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [activeRows, activeTab, stateFilter, categoryFilter, statusFilter, search]);

  const toLostIdSheetData = (rows, name = 'LostIDCards') => ({
    name,
    columns: [
      'Timestamp',
      'Name',
      'Phone Number',
      'ID Card Number',
      'State',
      'District',
      'Area',
      'Type',
      'Status',
    ],
    rows: rows.map((x) => [
      formatTimestamp(x.timestamp),
      x.name || '',
      x.phone || '',
      x.idNumber || '',
      x.state || '',
      x.district || '',
      x.area || '',
      x.type || '',
      x.status || 'Pending',
    ]),
  });

  const toVolunteerSheetData = (rows, name = 'Volunteers') => ({
    name,
    columns: [
      'Timestamp',
      'Name',
      'Phone Number',
      'Email',
      'Age',
      'Gender',
      'State',
      'District',
      'Area',
      'Role',
      'Availability',
      'Notes',
      'Status',
    ],
    rows: rows.map((x) => [
      formatTimestamp(x.timestamp),
      x.name || '',
      x.phone || '',
      x.email || '',
      x.age || '',
      x.gender || '',
      x.state || '',
      x.district || '',
      x.area || '',
      x.role || '',
      x.availability || '',
      x.notes || '',
      x.status || 'New',
    ]),
  });

  const handleDownloadAllExcel = () => {
    const lossRows = lostIds.filter((x) => x.type === 'Loss');
    const reprintRows = lostIds.filter((x) => x.type === 'Reprint');
    const regDeskRows = volunteers.filter((x) => x.role === 'Registration & Help Desk');
    const idDeskRows = volunteers.filter((x) => x.role === 'ID Card Desk');

    const summarySheet = {
      name: 'Summary',
      columns: ['Category', 'Count', 'Sheet Tab'],
      rows: [
        ['Total ID Card Requests', lostIds.length, 'LostIDCards'],
        ['ID Card — Loss', lossRows.length, 'ID_Loss'],
        ['ID Card — Reprint', reprintRows.length, 'ID_Reprint'],
        ['ID Card — Pending', lostStats.pending, 'LostIDCards'],
        ['', '', ''],
        ['Total Volunteer Registrations', volunteers.length, 'Volunteers'],
        ['Role — Registration & Help Desk', regDeskRows.length, 'Vol_Registration_HelpDesk'],
        ['Role — ID Card Desk', idDeskRows.length, 'Vol_IDCard_Desk'],
        ['Availability — Full Event', volunteerStats.fullEvent, 'Volunteers'],
      ],
    };

    downloadExcelWorkbook({
      filename: 'pssm-pdmy5-segregated-records.xlsx',
      sheets: [
        summarySheet,
        toLostIdSheetData(lostIds, 'LostIDCards'),
        toLostIdSheetData(lossRows, 'ID_Loss'),
        toLostIdSheetData(reprintRows, 'ID_Reprint'),
        toVolunteerSheetData(volunteers, 'Volunteers'),
        toVolunteerSheetData(regDeskRows, 'Vol_Registration_HelpDesk'),
        toVolunteerSheetData(idDeskRows, 'Vol_IDCard_Desk'),
      ],
    });
    showToast('✓ Downloaded segregated Excel workbook (7 tabs).');
  };

  const handleDownloadFilteredExcel = () => {
    const sheet =
      activeTab === 'lost-id'
        ? toLostIdSheetData(filteredRows)
        : toVolunteerSheetData(filteredRows);
    downloadExcelWorkbook({
      filename: `${activeTab === 'lost-id' ? 'lost-id-cards' : 'volunteers'}-filtered.xlsx`,
      sheets: [sheet],
    });
    showToast('✓ Downloaded filtered Excel workbook.');
  };

  const handleDownloadFilteredCsv = () => {
    const sheet =
      activeTab === 'lost-id'
        ? toLostIdSheetData(filteredRows)
        : toVolunteerSheetData(filteredRows);
    downloadCsvFile({
      filename: `${activeTab === 'lost-id' ? 'lost-id-cards' : 'volunteers'}-filtered.csv`,
      columns: sheet.columns,
      rows: sheet.rows,
    });
    showToast('✓ Downloaded filtered CSV.');
  };

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const lostIdShareUrl = `${originUrl}/`;
  const volunteerShareUrl = `${originUrl}/volunteer`;

  const copyShareLink = async (url, label) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(`✓ Copied ${label} link!`);
        return;
      }
    } catch {
      // Fallback below
    }
    const ta = document.createElement('textarea');
    ta.value = url;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(`✓ Copied ${label} link!`);
    } catch {
      showToast('Copy failed — copy the link manually.');
    }
    document.body.removeChild(ta);
  };

  if (!unlocked) {
    return (
      <div className="unlock-card">
        {toast ? (
          <div className="toast" role="status">
            {toast}
          </div>
        ) : null}
        <div className="panel">
          <span className="eyebrow" style={{ marginBottom: '14px' }}>
            <i></i> PSSM Admin Panel
          </span>
          <h1 style={{ fontSize: '30px', margin: '8px 0 10px' }}>View Google Sheet Data</h1>
          <p className="small" style={{ margin: '0 0 18px' }}>
            Enter your Apps Script URL and Admin PIN to view, filter, update, and export all
            submissions in Excel—no Google login required.
          </p>

          <form onSubmit={handleUnlockSubmit}>
            <div className="formgrid">
              <label>
                Apps Script Web App URL
                <input
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/…/exec"
                  inputMode="url"
                  required
                />
              </label>

              <label>
                Admin PIN
                <input
                  type="password"
                  value={adminPin}
                  onChange={(e) => setAdminPin(e.target.value)}
                  placeholder="Enter Admin PIN"
                  required
                  autoComplete="current-password"
                />
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={rememberPin}
                  onChange={(e) => setRememberPin(e.target.checked)}
                />
                <span>Remember URL &amp; PIN on this device</span>
              </label>
            </div>

            <button
              className="btn btn-primary"
              type="submit"
              style={{ width: '100%', marginTop: '18px' }}
              disabled={loading}
            >
              {loading ? 'Loading Sheet Data…' : 'Unlock & Load Data'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}

      <div className="admin-header">
        <div>
          <span className="eyebrow">
            <i></i> PSSM Admin Panel
          </span>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', margin: '10px 0 4px' }}>
            Live Sheet Dashboard
          </h1>
          <p className="small" style={{ margin: 0 }}>
            Synced directly from your Google Sheet{lastSynced ? ` • Last updated at ${lastSynced}` : ''}
          </p>
        </div>

        <div className="admin-actions">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => loadData(sheetUrl, adminPin, { silent: false, shouldRemember: rememberPin })}
            disabled={loading}
          >
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
          <button className="btn btn-primary" type="button" onClick={handleDownloadAllExcel}>
            ⬇ Download Excel (.xlsx)
          </button>
          <button className="btn btn-ghost" type="button" onClick={handleLock}>
            🔒 Lock
          </button>
        </div>
      </div>

      <div className="admin-links-bar" aria-label="Separate shareable form links">
        <div className="admin-link-card">
          <div className="admin-link-meta">
            <b>🪪 Lost &amp; Reprint ID Cards Link</b>
            <code>{lostIdShareUrl}</code>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              onClick={() => copyShareLink(lostIdShareUrl, 'Lost & Reprint ID Cards')}
            >
              Copy
            </button>
            <a
              className="btn btn-ghost btn-sm"
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: 'none' }}
            >
              Open ↗
            </a>
          </div>
        </div>

        <div className="admin-link-card">
          <div className="admin-link-meta">
            <b>🤝 Volunteer Registration Link</b>
            <code>{volunteerShareUrl}</code>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-ghost btn-sm"
              type="button"
              onClick={() => copyShareLink(volunteerShareUrl, 'Volunteer Registration')}
            >
              Copy
            </button>
            <a
              className="btn btn-ghost btn-sm"
              href="/volunteer"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: 'none' }}
            >
              Open ↗
            </a>
          </div>
        </div>
      </div>

      <div className="tab-group" role="tablist" aria-label="Sheet tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'lost-id'}
          className={`tab-btn ${activeTab === 'lost-id' ? 'active' : ''}`}
          onClick={() => switchTab('lost-id')}
        >
          <span>Lost &amp; Reprint ID Cards</span>
          <span className="tab-count">{lostIds.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'volunteer'}
          className={`tab-btn ${activeTab === 'volunteer' ? 'active' : ''}`}
          onClick={() => switchTab('volunteer')}
        >
          <span>Volunteer Registrations</span>
          <span className="tab-count">{volunteers.length}</span>
        </button>
      </div>

      {activeTab === 'lost-id' ? (
        <div className="admin-stats">
          <div className="stat">
            <b>{lostStats.total}</b>
            <span>TOTAL REQUESTS</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--red)' }}>{lostStats.loss}</b>
            <span>LOSS</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--amber)' }}>{lostStats.reprint}</b>
            <span>REPRINT</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--teal)' }}>{lostStats.pending}</b>
            <span>PENDING</span>
          </div>
        </div>
      ) : (
        <div className="admin-stats">
          <div className="stat">
            <b>{volunteerStats.total}</b>
            <span>TOTAL VOLUNTEERS</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--green)' }}>{volunteerStats.fullEvent}</b>
            <span>FULL EVENT</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--teal)' }}>{volunteerStats.regDesk}</b>
            <span>REGISTRATION &amp; HELP DESK</span>
          </div>
          <div className="stat">
            <b style={{ color: 'var(--amber)' }}>{volunteerStats.idDesk}</b>
            <span>ID CARD DESK</span>
          </div>
        </div>
      )}

      <div className="admin-filters">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search name, phone, ID, email, district, area…"
        />
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          aria-label="Filter by state"
        >
          <option value="All">All States</option>
          {availableStates.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {activeTab === 'lost-id' ? (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by type"
          >
            <option value="All">All Types</option>
            <option value="Loss">Loss</option>
            <option value="Reprint">Reprint</option>
          </select>
        ) : (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by role"
          >
            <option value="All">All Roles</option>
            <option value="Registration & Help Desk">Registration &amp; Help Desk</option>
            <option value="ID Card Desk">ID Card Desk</option>
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {(activeTab === 'lost-id' ? LOST_ID_STATUSES : VOLUNTEER_STATUSES).map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '12px',
        }}
      >
        <span className="small">
          Showing <strong>{filteredRows.length}</strong> of <strong>{activeRows.length}</strong>{' '}
          entries
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={handleDownloadFilteredExcel}
            disabled={!filteredRows.length}
          >
            ⬇ Export Filtered (.xlsx)
          </button>
          <button
            className="btn btn-ghost btn-sm"
            type="button"
            onClick={handleDownloadFilteredCsv}
            disabled={!filteredRows.length}
          >
            ⬇ Export Filtered (.csv)
          </button>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="empty">
          <strong>No matching entries</strong>
          {activeRows.length === 0
            ? 'No submissions in this tab yet.'
            : 'Try clearing your search or filters.'}
        </div>
      ) : (
        <div className="tablewrap">
          {activeTab === 'lost-id' ? (
            <table>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>ID Card No.</th>
                  <th>State</th>
                  <th>District</th>
                  <th>Area</th>
                  <th>Type</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((x) => {
                  const statusVal = x.status || 'Pending';
                  const isUpdating = updatingRowKey === `lost-id-${x.row}`;
                  return (
                    <tr key={x.row}>
                      <td className="small">{formatTimestamp(x.timestamp) || '—'}</td>
                      <td>
                        <strong>{x.name || '—'}</strong>
                      </td>
                      <td>
                        {x.phone ? (
                          <a href={`tel:${String(x.phone).replace(/\s/g, '')}`}>{x.phone}</a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{x.idNumber || '—'}</td>
                      <td>{x.state || '—'}</td>
                      <td>{x.district || '—'}</td>
                      <td>{x.area || '—'}</td>
                      <td>
                        <span className={`pill ${x.type === 'Loss' ? 'loss' : 'reprint'}`}>
                          {x.type || 'Loss'}
                        </span>
                      </td>
                      <td>
                        <select
                          className="status-select"
                          value={statusVal}
                          disabled={isUpdating}
                          aria-label={`Status for ${x.name}`}
                          onChange={(e) => handleStatusChange('lost-id', x.row, e.target.value)}
                        >
                          {LOST_ID_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Age / Gender</th>
                  <th>State</th>
                  <th>District</th>
                  <th>Area</th>
                  <th>Role</th>
                  <th>Availability</th>
                  <th>Notes</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((x) => {
                  const statusVal = x.status || 'New';
                  const isUpdating = updatingRowKey === `volunteer-${x.row}`;
                  return (
                    <tr key={x.row}>
                      <td className="small">{formatTimestamp(x.timestamp) || '—'}</td>
                      <td>
                        <strong>{x.name || '—'}</strong>
                      </td>
                      <td>
                        {x.phone ? (
                          <a href={`tel:${String(x.phone).replace(/\s/g, '')}`}>{x.phone}</a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{x.email || '—'}</td>
                      <td>
                        {[x.age ? `${x.age}` : '', x.gender || ''].filter(Boolean).join(' / ') ||
                          '—'}
                      </td>
                      <td>{x.state || '—'}</td>
                      <td>{x.district || '—'}</td>
                      <td>{x.area || '—'}</td>
                      <td>{x.role || '—'}</td>
                      <td>
                        <span className="pill reprint">{x.availability || '—'}</span>
                      </td>
                      <td>{x.notes || '—'}</td>
                      <td>
                        <select
                          className="status-select"
                          value={statusVal}
                          disabled={isUpdating}
                          aria-label={`Status for ${x.name}`}
                          onChange={(e) => handleStatusChange('volunteer', x.row, e.target.value)}
                        >
                          {VOLUNTEER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
