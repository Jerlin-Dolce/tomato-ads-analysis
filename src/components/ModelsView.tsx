import { useState } from 'react';
import type { ModelsData } from '../types';

interface Props {
  data: ModelsData;
}

export function ModelsView({ data }: Props) {
  const [subTab, setSubTab] = useState<'tests' | 'ambiguities' | 'yaml'>('tests');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Data Models, Tests & Semantic Layer
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Star schema in SQLite · {data.testsPassed}/{data.testsTotal} live dbt-style integrity checks passing · YAML metric definitions
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-subtle rounded-md shrink-0">
          {[
            { id: 'tests', label: 'Models & Tests' },
            { id: 'ambiguities', label: 'Spec Decisions' },
            { id: 'yaml', label: 'Semantic YAML' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as 'tests' | 'ambiguities' | 'yaml')}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                subTab === t.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table Row Counts Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {data.rowCounts.map((r) => (
          <div key={r.tbl} className="bg-surface border border-hairline rounded-lg p-3.5">
            <div className="font-mono text-xs text-ink-muted truncate">{r.tbl}</div>
            <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink">
              {r.cnt.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {subTab === 'tests' && (
        <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Live Data Quality Assertions</h2>
              <p className="text-xs text-ink-muted">Executed against the live SQLite warehouse on every load</p>
            </div>
            <div className="font-mono text-sm font-semibold tabular-nums text-positive">
              {data.testsPassed} / {data.testsTotal} passing
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2.5 px-4">Model</th>
                  <th className="py-2.5 px-3">Test Type</th>
                  <th className="py-2.5 px-3">Column</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-right">Violations</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.checks.map((c, idx) => (
                  <tr key={`${c.model}-${c.column}-${idx}`} className="hover:bg-subtle/40">
                    <td className="py-2.5 px-4 font-mono text-xs text-ink whitespace-nowrap">{c.model}</td>
                    <td className="py-2.5 px-3 text-xs text-ink-secondary whitespace-nowrap">{c.test}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-ink-secondary whitespace-nowrap">{c.column}</td>
                    <td className="py-2.5 px-3 text-xs text-ink-secondary">{c.description}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">{c.violations}</td>
                    <td className={`py-2.5 px-4 text-right text-xs font-semibold whitespace-nowrap ${c.status === 'PASS' ? 'text-positive' : 'text-tomato'}`}>
                      {c.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'ambiguities' && (
        <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="text-base font-semibold text-ink">Metric Spec Ambiguities & Documented Choices</h2>
            <p className="text-xs text-ink-muted">Explicitly resolving intentional ambiguities from the brief across SQL marts and the AI analyst</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2.5 px-4">Metric</th>
                  <th className="py-2.5 px-3">Ambiguity in Spec</th>
                  <th className="py-2.5 px-3">Canonical Decision</th>
                  <th className="py-2.5 px-4">Measured Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.ambiguityDecisions.map((a) => (
                  <tr key={a.metric} className="align-top">
                    <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">{a.metric}</td>
                    <td className="py-3 px-3 text-xs text-ink-secondary leading-relaxed">{a.ambiguity}</td>
                    <td className="py-3 px-3 text-xs text-ink leading-relaxed font-medium">{a.decision}</td>
                    <td className="py-3 px-4 text-xs text-ink-secondary leading-relaxed">{a.impact}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'yaml' && (
        <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="text-base font-semibold text-ink">semantic/tomato_ads_metrics.yaml</h2>
            <p className="text-xs text-ink-muted">Injected directly into the AI analyst system prompt for metric consistency</p>
          </div>
          <pre className="p-5 text-xs font-mono text-ink bg-subtle/40 overflow-x-auto max-h-[540px] leading-relaxed">
            {data.semanticYaml}
          </pre>
        </div>
      )}
    </div>
  );
}
