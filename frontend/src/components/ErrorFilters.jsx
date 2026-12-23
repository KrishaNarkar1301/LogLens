export default function ErrorFilters({ filters, onChange, onSearch }) {
  return (
    <form className="filter-bar" onSubmit={onSearch}>
      <label className="search-field">
        <span className="sr-only">Search errors</span>
        <span aria-hidden="true">⌕</span>
        <input
          type="search"
          placeholder="Search title or description"
          value={filters.q}
          onChange={(event) => onChange('q', event.target.value)}
        />
      </label>
      <input
        className="filter-input"
        aria-label="Application"
        placeholder="Application"
        value={filters.application}
        onChange={(event) => onChange('application', event.target.value)}
      />
      <select aria-label="Severity" value={filters.severity} onChange={(event) => onChange('severity', event.target.value)}>
        <option value="">All severities</option>
        <option value="critical">Critical</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
      <select aria-label="Status" value={filters.status} onChange={(event) => onChange('status', event.target.value)}>
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="resolved">Resolved</option>
      </select>
      <button className="button button-secondary" type="submit">Apply filters</button>
    </form>
  )
}
