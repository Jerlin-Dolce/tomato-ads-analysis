import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  ErrorBar,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { IncrementalityData } from '../types';

interface Props {
  data: IncrementalityData;
}

export function IncrementalityView({ data }: Props) {
  const [chartTab, setChartTab] = useState<'cohort' | 'event' | 'synthetic'>('cohort');
  const h = data.headline;

  const eventChartData = data.eventStudy.map((e) => ({
    ...e,
    errRange: [e.estimate_pct - e.ci_low_pct, e.ci_high_pct - e.estimate_pct],
  }));

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Causal Incrementality & Staggered Rollout
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Difference-in-Differences (4 early cities vs 5 control cities · Weeks 1–6 pre vs Weeks 7–18 post) cross-checked with Synthetic Control
        </p>
      </div>

      {/* Verdict Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-hairline bg-surface divide-y lg:divide-y-0 lg:divide-x divide-hairline rounded-lg overflow-hidden">
        <div className="p-4">
          <div className="text-xs text-ink-muted">Naive 7d ROAS (Sales)</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-caution">
            {h.naive_roas_7d}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">Click + view-through</div>
        </div>
        <div className="p-4 bg-tomato-soft/60">
          <div className="text-xs font-medium text-tomato">Causal DiD iROAS</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-tomato">
            {h.did_incremental_roas}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            95% CI [{h.did_iroas_ci_low}×, {h.did_iroas_ci_high}×]
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Cannibalized Share</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            {h.cannibalized_share_pct}%
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            {h.incremental_orders.toLocaleString()} net-new of {h.attributed_orders_7d.toLocaleString()}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Parallel Trends Check</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-positive">
            {data.parallelTrends.verdict} (p={data.parallelTrends.p_value})
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            Pre slope {data.parallelTrends.pre_slope_pct_per_week}% / wk
          </div>
        </div>
      </div>

      {/* Main Econometric Chart Switcher */}
      <div className="bg-surface border border-hairline rounded-lg p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-ink">
              {chartTab === 'cohort' && 'Indexed Order Trajectory: Early Rollout vs Control'}
              {chartTab === 'event' && 'Dynamic Event-Study Coefficients (Relative to Week 6)'}
              {chartTab === 'synthetic' && 'Synthetic Control Robustness Check (Simplex-Weighted Donors)'}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              {chartTab === 'cohort' && 'Pre-treatment Weeks 1–6 indexed to 100. Divergence opens strictly after Boost launches in Week 7.'}
              {chartTab === 'event' && '95% confidence bars cross 0% across Weeks 1–6, validating parallel trends before treatment.'}
              {chartTab === 'synthetic' && `Synthetic control yields ${h.sc_incremental_roas}× iROAS, closely corroborating DiD (${h.did_incremental_roas}×).`}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-subtle rounded-md shrink-0">
            {[
              { id: 'cohort', label: 'Cohort Trends' },
              { id: 'event', label: 'Event Study' },
              { id: 'synthetic', label: 'Synthetic Control' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setChartTab(tab.id as 'cohort' | 'event' | 'synthetic')}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  chartTab === tab.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[320px] w-full">
          {chartTab === 'cohort' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.cohortSeries} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(v, name) => [typeof v === 'number' ? v.toFixed(1) : String(v ?? ''), String(name ?? '')]}
                  labelFormatter={(l) => `Week ${l}`}
                  contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceArea x1={1} x2={6} fill="#F1F3F6" fillOpacity={0.7} />
                <ReferenceLine x={7} stroke="#C82D24" strokeDasharray="4 4" label={{ value: 'Early Launch W7', position: 'insideTopLeft', fontSize: 10, fill: '#C82D24' }} />
                <ReferenceLine x={19} stroke="#64748B" strokeDasharray="4 4" label={{ value: 'Control Launch W19', position: 'insideTopLeft', fontSize: 10, fill: '#475569' }} />
                <Line type="monotone" dataKey="early_orders_idx" name="Early Rollout (4 cities)" stroke="#C82D24" strokeWidth={2.5} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="late_orders_idx" name="Late Control (5 cities)" stroke="#254A8A" strokeWidth={2.5} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          )}

          {chartTab === 'event' && (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={eventChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val) => (typeof val === 'number' ? [`${val.toFixed(2)}%`, 'DiD Order Lift'] : ['', ''])}
                  labelFormatter={(l) => `Week ${l} (rel. ${Number(l) - 7})`}
                  contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }}
                />
                <ReferenceLine y={0} stroke="#0F172A" strokeWidth={1.2} />
                <ReferenceLine x={6.5} stroke="#C82D24" strokeDasharray="4 4" label={{ value: 'Treatment Start', position: 'insideTopLeft', fontSize: 10, fill: '#C82D24' }} />
                <Line type="monotone" dataKey="estimate_pct" name="Point Estimate (%)" stroke="#C82D24" strokeWidth={2} dot={{ r: 3.5, fill: '#C82D24' }}>
                  <ErrorBar dataKey="errRange" width={4} strokeWidth={1.5} stroke="#475569" direction="y" />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          )}

          {chartTab === 'synthetic' && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.syntheticControl.series} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={7} stroke="#C82D24" strokeDasharray="4 4" label={{ value: 'Boost Launch W7', position: 'insideTopLeft', fontSize: 10, fill: '#C82D24' }} />
                <Line type="monotone" dataKey="treated_idx" name="Treated Early Cohort" stroke="#C82D24" strokeWidth={2.5} dot={{ r: 2.5 }} />
                <Line type="monotone" dataKey="synthetic_idx" name="Synthetic Control" stroke="#157347" strokeWidth={2.5} strokeDasharray="5 3" dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <p className="mt-3 text-xs text-ink-secondary">{data.parallelTrends.explanation}</p>
      </div>

      {/* Method Comparison + Synthetic Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-surface border border-hairline rounded-lg p-5">
          <h2 className="text-base font-semibold text-ink">Method Comparison: Naive vs Causal ROAS</h2>
          <p className="text-xs text-ink-muted mb-4">
            Every methodological tightening removes bias until only net-new incremental revenue remains
          </p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.methodComparison} layout="vertical" margin={{ left: 24, right: 24 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 4]} tickFormatter={(v) => `${v}×`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis type="category" dataKey="method" width={132} tick={{ fontSize: 11, fill: '#0F172A' }} />
                <Tooltip formatter={(val) => [`${val ?? 0}×`, 'ROAS']} contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                <ReferenceLine x={1.0} stroke="#0F172A" strokeDasharray="3 3" label={{ value: 'Break-even 1×', position: 'insideTop', fontSize: 10, fill: '#0F172A' }} />
                <Bar dataKey="roas" fill="#C82D24" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface border border-hairline rounded-lg p-5">
          <h2 className="text-base font-semibold text-ink">Synthetic Control Donor Weights</h2>
          <p className="text-xs text-ink-muted mb-4">
            Non-negative simplex weights fit on pre-treatment Weeks 1–6
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted">
                <th className="py-2">Control City</th>
                <th className="py-2 text-right">Weight</th>
                <th className="py-2 pl-4 w-32">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {data.syntheticControl.weights.map((w) => (
                <tr key={w.city_name}>
                  <td className="py-2.5 text-ink font-medium">{w.city_name}</td>
                  <td className="py-2.5 text-right font-mono text-xs tabular-nums">{(w.weight * 100).toFixed(1)}%</td>
                  <td className="py-2.5 pl-4">
                    <div className="h-2 w-full bg-subtle rounded overflow-hidden">
                      <div className="h-full bg-control" style={{ width: `${Math.min(100, w.weight * 100)}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Segment Heterogeneity — The Real Strategic Insight */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline">
          <h2 className="text-base font-semibold text-ink">Who Actually Benefits? Segment-Level Incrementality</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Boost works powerfully for High-Discovery independents, while Established Chains mostly buy their own organic repeat orders
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                <th className="py-2.5 px-4">Restaurant Bucket</th>
                <th className="py-2.5 px-3 text-right">Restaurants</th>
                <th className="py-2.5 px-3 text-right">DiD Window Spend</th>
                <th className="py-2.5 px-3 text-right">Order Lift %</th>
                <th className="py-2.5 px-3 text-right">7d Naive</th>
                <th className="py-2.5 px-3 text-right">1d Click</th>
                <th className="py-2.5 px-3 text-right">Causal iROAS</th>
                <th className="py-2.5 px-3 text-right">Cannibalized</th>
                <th className="py-2.5 px-4">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {data.heterogeneity.map((row) => (
                <tr key={row.bucket} className="hover:bg-subtle/40">
                  <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">{row.bucket}</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{row.restaurants}</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">₹{row.ad_spend_lakh} L</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-positive">+{row.order_lift_pct}%</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-caution">{row.naive_roas_7d}×</td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-control">{row.click_roas_1d}×</td>
                  <td className={`py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums ${row.incremental_roas >= 1.5 ? 'text-positive' : row.incremental_roas >= 1.0 ? 'text-ink' : 'text-tomato'}`}>
                    {row.incremental_roas}×
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{row.cannibalization_pct}%</td>
                  <td className="py-3 px-4 text-xs text-ink-secondary whitespace-nowrap">{row.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
