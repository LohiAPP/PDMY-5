export default function SettingsPanel({
  sheetUrl,
  onSheetUrlChange,
  onSave,
  connected,
  onClose,
}) {
  return (
    <div className="panel" style={{ margin: '18px 0 0' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '6px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '18px' }}>⚙️ Google Sheet Connection</h2>
        {onClose ? (
          <button className="btn btn-ghost btn-sm" type="button" onClick={onClose}>
            Close
          </button>
        ) : null}
      </div>
      <p className="small" style={{ margin: '0 0 12px' }}>
        Paste your Google Apps Script Web App <code className="inline">/exec</code> URL so new form
        submissions save directly to your Google Sheet.
      </p>
      <div className="connect" style={{ margin: 0 }}>
        <label>
          Apps Script Web App URL
          <input
            value={sheetUrl}
            onChange={(e) => onSheetUrlChange(e.target.value)}
            placeholder="https://script.google.com/macros/s/…/exec"
            inputMode="url"
            aria-label="Apps Script Web App URL"
          />
        </label>
        <button className="btn btn-primary" type="button" onClick={onSave}>
          Save URL
        </button>
      </div>
      <div className="settings-note" style={{ marginTop: '12px' }}>
        {connected
          ? '🟢 Sheet URL configured — submissions save directly to Google Sheets.'
          : '⚪ No Sheet URL set yet — paste your /exec URL above or set VITE_APPS_SCRIPT_URL in Vercel.'}
      </div>
    </div>
  );
}
