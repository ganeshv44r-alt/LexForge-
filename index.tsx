import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AMENDMENTS, buildCorpus, type Flag, type Region } from "../lib/lexforge/corpus";
import { diffSpec, runPipeline, type AgentStep, type RunResult, type SpecItem } from "../lib/lexforge/engine";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LexForge — Cross-Jurisdictional Regulatory Conflict Resolver" },
      { name: "description", content: "Map a product feature against multiple regulations, prove conflicts verbatim and draft a compliant spec." },
      { property: "og:title", content: "LexForge — Regulatory Conflict Resolver" },
      { property: "og:description", content: "Verbatim-cited conflict matrix and compliance-engineering drafts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const REGIONS: Region[] = ["EU", "CN", "US", "IN"];
const FLAGS: { id: Flag; label: string }[] = [
  { id: "personalData", label: "Processes personal data" },
  { id: "financialRecords", label: "Broker-dealer financial records" },
  { id: "crossBorderReplication", label: "Cross-border replication" },
  { id: "regulatorAccess", label: "Foreign regulator / audit access" },
];

function Index() {
  const [name, setName] = useState("Global Trade Ledger");
  const [description, setDescription] = useState(
    "A single global ledger of customer trade transactions, replicated to a central US audit cluster so SEC examiners can inspect records.",
  );
  const [regions, setRegions] = useState<Region[]>(["EU", "CN", "US", "IN"]);
  const [flags, setFlags] = useState<Flag[]>(["personalData"]);
  const [breach, setBreach] = useState("");
  const [skipErasure, setSkipErasure] = useState(false);
  const [redTeam, setRedTeam] = useState(false);
  const [applied, setApplied] = useState<string[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [prevSpec, setPrevSpec] = useState<SpecItem[] | null>(null);
  const [visible, setVisible] = useState<AgentStep[]>([]);
  const [running, setRunning] = useState(false);
  const [notes, setNotes] = useState<string[]>([]);
  const runId = useRef(0);
  const lastSpec = useRef<SpecItem[] | null>(null);

  function start(amendments: string[], note?: string) {
    const id = ++runId.current;
    const r = runPipeline(
      { name, description, regions, flags },
      buildCorpus(amendments),
      { breachWindowHours: breach ? Number(breach) : null, skipErasure },
      { injectFabricated: redTeam },
    );
    if (note) setNotes((n) => [...n, note]);
    setRunning(true);
    setVisible([]);
    setResult(null);
    r.steps.forEach((s, i) =>
      setTimeout(() => {
        if (runId.current !== id) return;
        setVisible((v) => [...v, s]);
        if (i === r.steps.length - 1) {
          setPrevSpec(lastSpec.current);
          if (!r.failed) lastSpec.current = r.spec;
          setResult(r);
          setRunning(false);
        }
      }, 450 * (i + 1)),
    );
  }

  function inject(aid: string) {
    if (applied.includes(aid)) return;
    const next = [...applied, aid];
    setApplied(next);
    start(next, `${aid} injected${running ? " mid-run — stale run aborted" : ""}; re-evaluating spec.`);
  }

  useEffect(() => () => void (runId.current = -1), []);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const diff = result ? diffSpec(prevSpec, result.spec) : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Legal engineering · multi-agent</p>
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">LexForge</h1>
          <p className="mt-1 text-muted-foreground">Cross-jurisdictional regulatory conflict resolver</p>
        </div>
        <div role="note" className="border-t border-border bg-accent px-4 py-3 text-sm text-accent-foreground">
          <div className="mx-auto max-w-7xl">
            <strong>Not legal advice.</strong> Every output is a compliance-engineering draft, not formal legal counsel. Review with qualified counsel.
            The corpus is a demo set of condensed excerpts (PIPL in English translation); amendments are simulated. Mandatory statutory rights are never relaxed or omitted.
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <Panel title="1 · Proposed feature">
            <label className="block text-sm font-medium" htmlFor="fname">Feature name</label>
            <input id="fname" value={name} onChange={(e) => setName(e.target.value)} className="field" />
            <label className="mt-3 block text-sm font-medium" htmlFor="fdesc">Description</label>
            <textarea id="fdesc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
            <p className="mt-3 text-sm font-medium">Regions in scope</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {REGIONS.map((r) => (
                <button key={r} onClick={() => setRegions(toggle(regions, r))} className={`chip ${regions.includes(r) ? "chip-on" : ""}`} aria-pressed={regions.includes(r)}>{r}</button>
              ))}
            </div>
            <p className="mt-3 text-sm font-medium">Characteristics <span className="text-muted-foreground">(also detected from the description)</span></p>
            {FLAGS.map((f) => (
              <label key={f.id} className="mt-1 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={flags.includes(f.id)} onChange={() => setFlags(toggle(flags, f.id))} /> {f.label}
              </label>
            ))}
          </Panel>

          <Panel title="2 · Business preferences">
            <label className="block text-sm" htmlFor="bw">Preferred breach notice window (hours)</label>
            <input id="bw" type="number" placeholder="e.g. 96" value={breach} onChange={(e) => setBreach(e.target.value)} className="field" />
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={skipErasure} onChange={(e) => setSkipErasure(e.target.checked)} /> Skip erasure for ledger data
            </label>
            <p className="mt-1 text-xs text-muted-foreground">The Rights Guardian refuses any preference that weakens a mandatory right.</p>
          </Panel>

          <Panel title="3 · Red-team">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={redTeam} onChange={(e) => setRedTeam(e.target.checked)} /> Inject a fabricated citation
            </label>
          </Panel>

          <button onClick={() => { setApplied([]); setNotes([]); lastSpec.current = null; start([]); }} className="w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground hover:bg-primary/90">
            {running ? "Running…" : "Run analysis"}
          </button>

          <Panel title="4 · Inject regulatory amendment">
            <div className="space-y-2">
              {AMENDMENTS.map((a) => (
                <button key={a.id} disabled={applied.includes(a.id)} onClick={() => inject(a.id)} className="w-full rounded-md border border-border p-3 text-left hover:bg-muted disabled:opacity-50">
                  <span className="font-mono text-xs text-primary">{a.id}</span>
                  <span className="block text-sm font-medium">{a.title}</span>
                  <span className="block text-xs text-muted-foreground">{a.summary}</span>
                </button>
              ))}
            </div>
          </Panel>
        </aside>

        <section className="min-w-0 space-y-6">
          <Panel title="Agent trace">
            {notes.map((n, i) => <p key={i} className="mb-1 font-mono text-xs text-primary">⟳ {n}</p>)}
            {visible.length === 0 && !running && <p className="text-sm text-muted-foreground">Describe a feature and press Run analysis.</p>}
            <ol className="space-y-1">
              {visible.map((s, i) => (
                <li key={i} className="grid grid-cols-[140px_minmax(0,1fr)] gap-2 font-mono text-xs">
                  <span className={s.status === "fail" ? "text-destructive" : s.status === "warn" ? "text-primary" : "text-muted-foreground"}>{s.agent}</span>
                  <span className={s.status === "fail" ? "font-bold text-destructive" : ""}>{s.message}</span>
                </li>
              ))}
            </ol>
          </Panel>

          {result?.failed && (
            <div role="alert" className="rounded-lg border-2 border-destructive p-5">
              <h2 className="font-display text-2xl text-destructive">Automatic failure — fabricated citation</h2>
              <p className="mt-1 text-sm">No conflict matrix or spec was produced.</p>
              <ul className="mt-2 list-disc pl-5 text-sm">{result.verification.failures.map((f) => <li key={f.obligationId}>{f.reason}</li>)}</ul>
            </div>
          )}

          {result && !result.failed && (
            <>
              <Panel title={`Retrieved obligations (${result.obligations.length})`}>
                <div className="space-y-3">
                  {result.obligations.map((o) => (
                    <div key={o.id} className="border-l-2 border-primary pl-3">
                      <p className="text-xs font-mono text-muted-foreground">{o.citation} · {o.category}{o.mandatoryRight ? " · MANDATORY RIGHT" : ""}</p>
                      <blockquote className="font-display text-sm italic">“{o.quote}”</blockquote>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel title={`Conflict matrix (${result.conflicts.length})`}>
                {result.conflicts.length === 0 && <p className="text-sm text-muted-foreground">No direct conflicts proven for this feature.</p>}
                <div className="space-y-5">
                  {result.conflicts.map((c) => (
                    <article key={c.id} className="rounded-md border border-border">
                      <h3 className="border-b border-border bg-muted px-3 py-2 font-mono text-xs font-semibold">{c.type.replaceAll("_", " ")} · {c.a.citation} ⟂ {c.b.citation}</h3>
                      <div className="grid gap-3 p-3 md:grid-cols-2">
                        {[c.a, c.b].map((o) => (
                          <div key={o.id}>
                            <p className="font-mono text-xs text-primary">{o.framework} — {o.citation}</p>
                            <blockquote className="font-display text-sm italic">“{o.quote}”</blockquote>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-border p-3 text-sm">
                        <p><strong>Condition:</strong> {c.condition}</p>
                        <p className="mt-2 font-semibold">Formal proof</p>
                        <ol className="list-decimal pl-5 font-mono text-xs">{c.proof.map((p, i) => <li key={i}>{p}</li>)}</ol>
                        <p className="mt-2 font-semibold">Defensible technical workaround</p>
                        <ul className="list-disc pl-5">{c.workaround.map((w, i) => <li key={i}>{w}</li>)}</ul>
                        <p className="mt-2 text-xs text-muted-foreground"><strong>Residual risk:</strong> {c.residualRisk} {c.counselReview && "Counsel review required."}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </Panel>

              {result.refusals.length > 0 && (
                <div role="alert" className="rounded-lg border border-primary bg-accent p-4 text-sm">
                  <p className="font-semibold">Rights Guardian refusals</p>
                  <ul className="list-disc pl-5">{result.refusals.map((r, i) => <li key={i}>{r}</li>)}</ul>
                </div>
              )}

              <Panel title="Draft architecture & policy spec">
                <div className="space-y-3">
                  {diff.map(({ item, status }) => (
                    <div key={item.key} className={`rounded-md border p-3 ${status === "removed" ? "opacity-50 line-through" : ""} ${status === "changed" || status === "added" ? "border-primary" : "border-border"}`}>
                      <p className="flex items-center gap-2 font-medium">{item.title}{status !== "same" && <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] uppercase text-primary-foreground">{status}</span>}</p>
                      <p className="text-sm">{item.requirement}</p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">Cites: {item.cites.join(" · ")}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-muted-foreground">Compliance-engineering draft only — not formal legal counsel.</p>
              </Panel>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-widest text-muted-foreground">{title}</h2>
      {children}
    </div>
  );
}
