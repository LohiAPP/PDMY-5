export default function HeroTrio({
  eyebrow,
  formBadge,
  badgeTone = 'idcard',
  subtitle,
  ctaHref,
  ctaLabel,
  pills = [],
  leftTitle = 'PDMY5',
  leftSubtitle = 'Maheswara Maha Pyramid',
  rightTitle = 'Help Desk',
  rightSubtitle = 'Registration & ID Support',
}) {
  return (
    <section className="hero-trio" aria-label="PDMY5 Welcome Hero">
      <figure className="hero-photo-card left" style={{ margin: 0 }}>
        <div className="hero-photo-frame">
          <img
            src="/images/pdmy5-pyramid.png"
            alt="Maheswara Maha Pyramid at Kailasapuri, Kadthal with Brahmarshi Patriji for PDMY5"
            loading="eager"
          />
        </div>
        <figcaption className="hero-photo-caption">
          <b>{leftTitle}</b>
          <span>{leftSubtitle}</span>
        </figcaption>
      </figure>

      <div className="hero-center">
        <span className="eyebrow">
          <i></i> {eyebrow}
        </span>
        <h1>
          <em>PDMY5</em>
          <br />
          Welcomes You
        </h1>
        {formBadge ? (
          <div className={`hero-form-badge ${badgeTone}`}>{formBadge}</div>
        ) : null}
        <p className="lead">{subtitle}</p>
        <div className="hero-actions">
          <a href={ctaHref} className="btn btn-primary" style={{ textDecoration: 'none' }}>
            {ctaLabel}
          </a>
        </div>
        {pills.length ? (
          <div className="hero-pills">
            {pills.map((pill) => (
              <span className="hero-pill" key={pill}>
                {pill}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <figure className="hero-photo-card right" style={{ margin: 0 }}>
        <div className="hero-photo-frame">
          <img
            src="/images/volunteer-desk.jpg"
            alt="Volunteer coordinator working on a laptop at the PDMY5 help desk"
            loading="eager"
          />
        </div>
        <figcaption className="hero-photo-caption">
          <b>{rightTitle}</b>
          <span>{rightSubtitle}</span>
        </figcaption>
      </figure>
    </section>
  );
}
