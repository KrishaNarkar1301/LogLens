export default function LandingPage({ navigate }) {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <button className="brand" type="button" onClick={() => navigate('/')}>
          <span className="brand-mark">L</span>
          <span>LogLens</span>
        </button>
        <nav aria-label="Landing page navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#for-teams">For teams</a>
        </nav>
        <div className="landing-nav-actions">
          <button className="button button-secondary" type="button" onClick={() => navigate('/login')}>Log in</button>
          <button className="button button-primary" type="button" onClick={() => navigate('/signup')}>Get started</button>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <span className="hero-kicker"><span /> A clearer path from error to fix</span>
            <h1>Track Errors.<br />Understand Issues.<br /><span>Fix Faster.</span></h1>
            <p>
              Give testers and developers one calm, shared place to capture
              application issues, uncover patterns, and keep every fix moving.
            </p>
            <div className="hero-actions">
              <button className="button button-primary" type="button" onClick={() => navigate('/signup')}>
                Get started <span aria-hidden="true">→</span>
              </button>
              <button className="button button-secondary" type="button" onClick={() => navigate('/login')}>Log in</button>
            </div>
            <div className="hero-proof">
              <span className="proof-check">✓</span> Manual by design <span className="proof-divider">·</span> No SDK setup required
            </div>
          </div>
          <div className="hero-preview" aria-label="Preview of the LogLens error dashboard">
            <div className="preview-window">
              <div className="preview-top">
                <div className="preview-brand"><span className="brand-mark">L</span><strong>LogLens</strong></div>
                <span className="preview-date">Workspace overview</span>
                <span className="preview-avatar">JL</span>
              </div>
              <div className="preview-content">
                <div className="preview-title"><div><span className="preview-eyebrow">OVERVIEW</span><strong>Error dashboard</strong></div><span className="preview-button">＋ Report error</span></div>
                <div className="preview-cards">
                  <div><small>Total errors</small><strong>128</strong><span>Across applications</span></div>
                  <div><small>Open</small><strong>24</strong><span>Need investigation</span></div>
                  <div><small>Resolved</small><strong>91</strong><span>Issues closed</span></div>
                </div>
                <div className="preview-list">
                  <div className="preview-list-heading"><strong>Recent reports</strong><span>View all →</span></div>
                  <div className="preview-row"><span className="preview-dot dot-red" /><div><strong>Payment request timed out</strong><small>Checkout · API gateway</small></div><span className="preview-tag tag-critical">Critical</span></div>
                  <div className="preview-row"><span className="preview-dot dot-orange" /><div><strong>Profile image failed to load</strong><small>Accounts · Media service</small></div><span className="preview-tag tag-open">Open</span></div>
                  <div className="preview-row"><span className="preview-dot dot-blue" /><div><strong>Unexpected null response</strong><small>Analytics · Reports</small></div><span className="preview-tag tag-progress">In progress</span></div>
                </div>
              </div>
            </div>
            <div className="hero-float-card"><span className="float-icon">✓</span><div><strong>Issue resolved</strong><small>Clear notes. Faster handoff.</small></div></div>
          </div>
          <div className="hero-orb orb-one" />
          <div className="hero-orb orb-two" />
        </section>

        <section className="landing-section features-section" id="features">
          <div className="section-heading">
            <span className="section-kicker">BUILT FOR THE WHOLE DEBUGGING LOOP</span>
            <h2>Make every report<br /><span>more useful.</span></h2>
            <p>From first observation to confirmed fix, keep the details and people together.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card"><span className="feature-icon icon-purple">✎</span><h3>Capture the context</h3><p>Record the application, module, severity, stack trace, and reproduction steps in one structured report.</p><span className="feature-number">01</span></article>
            <article className="feature-card"><span className="feature-icon icon-blue">⌕</span><h3>Spot recurring issues</h3><p>Search and filter reports, then review lexical similarity suggestions for issues that may be related.</p><span className="feature-number">02</span></article>
            <article className="feature-card"><span className="feature-icon icon-green">↗</span><h3>Move toward resolution</h3><p>Track status, add debugging notes, and confirm related reports without merging or losing their history.</p><span className="feature-number">03</span></article>
          </div>
        </section>

        <section className="landing-section how-section" id="how-it-works">
          <div className="how-intro">
            <span className="section-kicker">A SIMPLE WORKFLOW</span>
            <h2>From “something broke”<br />to <span>“fixed.”</span></h2>
            <p>No agents to install. No complicated setup. Just a shared workflow for clearer debugging.</p>
            <button className="button button-primary" type="button" onClick={() => navigate('/signup')}>Start with LogLens →</button>
          </div>
          <div className="how-steps">
            <article><span className="step-number">1</span><div><h3>Report the issue</h3><p>A tester captures what happened, where it happened, and the steps to reproduce it.</p></div></article>
            <article><span className="step-number">2</span><div><h3>Investigate together</h3><p>A developer reviews the trace, checks similar reports, and adds findings as notes.</p></div></article>
            <article><span className="step-number">3</span><div><h3>Track it to resolved</h3><p>Update status as the fix progresses and confirm related reports when they truly connect.</p></div></article>
          </div>
        </section>

        <section className="landing-section roles-section" id="for-teams">
          <div className="section-heading">
            <span className="section-kicker">ONE TEAM, CLEAR RESPONSIBILITIES</span>
            <h2>Made for testers<br />and <span>developers.</span></h2>
          </div>
          <div className="roles-grid">
            <article className="role-card tester-card"><div className="role-card-top"><span className="role-icon">T</span><span className="role-label">FOR TESTERS</span></div><h3>Make issues easy to reproduce.</h3><p>Turn observations into reports developers can act on, then follow progress through to resolution.</p><ul><li>Submit detailed error reports</li><li>Add reproduction steps</li><li>Search reports and track status</li><li>See the shared dashboard</li></ul></article>
            <article className="role-card developer-card"><div className="role-card-top"><span className="role-icon">D</span><span className="role-label">FOR DEVELOPERS</span></div><h3>Find the signal. Ship the fix.</h3><p>Use traces, notes, status updates, and similarity hints to focus debugging effort.</p><ul><li>Review error reports and traces</li><li>Add debugging notes</li><li>Update issue status</li><li>Confirm possibly related errors</li></ul></article>
          </div>
          <p className="demo-role-note">Demo note: role selection is open during signup. Production access should grant developer permissions through invitations or administrator approval.</p>
        </section>

        <section className="landing-cta">
          <span className="section-kicker">BETTER CONTEXT. BETTER COLLABORATION.</span>
          <h2>Start fixing with<br /><span>the full picture.</span></h2>
          <p>Bring testers and developers together around issues that are clear, searchable, and trackable.</p>
          <button className="button button-primary" type="button" onClick={() => navigate('/signup')}>Get started with LogLens <span aria-hidden="true">→</span></button>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <div className="footer-brand-block"><button className="brand" type="button" onClick={() => navigate('/')}><span className="brand-mark">L</span><span>LogLens</span></button><p>A clearer path from error to fix.</p></div>
          <div className="footer-links"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#for-teams">For teams</a><button type="button" onClick={() => navigate('/login')}>Log in</button></div>
          <button className="button button-secondary" type="button" onClick={() => navigate('/signup')}>Create an account →</button>
        </div>
        <div className="landing-footer-bottom"><span>© {new Date().getFullYear()} LogLens</span><span>Manual reporting · No automatic SDK collection</span></div>
      </footer>
    </div>
  )
}
