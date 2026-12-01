export default function Footer({ title }) {
  return (
    <footer className="footer">
      <strong>{title}</strong>
      <div className="dev-badge">
        <span className="dev-tag">Developer</span>
        <span className="dev-name">✦ Lohith Sripada</span>
        <span className="dev-phones">
          <a href="tel:8374446877">📞 8374446877</a>
          <span aria-hidden="true">/</span>
          <a href="tel:6301865010">6301865010</a>
        </span>
      </div>
    </footer>
  );
}
