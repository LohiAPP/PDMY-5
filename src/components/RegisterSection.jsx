import { useMemo, useState } from 'react';
import { INDIA_GEO } from '../data/indiaGeo';
import { useToast } from '../hooks/useToast';
import {
  getInitialSheetUrl,
  postSheetEntry,
  saveSheetUrl,
} from '../utils/sheetApi';
import SettingsPanel from './SettingsPanel';

const INITIAL_FORM = {
  name: '',
  phone: '',
  idNumber: '',
  state: '',
  district: '',
  area: '',
  type: 'Loss',
};

export default function RegisterSection() {
  const [sheetUrl, setSheetUrl] = useState(getInitialSheetUrl);
  const [submitting, setSubmitting] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const { toast, showToast } = useToast();

  const stateList = useMemo(() => Object.keys(INDIA_GEO), []);
  const districtList = useMemo(
    () => (form.state ? INDIA_GEO[form.state] || [] : []),
    [form.state]
  );

  const setField = (key) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const setStateField = (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, state: value, district: '' }));
  };

  const handleSaveSettings = () => {
    const u = sheetUrl.trim();
    if (!u) {
      showToast('Paste your Apps Script Web App URL first.');
      return;
    }
    saveSheetUrl(u);
    showToast('✓ Sheet URL saved — submissions will now send to Google Sheets.');
    setShowSettings(false);
  };

  const addEntry = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter the Name.');
      return;
    }
    if (!form.phone.trim()) {
      showToast('Please enter the Phone number.');
      return;
    }
    if (!form.idNumber.trim()) {
      showToast('Please enter the ID card number.');
      return;
    }
    if (!form.state) {
      showToast('Please choose the State.');
      return;
    }
    if (!form.district) {
      showToast('Please choose the District.');
      return;
    }
    if (!form.area.trim()) {
      showToast('Please enter the Area.');
      return;
    }
    if (form.type !== 'Reprint' && form.type !== 'Loss') {
      showToast('Please choose Reprint or Loss.');
      return;
    }

    const trimmedUrl = sheetUrl.trim();
    if (!trimmedUrl) {
      showToast('Google Sheet URL is not configured yet. Open Sheet Settings below.');
      return;
    }

    const entry = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      idNumber: form.idNumber.trim(),
      state: form.state,
      district: form.district,
      area: form.area.trim(),
      type: form.type,
    };

    setSubmitting(true);
    try {
      await postSheetEntry(trimmedUrl, entry);
      setForm(INITIAL_FORM);
      setSubmittedInfo(
        `✓ ${entry.type} request submitted for ${entry.name} (ID: ${entry.idNumber}).`
      );
      showToast('✓ Request submitted and saved to Google Sheets.');
    } catch {
      showToast('Could not send request. Please check your internet connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isConfigured = Boolean(sheetUrl.trim());

  return (
    <>
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}

      <div className="form-shell">
        <div className="panel" id="report">
          <h2 style={{ margin: '0 0 6px', fontSize: '22px' }}>ID Card Request</h2>
          <p className="small" style={{ margin: '0 0 18px' }}>
            Pick the State — its Districts load automatically. Then add the local Area.
          </p>

          {submittedInfo ? (
            <div className="success-banner" role="status">
              {submittedInfo}
            </div>
          ) : null}

          <form onSubmit={addEntry}>
            <div className="formgrid">
              <label>
                1. Name *
                <input
                  value={form.name}
                  onChange={setField('name')}
                  placeholder="Volunteer’s full name"
                  required
                  autoComplete="name"
                />
              </label>

              <label>
                2. Phone number *
                <input
                  value={form.phone}
                  onChange={setField('phone')}
                  placeholder="Mobile number"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                />
              </label>

              <label>
                3. ID card number *
                <input
                  value={form.idNumber}
                  onChange={setField('idNumber')}
                  placeholder="ID card number"
                  required
                />
              </label>

              <label>
                4. State *
                <select
                  value={form.state}
                  onChange={setStateField}
                  required
                  aria-label="State"
                >
                  <option value="">— Select state —</option>
                  {stateList.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                5. District *
                <select
                  value={form.district}
                  onChange={setField('district')}
                  required
                  disabled={!form.state}
                  aria-label="District"
                >
                  <option value="">
                    {form.state ? '— Select district —' : '— Select a state first —'}
                  </option>
                  {districtList.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <div className="fieldhint">
                  {form.state
                    ? `${districtList.length} districts in ${form.state} — loaded automatically.`
                    : 'Districts load automatically once you pick a state.'}
                </div>
              </label>

              <label>
                6. Area *
                <input
                  value={form.area}
                  onChange={setField('area')}
                  placeholder="Local area / town in this district"
                  required
                />
              </label>

              <label>
                7. Reprint or Loss *
                <select
                  value={form.type}
                  onChange={setField('type')}
                  required
                  aria-label="Reprint or Loss"
                >
                  <option value="Reprint">Reprint</option>
                  <option value="Loss">Loss</option>
                </select>
              </label>
            </div>

            <button
              className="btn btn-primary"
              type="submit"
              style={{ width: '100%', marginTop: '18px' }}
              disabled={submitting}
            >
              {submitting ? 'Submitting…' : '+ Submit Request'}
            </button>
          </form>
        </div>
      </div>

      {showSettings ? (
        <div className="form-shell">
          <SettingsPanel
            sheetUrl={sheetUrl}
            onSheetUrlChange={setSheetUrl}
            onSave={handleSaveSettings}
            connected={isConfigured}
            onClose={() => setShowSettings(false)}
          />
        </div>
      ) : null}

      <footer className="footer">
        <span>
          <strong>PSSM Volunteer ID Card Desk</strong>
        </span>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          onClick={() => setShowSettings((prev) => !prev)}
        >
          ⚙️ Sheet Settings
        </button>
      </footer>
    </>
  );
}
