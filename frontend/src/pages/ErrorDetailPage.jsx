import { useCallback, useEffect, useState } from 'react'
import { ErrorState, LoadingState } from '../components/LoadState.jsx'
import SeverityBadge from '../components/SeverityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import {
  addDebuggingNote,
  confirmRelatedError,
  getError,
  getSimilarErrors,
  updateReproductionSteps,
  updateErrorStatus,
} from '../services/errors.js'

function formatDate(value) {
  return new Date(value).toLocaleString()
}

function fetchErrorDetails(errorId, role) {
  return Promise.all([
    getError(errorId),
    role === 'DEVELOPER' ? getSimilarErrors(errorId) : Promise.resolve({ data: [], limitation: '' }),
  ])
}

export default function ErrorDetailPage({ errorId, navigate, role }) {
  const [report, setReport] = useState(null)
  const [suggestions, setSuggestions] = useState([])
  const [limitation, setLimitation] = useState('')
  const [note, setNote] = useState('')
  const [reproductionSteps, setReproductionSteps] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const loadReport = useCallback(async () => {
    try {
      const [reportResult, suggestionsResult] = await fetchErrorDetails(errorId, role)
      setReport(reportResult.data)
      setReproductionSteps(reportResult.data.reproductionSteps || '')
      setSuggestions(suggestionsResult.data)
      setLimitation(suggestionsResult.limitation || '')
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [errorId, role])

  useEffect(() => {
    let active = true
    fetchErrorDetails(errorId, role)
      .then(([reportResult, suggestionsResult]) => {
        if (active) {
          setReport(reportResult.data)
          setReproductionSteps(reportResult.data.reproductionSteps || '')
          setSuggestions(suggestionsResult.data)
          setLimitation(suggestionsResult.limitation || '')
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
  }, [errorId, role])

  async function changeStatus(event) {
    try {
      const { data } = await updateErrorStatus(errorId, event.target.value)
      setReport((current) => ({ ...current, status: data.status }))
      setMessage('Status updated.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function submitNote(event) {
    event.preventDefault()
    if (!note.trim()) return
    try {
      const { data } = await addDebuggingNote(errorId, note.trim())
      setReport((current) => ({
        ...current,
        debuggingNotes: [...current.debuggingNotes, data],
      }))
      setNote('')
      setMessage('Debugging note added.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function saveReproduction(event) {
    event.preventDefault()
    try {
      const { data } = await updateReproductionSteps(errorId, reproductionSteps)
      setReproductionSteps(data.reproductionSteps)
      setMessage('Reproduction steps updated.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function confirmRelated(relatedId) {
    try {
      await confirmRelatedError(errorId, relatedId)
      setMessage('Reports confirmed as related. They remain separate errors.')
      await loadReport()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (loading) return <div className="page"><LoadingState label="Loading error report…" /></div>
  if (error && !report) return <div className="page"><ErrorState message={error} /></div>
  if (!report) return null

  return (
    <div className="page">
      <button className="back-link" type="button" onClick={() => navigate('/errors')}>← Back to reports</button>
      <div className="detail-heading">
        <div>
          <p className="eyebrow">{report.application}{report.module ? ` / ${report.module}` : ''}</p>
          <h1>{report.title}</h1>
          <div className="detail-meta">
            <SeverityBadge severity={report.severity} />
            <span>Occurred {formatDate(report.occurredAt)}</span>
            <span>Reported {formatDate(report.createdAt)}</span>
          </div>
        </div>
        {role === 'DEVELOPER' ? (
          <label className="status-control">
            <span>Status</span>
            <select value={report.status} onChange={changeStatus}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>
        ) : <StatusBadge status={report.status} />}
      </div>
      {error && <ErrorState message={error} />}
      {message && <p className="success-message" role="status">{message}</p>}

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel detail-section">
            <div className="panel-heading">
              <div>
                <h2>Reproduction steps</h2>
                <p>How to make this issue happen again</p>
              </div>
            </div>
            {role === 'TESTER' ? (
              <form className="note-form" onSubmit={saveReproduction}>
                <label className="sr-only" htmlFor="reproduction-steps">Edit reproduction steps</label>
                <textarea
                  id="reproduction-steps"
                  rows="4"
                  maxLength="10000"
                  placeholder="Describe the steps that reproduce this issue…"
                  value={reproductionSteps}
                  onChange={(event) => setReproductionSteps(event.target.value)}
                />
                <button className="button button-primary" type="submit">Save steps</button>
              </form>
            ) : reproductionSteps
              ? <p className="description-body">{reproductionSteps}</p>
              : <p className="muted-copy">No reproduction steps have been added.</p>}
          </section>
          <section className="panel detail-section">
            <div className="panel-heading">
              <div><h2>Description</h2></div>
              <StatusBadge status={report.status} />
            </div>
            <p className="description-body">{report.description}</p>
          </section>
          <section className="panel detail-section">
            <div className="panel-heading">
              <div>
                <h2>Stack trace</h2>
                <p>Captured for debugging</p>
              </div>
            </div>
            {report.stackTrace
              ? <pre className="stack-trace"><code>{report.stackTrace}</code></pre>
              : <p className="muted-copy">No stack trace was provided.</p>}
          </section>
          <section className="panel detail-section">
            <div className="panel-heading">
              <div>
                <h2>Debugging notes</h2>
                <p>Investigation notes for this report</p>
              </div>
            </div>
            {role === 'DEVELOPER' && (
              <form className="note-form" onSubmit={submitNote}>
                <label className="sr-only" htmlFor="debugging-note">Add a debugging note</label>
                <textarea
                  id="debugging-note"
                  rows="3"
                  maxLength="5000"
                  placeholder="Add findings or a proposed fix…"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
                <button className="button button-primary" type="submit" disabled={!note.trim()}>Add note</button>
              </form>
            )}
            <div className="notes-list">
              {report.debuggingNotes?.length ? report.debuggingNotes.map((item) => (
                <article className="note-item" key={item._id}>
                  <p>{item.body}</p>
                  <time>{formatDate(item.createdAt)}</time>
                </article>
              )) : <p className="muted-copy">No debugging notes yet.</p>}
            </div>
          </section>
        </div>
        <aside className="detail-aside">
          {role === 'DEVELOPER' ? (
            <>
          <section className="panel detail-section">
            <div className="panel-heading">
              <div>
                <h2>Possibly related</h2>
                <p>Text similarity suggestions</p>
              </div>
            </div>
            <p className="similarity-limitation">
              {limitation || 'Suggestions are approximate and require your confirmation.'}
            </p>
            {suggestions.length ? suggestions.map(({ report: candidate, score }) => (
              <article className="similar-item" key={candidate._id}>
                <button className="similar-title" type="button" onClick={() => navigate(`/errors/${candidate._id}`)}>
                  {candidate.title}
                </button>
                <span className="similar-score">{Math.round(score * 100)}% text similarity</span>
                <p>{candidate.application} · <StatusBadge status={candidate.status} /></p>
                <button className="button button-secondary button-small" type="button" onClick={() => confirmRelated(candidate._id)}>
                  Confirm related
                </button>
              </article>
            )) : <p className="muted-copy">No similar reports found. Differently worded reports may not be suggested.</p>}
          </section>
          <section className="panel detail-section">
            <div className="panel-heading"><div><h2>Confirmed related</h2></div></div>
            {report.relatedErrors?.length ? report.relatedErrors.map((related) => (
              <button
                className="confirmed-related"
                key={related._id}
                type="button"
                onClick={() => navigate(`/errors/${related._id}`)}
              >
                {related.title}<span>{related.application} · {related.status}</span>
              </button>
            )) : <p className="muted-copy">No confirmed relationships.</p>}
            <p className="muted-copy related-note">Related reports stay separate; confirmation never merges them.</p>
          </section>
            </>
          ) : (
            <section className="panel detail-section">
              <div className="panel-heading"><div><h2>Developer investigation</h2></div></div>
              <p className="muted-copy">Similar-error suggestions and debugging notes are available to developers.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
