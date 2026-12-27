import { ArrowDown, ArrowUpRight, Radio, Waypoints } from "lucide-react";

const repository = "https://github.com/HarishKarthickS/Qubic-Risk-Radar";
const steps = [
  ["Connect a feed", "Register your EasyConnect alert and point it at the webhook endpoint on your instance."],
  ["Review a match", "Find incidents by severity, status, title, protocol or wallet. Open the record to review its linked events."],
  ["Record the outcome", "Acknowledge or resolve incidents in the workspace so their current status is easy to find."],
];

export default function Home() {
  return (
    <div className="site">
      <header className="site-head">
        <a className="site-brand" href="#top"><Radio size={22} aria-hidden="true" /> Qubic Risk Radar</a>
        <a className="site-source" href={repository}>Source code <ArrowUpRight size={15} aria-hidden="true" /></a>
      </header>
      <main id="top">
        <section className="hero">
          <div className="hero-copy">
            <p className="product-type">Self-hosted monitoring for Qubic</p>
            <h1>Trace a signal to its source.</h1>
            <p>Turn EasyConnect events into an incident queue with linked transaction evidence. Review the match, record its status, and give your team a clear place to pick up the investigation.</p>
            <div className="hero-actions">
              <a className="setup-link" href={`${repository}/blob/main/README.md#local-run`}>Self-hosting guide <ArrowUpRight size={18} aria-hidden="true" /></a>
              <a className="workflow-link" href="#workflow">See the workflow <ArrowDown size={16} aria-hidden="true" /></a>
            </div>
          </div>
          <figure className="evidence-preview">
            <figcaption><Waypoints size={19} aria-hidden="true" /> Example incident record</figcaption>
            <div className="preview-content">
              <div className="preview-tags"><span>Warning</span><span>Open</span></div>
              <h2>Transfer above threshold</h2>
              <dl>
                <div><dt>Rule type</dt><dd>WhaleTransfer</dd></div>
                <div><dt>Linked event</dt><dd>Transfer</dd></div>
                <div><dt>Transaction</dt><dd><code>demo-transfer-id</code></dd></div>
              </dl>
            </div>
          </figure>
        </section>
        <section id="workflow" className="workflow">
          <h2>From feed to incident</h2>
          <div className="workflow-steps">
            {steps.map(([title, detail]) => <article key={title}><h3>{title}</h3><p>{detail}</p></article>)}
          </div>
        </section>
        <section className="hosting">
          <h2>Run it on your infrastructure</h2>
          <p>Use Docker Compose to run the FastAPI service, operator workspace, PostgreSQL and Redis. Configure verified email for workspace access and connect your own EasyConnect feed.</p>
          <a href={`${repository}/blob/main/DEPLOY.md`}>Deployment notes <ArrowUpRight size={15} aria-hidden="true" /></a>
        </section>
      </main>
      <footer className="site-footer"><span>Qubic Risk Radar</span><a href={`${repository}/blob/main/LICENSE`}>MIT License</a></footer>
    </div>
  );
}
