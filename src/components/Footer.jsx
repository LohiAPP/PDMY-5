export default function Footer({ title, onToggleSettings }) {
  return (
    <footer className="footer">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
        <strong>{title}</strong>
        <span aria-hidden="true">·</span>
        <span>
          ✦ <strong>Lohith Sripada</strong> &nbsp;·&nbsp; 📞{' '}
          <a href="tel:8374446877" style={{ textDecoration: 'none', fontWeight: 700 }}>
            8374446877
          </a>{' '}
          /{' '}
          <a href="tel:6301865010" style={{ textDecoration: 'none', fontWeight: 700 }}>
            6301865010
          </a>
        </span>
      </div>
      <button className="btn btn-ghost btn-sm" type="button" onClick={onToggleSettings}>
        ⚙️ Sheet Settings
      </button>
    </footer>
  );
}
