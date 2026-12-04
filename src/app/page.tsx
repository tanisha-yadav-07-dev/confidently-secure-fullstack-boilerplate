import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <nav className="nav" aria-label="Main navigation">
        <Link className="brand" href="/" aria-label="SecureStack home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>SECURESTACK</span>
        </Link>
        <a className="nav-link" href="https://github.com/tanisha-yadav-07-dev/confidently-secure-fullstack-boilerplate">
          GitHub <span aria-hidden="true">↗</span>
        </a>
      </nav>

      <section className="hero">
        <p className="eyebrow"><span className="pulse" /> SECURITY-FIRST SAAS FOUNDATION</p>
        <h1>Build SaaS.<br /><span>Start secure.</span></h1>
        <p className="lede">
          A considered full-stack foundation with authentication, server-side
          verification, and secure integration patterns—so you can focus on
          building the product.
        </p>
        <div className="actions">
          <a className="button button-primary" href="https://github.com/tanisha-yadav-07-dev/confidently-secure-fullstack-boilerplate">
            Explore the code <span aria-hidden="true">↗</span>
          </a>
          <a className="button button-secondary" href="#foundation">Explore foundation</a>
        </div>
        <div className="hero-note"><span className="line" /> No secrets in the client. No trust in client-side claims.</div>
      </section>

      <section className="foundation" id="foundation">
        <div className="section-heading">
          <p className="eyebrow">THE FOUNDATION</p>
          <h2>Security belongs in the architecture.</h2>
        </div>
        <div className="feature-grid">
          <article className="feature"><span className="number">01</span><h3>Identity</h3><p>Supabase Auth with server-validated users and cookie-based sessions.</p></article>
          <article className="feature"><span className="number">02</span><h3>Verification</h3><p>Turnstile tokens are verified by the server, never trusted from the browser.</p></article>
          <article className="feature"><span className="number">03</span><h3>Boundaries</h3><p>Secrets stay server-side. Database access is governed by explicit RLS policies.</p></article>
          <article className="feature"><span className="number">04</span><h3>Integrations</h3><p>Payments, commerce, AI, and webhooks are added behind verified server routes.</p></article>
        </div>
      </section>

      <footer className="footer"><span>SECURESTACK / STARTER</span><span>Built for thoughtful shipping.</span></footer>
    </main>
  );
}