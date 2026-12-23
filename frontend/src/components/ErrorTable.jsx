import SeverityBadge from './SeverityBadge.jsx'
import StatusBadge from './StatusBadge.jsx'

function formatDate(value) {
  return new Date(value).toLocaleString()
}

export default function ErrorTable({ errors, navigate }) {
  if (!errors.length) {
    return <p className="state-message">No error reports match these filters.</p>
  }

  return (
    <div className="table-wrap">
      <table className="error-table">
        <thead>
          <tr>
            <th>Error</th>
            <th>Application / module</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Occurred</th>
          </tr>
        </thead>
        <tbody>
          {errors.map((error) => (
            <tr key={error._id} onClick={() => navigate(`/errors/${error._id}`)}>
              <td>
                <button className="table-title" type="button" onClick={() => navigate(`/errors/${error._id}`)}>
                  {error.title}
                </button>
                <span className="table-description">{error.description}</span>
              </td>
              <td>
                <strong>{error.application}</strong>
                {error.module && <span className="table-description">{error.module}</span>}
              </td>
              <td><SeverityBadge severity={error.severity} /></td>
              <td><StatusBadge status={error.status} /></td>
              <td className="date-cell">{formatDate(error.occurredAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
