const CARDS = [
  { key: 'total', label: 'Total errors', icon: '∑' },
  { key: 'open', label: 'Open', icon: '○' },
  { key: 'inProgress', label: 'In progress', icon: '↻' },
  { key: 'resolved', label: 'Resolved', icon: '✓' },
  { key: 'critical', label: 'Critical', icon: '!' },
]

export default function SummaryCards({ summary }) {
  return (
    <section className="summary-grid" aria-label="Error summary">
      {CARDS.map(({ key, label, icon }) => (
        <article className={`summary-card summary-${key}`} key={key}>
          <span className="summary-icon" aria-hidden="true">{icon}</span>
          <span className="summary-label">{label}</span>
          <strong className="summary-value">{summary[key] ?? 0}</strong>
          <span className="summary-period">All reported errors</span>
        </article>
      ))}
    </section>
  )
}
