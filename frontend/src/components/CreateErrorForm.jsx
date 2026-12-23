import { useState } from 'react'
import { createError } from '../services/errors.js'

const INITIAL_FORM = {
  title: '',
  description: '',
  application: '',
  module: '',
  severity: 'medium',
  stackTrace: '',
  reproductionSteps: '',
  occurredAt: '',
}

export default function CreateErrorForm({ onCreated, onCancel }) {
  const [form, setForm] = useState(INITIAL_FORM)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const { occurredAt, ...fields } = form
      const payload = {
        ...fields,
        ...(occurredAt ? { occurredAt: new Date(occurredAt).toISOString() } : {}),
      }
      const { data } = await createError(payload)
      setForm(INITIAL_FORM)
      onCreated(data)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="create-form panel" onSubmit={submit}>
      <div className="panel-heading">
        <div>
          <h2>Report an error</h2>
          <p>Capture the context needed to investigate this issue.</p>
        </div>
        <button className="icon-button" type="button" onClick={onCancel} aria-label="Close form">×</button>
      </div>
      <div className="form-grid">
        <label className="form-field form-wide">
          <span>Title *</span>
          <input required maxLength="300" value={form.title} onChange={(event) => update('title', event.target.value)} />
        </label>
        <label className="form-field">
          <span>Application *</span>
          <input required maxLength="200" value={form.application} onChange={(event) => update('application', event.target.value)} />
        </label>
        <label className="form-field">
          <span>Module</span>
          <input maxLength="200" value={form.module} onChange={(event) => update('module', event.target.value)} />
        </label>
        <label className="form-field">
          <span>Severity</span>
          <select value={form.severity} onChange={(event) => update('severity', event.target.value)}>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
        <label className="form-field">
          <span>Occurred at</span>
          <input type="datetime-local" value={form.occurredAt} onChange={(event) => update('occurredAt', event.target.value)} />
        </label>
        <label className="form-field form-wide">
          <span>Description *</span>
          <textarea required rows="3" maxLength="10000" value={form.description} onChange={(event) => update('description', event.target.value)} />
        </label>
        <label className="form-field form-wide">
          <span>Stack trace</span>
          <textarea rows="4" maxLength="50000" className="stack-input" value={form.stackTrace} onChange={(event) => update('stackTrace', event.target.value)} />
        </label>
        <label className="form-field form-wide">
          <span>Reproduction steps</span>
          <textarea rows="3" maxLength="10000" value={form.reproductionSteps} onChange={(event) => update('reproductionSteps', event.target.value)} placeholder="1. Open the page…&#10;2. Select…" />
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Submit report'}</button>
      </div>
    </form>
  )
}
