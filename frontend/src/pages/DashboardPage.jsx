import { useEffect, useState } from 'react'
import ErrorTable from '../components/ErrorTable.jsx'
import { ErrorState, LoadingState } from '../components/LoadState.jsx'
import SummaryCards from '../components/SummaryCards.jsx'
import { getDashboardSummary, getErrors } from '../services/errors.js'

export default function DashboardPage({ navigate }) {
  const [summary, setSummary] = useState(null)
  const [recentErrors, setRecentErrors] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getDashboardSummary(), getErrors({ limit: 5 })])
      .then(([summaryResult, errorsResult]) => {
        if (active) {
          setSummary(summaryResult.data)
          setRecentErrors(errorsResult.data)
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
    return () => { active = false }
  }, [])

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Error dashboard</h1>
          <p className="page-subtitle">A clear view of reported issues across your applications.</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => navigate('/errors')}>
          Browse errors <span aria-hidden="true">→</span>
        </button>
      </div>
      {error ? <ErrorState message={error} /> : !summary ? <LoadingState label="Loading dashboard…" /> : (
        <>
          <SummaryCards summary={summary} />
          <section className="panel recent-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent reports</h2>
                <p>Latest manually reported errors</p>
              </div>
              <button className="text-button" type="button" onClick={() => navigate('/errors')}>View all →</button>
            </div>
            <ErrorTable errors={recentErrors} navigate={navigate} />
          </section>
        </>
      )}
    </div>
  )
}
