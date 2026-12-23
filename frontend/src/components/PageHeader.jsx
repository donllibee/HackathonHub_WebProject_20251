// Ordinary page headings only; identity heroes keep their own composition.
export default function PageHeader({ title, description, eyebrow, actions, titleRef, titleTabIndex, className = '' }) {
  return <header className={`hh-page-header ${className}`}>
    <div>
      {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-hh-deep">{eyebrow}</p>}
      <h1 ref={titleRef} tabIndex={titleTabIndex} className="hh-page-title">{title}</h1>
      {description && <p className="hh-page-description">{description}</p>}
    </div>
    {actions && <div className="hh-action-group">{actions}</div>}
  </header>;
}
