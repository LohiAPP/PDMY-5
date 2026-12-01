import { useMemo, useState } from 'react';
import { INDIA_GEO } from '../data/indiaGeo';
import { useToast } from '../hooks/useToast';
import {
  getInitialSheetUrl,
  postSheetEntry,
  saveSheetUrl,
} from '../utils/sheetApi';
import SettingsPanel from './SettingsPanel';

const VOLUNTEER_ROLES = [
  'Registration & Help Desk',
  'ID Card Desk',
];

const AVAILABILITY_OPTIONS = [
  'Full Event',
  'Customized',
];

const INITIAL_FORM = {
  name: '',
  phone: '',
  email: '',
  age: '',
  gender: '',
  state: '',
  district: '',
  area: '',
  role: 'Registration & Help Desk',
  availability: 'Full Event',
  availableFrom: '',
  availableTo: '',
  notes: '',
};

export default function VolunteerFormSection() {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Please enter the volunteer Name.');
      return;
    }
    if (!form.phone.trim()) {
      showToast('Please enter the Phone number.');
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
    if (form.availability === 'Customized') {
      if (!form.availableFrom || !form.availableTo) {
        showToast('Please select both From and To availability dates.');
        return;
      }
      if (form.availableTo < form.availableFrom) {
        showToast('Available To date cannot be earlier than From date.');
        return;
      }
    }

    const trimmedUrl = sheetUrl.trim();
    if (!trimmedUrl) {
      showToast('Google Sheet URL is not configured yet. Open Sheet Settings below.');
      return;
    }

    const availabilityValue =
      form.availability === 'Customized'
        ? `${form.availableFrom} to ${form.availableTo}`
        : 'Full Event';

    const entry = {
      form: 'volunteer',
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      age: form.age.trim(),
      gender: form.gender,
      state: form.state,
      district: form.district,
      area: form.area.trim(),
      role: form.role,
      availability: availabilityValue,
      notes: form.notes.trim(),
    };

    setSubmitting(true);
    try {
      await postSheetEntry(trimmedUrl, entry);
      setForm(INITIAL_FORM);
      setSubmittedInfo(
        `✓ Thank you, ${entry.name}! Registered for ${entry.role} (${entry.availability}).`
      );
      showToast('✓ Volunteer registration saved to Google Sheets.');
    } catch {
      showToast('Could not submit form. Please check your internet connection and try again.');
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
        <div className="panel" id="volunteer-form">
          <h2 style={{ margin: '0 0 6px', fontSize: '22px' }}>Volunteer registration</h2>
          <p className="small" style={{ margin: '0 0 18px' }}>
            Fill in your details. Pick the State — its Districts load automatically.
          </p>

          {submittedInfo ? (
            <div className="success-banner" role="status">
              {submittedInfo}
            </div>
          ) : null}

          <form onSubmit={handleSubmit}>
            <div className="formgrid">
              <label>
                1. Full Name *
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
                3. Email address
                <input
                  type="email"
                  value={form.email}
                  onChange={setField('email')}
                  placeholder="Email (optional)"
                  autoComplete="email"
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <label>
                  4. Age
                  <input
                    type="number"
                    min="14"
                    max="100"
                    value={form.age}
                    onChange={setField('age')}
                    placeholder="Age"
                  />
                </label>

                <label>
                  5. Gender
                  <select value={form.gender} onChange={setField('gender')} aria-label="Gender">
                    <option value="">— Select —</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </label>
              </div>

              <label>
                6. State *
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
                7. District *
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
                8. Area / Town *
                <input
                  value={form.area}
                  onChange={setField('area')}
                  placeholder="Local area / town in this district"
                  required
                />
              </label>

              <label>
                9. Role / Department *
                <select
                  value={form.role}
                  onChange={setField('role')}
                  required
                  aria-label="Role or Department"
                >
                  {VOLUNTEER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                10. Availability *
                <select
                  value={form.availability}
                  onChange={(e) => {
                    const value = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      availability: value,
                      availableFrom: value === 'Full Event' ? '' : prev.availableFrom,
                      availableTo: value === 'Full Event' ? '' : prev.availableTo,
                    }));
                  }}
                  required
                  aria-label="Availability"
                >
                  {AVAILABILITY_OPTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              {form.availability === 'Customized' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <label>
                    From Date *
                    <input
                      type="date"
                      value={form.availableFrom}
                      onChange={setField('availableFrom')}
                      required
                      aria-label="Available from date"
                    />
                  </label>
                  <label>
                    To Date *
                    <input
                      type="date"
                      value={form.availableTo}
                      min={form.availableFrom || undefined}
                      onChange={setField('availableTo')}
                      required
                      aria-label="Available to date"
                    />
                  </label>
                </div>
              ) : null}

              <label>
                11. Notes / Skills
                <textarea
                  rows="2"
                  value={form.notes}
                  onChange={setField('notes')}
                  placeholder="Languages spoken, prior volunteering, or notes (optional)"
                />
              </label>
            </div>

            <button
              className="btn btn-primary"
              type="submit"
              style={{ width: '100%', marginTop: '18px' }}
              disabled={submitting}
            >
              {submitting ? 'Submitting…' : '+ Submit Volunteer Form'}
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
          <strong>PSSM Volunteer Registration</strong>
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
