import { useEffect, useState } from 'react'
import CreateErrorForm from '../components/CreateErrorForm.jsx'
import ErrorFilters from '../components/ErrorFilters.jsx'
import ErrorTable from '../components/ErrorTable.jsx'
import { ErrorState, LoadingState } from '../components/LoadState.jsx'
import { getErrors } from '../services/errors.js'

const EMPTY_FILTERS = { q: '', application: '', severity: '', status: '' }

export default function ErrorsPage({ navigate, role }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)

  useEffect(() => {
    let active = true
    getErrors({ ...appliedFilters, page, limit: 10 })
      .then((response) => {
        if (active) {
          setResult(response)
          setError('')
          setLoading(false)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message)
          setLoading(false)
        }
      })
    return () => { active = false }
  }, [appliedFilters, page])

  function applyFilters(event) {
    event.preventDefault()
    setLoading(true)
    setPage(1)
    setAppliedFilters(filters)
  }

  function changePage(nextPage) {
    setLoading(true)
    setPage(nextPage)
  }

  function updateFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }))
  }

  async function handleCreated(report) {
    setShowCreateForm(false)
    setFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setPage(1)
    navigate(`/errors/${report._id}`)
  }

  const pagination = result?.pagination

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ISSUE TRACKER</p>
          <h1>Error reports</h1>
          <p className="page-subtitle">Search, filter, and investigate reports submitted by your team.</p>
        </div>
        {role === 'TESTER' && (
          <button className="button button-primary" type="button" onClick={() => setShowCreateForm((value) => !value)}>
            <span aria-hidden="true">＋</span> Report an error
          </button>
        )}
      </div>
      {showCreateForm && (
        <CreateErrorForm onCreated={handleCreated} onCancel={() => setShowCreateForm(false)} />
      )}
      <section className="panel list-panel">
        <div className="panel-heading">
          <div>
            <h2>All reports</h2>
            <p>{pagination ? `${pagination.total} reports found` : 'Filter by application, severity, or status'}</p>
          </div>
        </div>
        <ErrorFilters filters={filters} onChange={updateFilter} onSearch={applyFilters} />
        {error ? <ErrorState message={error} /> : loading ? <LoadingState label="Loading reports…" /> : (
          <>
            <ErrorTable errors={result?.data || []} navigate={navigate} />
            {pagination?.pages > 1 && (
              <div className="pagination">
                <span>Page {pagination.page} of {pagination.pages}</span>
                <div>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={page <= 1}
                    onClick={() => changePage(page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => changePage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}
