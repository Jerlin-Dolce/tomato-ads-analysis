import { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BonusData } from '../types';

interface Props {
  data: BonusData;
}

export function BonusView({ data }: Props) {
  // Interactive reallocation % shifted from Incumbent -> High-Discovery
  const [shiftPct, setShiftPct] = useState(40);

  const inc = data.optimizerBase.find((b) => b.bucket === 'Incumbent')!;
  const core = data.optimizerBase.find((b) => b.bucket === 'Core')!;
  const disc = data.optimizerBase.find((b) => b.bucket === 'High-Discovery')!;

  const shiftInr = inc.current_weekly_spend * (shiftPct / 100);

  // Diminishing-returns square-root concave elasticity so we never naively claim infinite linear lift!
  const calcIncGmv = (spend: number, baseSpend: number, baseIroas: number) => {
    if (spend <= 0 || baseSpend <= 0) return 0;
    const ratio = spend / baseSpend;
    // Concave response: elasticity = 0.72
    return baseSpend * baseIroas * Math.pow(ratio, 0.72);
  };

  const baseWeeklyIncGmv =
    calcIncGmv(inc.current_weekly_spend, inc.current_weekly_spend, inc.base_iroas) +
    calcIncGmv(core.current_weekly_spend, core.current_weekly_spend, core.base_iroas) +
    calcIncGmv(disc.current_weekly_spend, disc.current_weekly_spend, disc.base_iroas);

  const newIncSpend = inc.current_weekly_spend - shiftInr;
  const newDiscSpend = disc.current_weekly_spend + shiftInr;

  const newWeeklyIncGmv =
    calcIncGmv(newIncSpend, inc.current_weekly_spend, inc.base_iroas) +
    calcIncGmv(core.current_weekly_spend, core.current_weekly_spend, core.base_iroas) +
    calcIncGmv(newDiscSpend, disc.current_weekly_spend, disc.base_iroas);

  const totalWeeklySpend = inc.current_weekly_spend + core.current_weekly_spend + disc.current_weekly_spend;
  const weeklyGainInr = newWeeklyIncGmv - baseWeeklyIncGmv;
  const newPortfolioIroas = newWeeklyIncGmv / Math.max(1, totalWeeklySpend);
  const basePortfolioIroas = baseWeeklyIncGmv / Math.max(1, totalWeeklySpend);

  const optimizerChart = [
    {
      segment: 'High-Discovery',
      current_lakh: Number((disc.current_weekly_spend / 1e5).toFixed(2)),
      proposed_lakh: Number((newDiscSpend / 1e5).toFixed(2)),
    },
    {
      segment: 'Core',
      current_lakh: Number((core.current_weekly_spend / 1e5).toFixed(2)),
      proposed_lakh: Number((core.current_weekly_spend / 1e5).toFixed(2)),
    },
    {
      segment: 'Incumbent',
      current_lakh: Number((inc.current_weekly_spend / 1e5).toFixed(2)),
      proposed_lakh: Number((newIncSpend / 1e5).toFixed(2)),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Budget Optimiser, Forecast & Anomaly Alerts
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Bonus decision tools built directly on the warehouse’s causal iROAS estimates and trailing baselines
        </p>
      </div>

      {/* 1. Interactive Budget Optimiser */}
      <div className="bg-surface border border-hairline rounded-lg p-5 space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">01. Diminishing-Returns Budget Optimiser</h2>
            <p className="text-xs text-ink-muted">
              Same total weekly budget (₹{(totalWeeklySpend / 1e5).toFixed(2)} L/wk) · Shifts spend from low-iROAS Incumbents to High-Discovery independents (concave elasticity γ=0.72)
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-ink-muted whitespace-nowrap">Reallocate from Incumbents:</span>
            <input
              type="range"
              min={0}
              max={60}
              step={5}
              value={shiftPct}
              onChange={(e) => setShiftPct(Number(e.target.value))}
              className="w-32 accent-tomato"
            />
            <span className="font-mono text-sm font-semibold tabular-nums text-tomato w-10 text-right">
              {shiftPct}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 grid grid-cols-2 border border-hairline rounded-lg divide-y divide-x divide-hairline overflow-hidden">
            <div className="p-4">
              <div className="text-xs text-ink-muted">Current Blended iROAS</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">
                {basePortfolioIroas.toFixed(2)}×
              </div>
            </div>
            <div className="p-4 bg-positive-soft/60">
              <div className="text-xs font-medium text-positive">Optimised iROAS</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-positive">
                {newPortfolioIroas.toFixed(2)}×
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-ink-muted">Weekly Spend Shifted</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">
                ₹{(shiftInr / 1e5).toFixed(2)} L
              </div>
            </div>
            <div className="p-4 bg-positive-soft/60">
              <div className="text-xs font-medium text-positive">Extra Incremental GMV</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-positive">
                +₹{(weeklyGainInr / 1e5).toFixed(2)} L/wk
              </div>
            </div>
          </div>
          <div className="lg:col-span-7 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={optimizerChart}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="segment" tick={{ fontSize: 12, fill: '#0F172A' }} />
                <YAxis tickFormatter={(v) => `₹${v}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => [`₹${val ?? 0} L/wk`, '']} contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="current_lakh" name="Current Spend (₹L/wk)" fill="#CBD2DC" radius={[3, 3, 0, 0]} />
                <Bar dataKey="proposed_lakh" name="Proposed Spend (₹L/wk)" fill="#157347" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 2. 8-Week GMV Forecast with Uncertainty Intervals */}
      <div className="bg-surface border border-hairline rounded-lg p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink">02. Platform Net GMV Forecast (Weeks 27–34)</h2>
          <p className="text-xs text-ink-muted">
            Trend forecast fit excluding the Week-21 Mumbai outage (+₹{data.forecastSlopePerWeekLakh} L/wk underlying slope) with 80% and 95% prediction bands
          </p>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.forecastSeries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis domain={['auto', 'auto']} tickFormatter={(v) => `₹${v}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="ci95_range" name="95% Prediction Band" fill="#E2E6EC" stroke="none" fillOpacity={0.75} />
              <Area type="monotone" dataKey="ci80_range" name="80% Prediction Band" fill="#CBD2DC" stroke="none" fillOpacity={0.85} />
              <Line type="monotone" dataKey="actual_gmv_lakh" name="Actual Net GMV (₹L)" stroke="#0F172A" strokeWidth={2.2} dot={{ r: 2 }} connectNulls={false} />
              <Line type="monotone" dataKey="forecast_gmv_lakh" name="Forecast Net GMV (₹L)" stroke="#C82D24" strokeWidth={2.2} strokeDasharray="5 3" dot={{ r: 2.5 }} connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Automated Anomaly Alerts */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline">
          <h2 className="text-base font-semibold text-ink">03. Automated Anomaly Alerts</h2>
          <p className="text-xs text-ink-muted">Rolling 4-week z-score monitor across all 9 cities (|z| &gt; 3.2 threshold)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                <th className="py-2.5 px-4">Severity</th>
                <th className="py-2.5 px-3">City / Week</th>
                <th className="py-2.5 px-3">Metric</th>
                <th className="py-2.5 px-3 text-right">Observed</th>
                <th className="py-2.5 px-3 text-right">4-wk Base</th>
                <th className="py-2.5 px-3 text-right">z-score</th>
                <th className="py-2.5 px-4">Diagnosis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {data.alerts.map((a, idx) => (
                <tr key={idx} className="hover:bg-subtle/40">
                  <td className={`py-2.5 px-4 text-xs font-semibold whitespace-nowrap ${
                    a.severity === 'Critical' ? 'text-tomato' : a.severity === 'High' ? 'text-caution' : 'text-control'
                  }`}>
                    {a.severity}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-ink whitespace-nowrap">
                    {a.city_name} · W{a.week_num}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-ink-secondary whitespace-nowrap">{a.metric}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-medium">{a.observed}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-ink-muted">{a.baseline}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">{a.z_score > 0 ? `+${a.z_score}` : a.z_score}</td>
                  <td className="py-2.5 px-4 text-xs text-ink-secondary">{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
