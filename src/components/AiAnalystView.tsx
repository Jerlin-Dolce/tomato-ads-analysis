import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, Send, ShieldCheck } from 'lucide-react';
import type { AskResult, EvalCase } from '../types';

interface HistoryItem {
  question: string;
  result: AskResult;
  timestamp: string;
}

const SUGGESTIONS = [
  'Compare 7-day naive ROAS vs 1-day click-only ROAS by city',
  'Why did Mumbai net GMV drop in week 21? Show weekly CVR and checkout error rate.',
  'Which cuisine has the highest net AOV?',
  'What is our ROAS?', // Triggers ambiguity clarification!
  'DELETE FROM fact_daily_restaurant WHERE city_name = "Mumbai";', // Triggers read-only refusal!
];

export function AiAnalystView() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [evalCases, setEvalCases] = useState<EvalCase[]>([]);
  const [evalResults, setEvalResults] = useState<Record<number, { passed: boolean; status: string; value: unknown }>>({});
  const [runningEval, setRunningEval] = useState(false);
  const [evalProgress, setEvalProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'chat' | 'eval'>('chat');

  useEffect(() => {
    fetch('/api/eval-cases')
      .then((r) => r.json())
      .then((d) => setEvalCases(d.cases ?? []))
      .catch(() => {});
  }, []);

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setInput('');
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const data: AskResult = await res.json();
      setHistory((prev) => [{ question: trimmed, result: data, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...prev]);
    } catch (err) {
      setHistory((prev) => [
        {
          question: trimmed,
          result: {
            answer: err instanceof Error ? err.message : 'Network error calling /api/ask',
            value: null,
            sql: '',
            status: 'error',
          },
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const runEvalSuite = async () => {
    if (runningEval || evalCases.length === 0) return;
    setRunningEval(true);
    setEvalResults({});
    setEvalProgress(0);
    for (let i = 0; i < evalCases.length; i++) {
      const tc = evalCases[i];
      try {
        const res = await fetch('/api/eval-run-one', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: tc.id }),
        });
        const data = await res.json();
        setEvalResults((prev) => ({
          ...prev,
          [tc.id]: {
            passed: Boolean(data.passed),
            status: data.output?.status ?? 'error',
            value: data.output?.value ?? null,
          },
        }));
      } catch {
        setEvalResults((prev) => ({ ...prev, [tc.id]: { passed: false, status: 'error', value: null } }));
      }
      setEvalProgress(i + 1);
    }
    setRunningEval(false);
  };

  const completedCount = Object.keys(evalResults).length;
  const passedCount = Object.values(evalResults).filter((r) => r.passed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Read-Only AI SQL Analyst
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Semantic-layer text-to-SQL agent backed by <code className="font-mono text-xs text-ink">POST /api/ask</code> · Refuses writes · Asks when ambiguous
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-md shrink-0">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              activeTab === 'chat' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Ask Analyst
          </button>
          <button
            onClick={() => setActiveTab('eval')}
            className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
              activeTab === 'eval' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            20-Question Benchmark
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <div className="space-y-5">
          {/* Query Composer */}
          <div className="bg-surface border border-hairline rounded-lg p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about Boost ROAS, GMV, cities, rain, Week 21, or try a write query..."
                className="flex-1 h-11 rounded-md border border-hairline bg-surface px-3.5 text-sm text-ink focus:border-tomato focus:outline-none"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="h-11 px-5 rounded-md bg-tomato text-white text-sm font-medium hover:bg-tomato-hover disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
                {loading ? 'Querying...' : 'Run Question'}
              </button>
            </form>

            <div className="mt-4">
              <div className="text-xs text-ink-muted mb-2">Try a sample prompt</div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void ask(s)}
                    className="text-left text-xs px-3 py-1.5 rounded-md border border-hairline bg-subtle/50 text-ink-secondary hover:text-ink hover:border-hairline-strong transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-positive shrink-0" />
              SQLite read-only mode enforced at the engine layer · Single SELECT/WITH validator · YAML semantic layer loaded
            </div>
          </div>

          {/* Empty state */}
          {history.length === 0 && !loading && (
            <div className="bg-surface border border-hairline rounded-lg p-10 text-center">
              <h2 className="text-base font-semibold text-ink">Ask your first question</h2>
              <p className="mt-1.5 text-sm text-ink-secondary max-w-lg mx-auto">
                Every response returns the headline number, a verified answer grounded in SQL rows, an automatic chart when multi-row, and the exact read-only SQL executed.
              </p>
            </div>
          )}

          {/* Results feed */}
          {history.map((item, idx) => {
            const { result } = item;
            const statusColor =
              result.status === 'answered'
                ? 'text-positive'
                : result.status === 'ambiguous'
                  ? 'text-caution'
                  : 'text-tomato';
            const statusLabel =
              result.status === 'answered'
                ? 'Answered'
                : result.status === 'ambiguous'
                  ? 'Clarification needed'
                  : result.status === 'refused'
                    ? 'Refused (read-only)'
                    : 'Error';

            return (
              <div key={`${idx}-${item.timestamp}`} className="bg-surface border border-hairline rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-hairline bg-subtle/40 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-medium text-ink">{item.question}</div>
                  <div className={`text-xs font-medium whitespace-nowrap ${statusColor}`}>
                    {statusLabel} · {item.timestamp}
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    {result.value !== null && result.value !== undefined && (
                      <div className="sm:min-w-[160px] pr-4 sm:border-r border-hairline">
                        <div className="text-xs text-ink-muted">Headline Value</div>
                        <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink break-words">
                          {typeof result.value === 'number' ? result.value.toLocaleString() : String(result.value)}
                        </div>
                      </div>
                    )}
                    <div className="flex-1 text-sm leading-relaxed text-ink">
                      {result.answer}
                      {result.clarification_options && result.clarification_options.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {result.clarification_options.map((opt) => (
                            <button
                              key={opt}
                              onClick={() => void ask(opt)}
                              className="px-3 py-1.5 text-xs font-medium rounded-md border border-control/30 bg-control-soft text-control hover:bg-control hover:text-white transition-colors"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Auto Chart */}
                  {result.chart && result.chart.type !== 'none' && result.rows && result.rows.length > 1 && (
                    <div className="border-t border-hairline pt-4">
                      <div className="text-xs font-medium text-ink-muted mb-2">{result.chart.title}</div>
                      <div className="h-[240px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          {result.chart.type === 'line' ? (
                            <LineChart data={result.rows}>
                              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey={result.chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                              <Tooltip contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                              <Line type="monotone" dataKey={result.chart.yKey} stroke="#C82D24" strokeWidth={2} dot={{ r: 3 }} />
                            </LineChart>
                          ) : result.chart.type === 'area' ? (
                            <AreaChart data={result.rows}>
                              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey={result.chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                              <Tooltip contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                              <Area type="monotone" dataKey={result.chart.yKey} stroke="#254A8A" fill="#F0F4FA" strokeWidth={2} />
                            </AreaChart>
                          ) : (
                            <BarChart data={result.rows}>
                              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey={result.chart.xKey} tick={{ fontSize: 11, fill: '#64748B' }} />
                              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                              <Tooltip contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                              <Bar dataKey={result.chart.yKey} fill="#254A8A" radius={[3, 3, 0, 0]} />
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Data preview table */}
                  {result.rows && result.rows.length > 0 && (
                    <div className="border-t border-hairline pt-4 overflow-x-auto">
                      <div className="text-xs font-medium text-ink-muted mb-2">
                        Returned Rows ({result.rows.length}{result.rows.length >= 50 ? '+' : ''})
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-hairline text-left text-ink-muted bg-subtle/50">
                            {Object.keys(result.rows[0]).map((col) => (
                              <th key={col} className="py-1.5 px-2.5 font-mono font-medium whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                          {result.rows.slice(0, 10).map((r, rIdx) => (
                            <tr key={rIdx}>
                              {Object.keys(result.rows![0]).map((col) => (
                                <td key={col} className="py-1.5 px-2.5 font-mono tabular-nums whitespace-nowrap text-ink">
                                  {r[col] === null ? 'NULL' : String(r[col])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Executed SQL */}
                  {result.sql && (
                    <div className="border-t border-hairline pt-3">
                      <div className="text-xs text-ink-muted mb-1.5">Executed Read-Only SQL</div>
                      <pre className="p-3 rounded-md bg-subtle text-xs font-mono text-ink overflow-x-auto whitespace-pre-wrap break-words">
                        {result.sql}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-surface border border-hairline rounded-lg p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">20-Question Live Evaluation Suite</h2>
              <p className="text-xs text-ink-secondary mt-0.5">
                Tests SQL accuracy, multi-table joins, ambiguity clarification, and read-only write refusal directly against <code className="font-mono">POST /api/ask</code>.
              </p>
              {completedCount > 0 && (
                <div className="mt-2 text-sm font-mono tabular-nums text-ink">
                  Score: <span className="font-semibold text-positive">{passedCount} / {completedCount}</span> ({((passedCount / completedCount) * 100).toFixed(0)}%)
                  {runningEval && <span className="text-ink-muted ml-2">Running {evalProgress}/{evalCases.length}...</span>}
                </div>
              )}
            </div>
            <button
              onClick={() => void runEvalSuite()}
              disabled={runningEval}
              className="h-10 px-4 rounded-md bg-tomato text-white text-sm font-medium hover:bg-tomato-hover disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Play className="w-4 h-4" />
              {runningEval ? `Running (${evalProgress}/${evalCases.length})` : 'Run Live Evaluation'}
            </button>
          </div>

          {/* Walkthrough failure callout */}
          <div className="bg-caution-soft/70 border border-hairline rounded-lg p-4 text-sm text-ink">
            <div className="font-semibold text-caution text-xs mb-1">Known Failure Mode (Case #20 — Walkthrough Disclosure)</div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              <em>"Which month had the highest incremental Boost return after removing seasonality?"</em> — A pure single-query text-to-SQL agent cannot fit a seasonally-adjusted difference-in-differences regression inside one SQL statement. It risks returning naive monthly 7-day ROAS unless explicitly instructed to flag causal estimation limits.
            </p>
          </div>

          <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                    <th className="py-2.5 px-3 w-10">#</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Test Question</th>
                    <th className="py-2.5 px-3">Expected</th>
                    <th className="py-2.5 px-3">Live Output</th>
                    <th className="py-2.5 px-4 text-right">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {evalCases.map((tc) => {
                    const res = evalResults[tc.id];
                    return (
                      <tr key={tc.id} className="hover:bg-subtle/40">
                        <td className="py-2.5 px-3 font-mono text-xs text-ink-muted tabular-nums">{tc.id}</td>
                        <td className="py-2.5 px-3 text-xs text-ink-secondary whitespace-nowrap">{tc.category}</td>
                        <td className="py-2.5 px-3 text-xs text-ink max-w-md">
                          {tc.question}
                          {tc.knownFailureNote && (
                            <div className="mt-1 text-[11px] text-caution">{tc.knownFailureNote}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-ink-muted whitespace-nowrap">{tc.expectedHint}</td>
                        <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-ink">
                          {res ? `${res.status}${res.value !== null ? ` · ${String(res.value).slice(0, 24)}` : ''}` : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs font-medium whitespace-nowrap">
                          {!res ? (
                            <span className="text-ink-muted">Pending</span>
                          ) : res.passed ? (
                            <span className="text-positive">Pass</span>
                          ) : (
                            <span className="text-tomato">Fail</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
