import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RootCauseData } from '../types';

interface Props {
  data: RootCauseData;
}

export function RootCauseView({ data }: Props) {
  const s = data.summary;

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Week-21 Root Cause Analysis — Mumbai GMV Dip
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Exact LMDI decomposition (GMV = Traffic × CVR × AOV) separating real checkout outage causation from rain correlation
        </p>
      </div>

      {/* Headline findings */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-hairline bg-surface divide-y lg:divide-y-0 lg:divide-x divide-hairline rounded-lg overflow-hidden">
        <div className="p-4 bg-tomato-soft/60">
          <div className="text-xs font-medium text-tomato">Net GMV Impact (Wk 21)</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-tomato">
            {s.gmv_drop_pct}%
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            ₹{Math.abs(s.gmv_drop_lakh)} L vs Wks 18–20 avg
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Checkout Error Spike</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-tomato">
            {s.checkout_error_wk21}%
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            Up from {s.checkout_error_baseline}% baseline
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Delivery ETA Spike</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-caution">
            {s.eta_wk21_mins}m
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            Up from {s.eta_baseline_mins}m baseline
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Rain Confounder Test</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-positive">
            +{s.rain_order_lift_pct}%
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Rain increases orders (not cause)
          </div>
        </div>
      </div>

      {/* LMDI Decomposition */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bg-surface border border-hairline rounded-lg p-5">
          <h2 className="text-base font-semibold text-ink">GMV Decomposition (LMDI ₹ Lakhs Impact)</h2>
          <p className="text-xs text-ink-muted mb-4">
            Conversion Rate explains virtually the entire Week-21 drop; Traffic and AOV remained flat
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.decomposition} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="factor" tick={{ fontSize: 11, fill: '#0F172A' }} />
                <YAxis tickFormatter={(v) => `₹${v}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip formatter={(val) => [`₹${val ?? 0} L`, 'LMDI Impact']} contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                <ReferenceLine y={0} stroke="#0F172A" />
                <Bar dataKey="impact_lakh" radius={[3, 3, 0, 0]}>
                  {data.decomposition.map((entry) => (
                    <Cell key={entry.factor} fill={entry.factor.includes('Conversion') ? '#C82D24' : '#254A8A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-6 bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="text-base font-semibold text-ink">Exact Factor Contribution Table</h2>
            <p className="text-xs text-ink-muted">Baseline = Mumbai Weeks 18–20 average (₹{s.baseline_gmv_lakh} L/wk)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2.5 px-4">Driver</th>
                  <th className="py-2.5 px-3 text-right">Baseline</th>
                  <th className="py-2.5 px-3 text-right">Week 21</th>
                  <th className="py-2.5 px-3 text-right">Delta %</th>
                  <th className="py-2.5 px-4 text-right">₹ Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.decomposition.map((d) => (
                  <tr key={d.factor}>
                    <td className="py-3 px-4 font-medium text-ink">{d.factor}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                      {d.factor.includes('Traffic') ? d.baseline.toLocaleString() : d.factor.includes('CVR') ? `${d.baseline}%` : `₹${d.baseline}`}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">
                      {d.factor.includes('Traffic') ? d.week_21.toLocaleString() : d.factor.includes('CVR') ? `${d.week_21}%` : `₹${d.week_21}`}
                    </td>
                    <td className={`py-3 px-3 text-right font-mono text-xs tabular-nums font-medium ${d.change_pct < -5 ? 'text-tomato' : 'text-ink-secondary'}`}>
                      {d.change_pct > 0 ? '+' : ''}{d.change_pct}%
                    </td>
                    <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums font-semibold ${d.impact_lakh < -5 ? 'text-tomato' : 'text-ink-secondary'}`}>
                      ₹{d.impact_lakh} L
                    </td>
                  </tr>
                ))}
                <tr className="bg-subtle/60 font-semibold">
                  <td className="py-2.5 px-4 text-ink">Total Net GMV</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">₹{s.baseline_gmv_lakh} L</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">₹{s.wk21_gmv_lakh} L</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-tomato">{s.gmv_drop_pct}%</td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-tomato">₹{s.gmv_drop_lakh} L</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3.5 border-t border-hairline bg-positive-soft/60 text-xs text-ink">
            <strong>Correlation vs causation:</strong> {data.rainEffect.verdict}
          </div>
        </div>
      </div>

      {/* Daily Outage Trace (Weeks 20-22) */}
      <div className="bg-surface border border-hairline rounded-lg p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink">Mumbai Daily Trace (Weeks 20–22)</h2>
          <p className="text-xs text-ink-muted">
            Checkout error rate spikes tightly in lockstep with daily GMV collapse during Week 21, then recovers fully in Week 22
          </p>
        </div>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.dailyTrace} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date_id" tickFormatter={(v) => String(v).slice(5)} tick={{ fontSize: 10, fill: '#64748B' }} />
              <YAxis yAxisId="left" tickFormatter={(v) => `₹${v}L`} tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#C82D24' }} />
              <Tooltip contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar yAxisId="left" dataKey="gmv_lakh" name="Daily Net GMV (₹L)" fill="#CBD2DC" radius={[2, 2, 0, 0]} />
              <Line yAxisId="right" type="monotone" dataKey="checkout_error_pct" name="Checkout Error %" stroke="#C82D24" strokeWidth={2.5} dot={{ r: 2.5 }} />
              <Line yAxisId="right" type="monotone" dataKey="cvr_pct" name="Marketplace CVR %" stroke="#254A8A" strokeWidth={2} dot={{ r: 2 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Peer Cities & Price-Tier Drill-Down */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="text-base font-semibold text-ink">All-City Week-21 Comparison</h2>
            <p className="text-xs text-ink-muted">No other market experienced a checkout error surge or GMV dip</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2 px-4">City</th>
                  <th className="py-2 px-3 text-right">GMV Δ %</th>
                  <th className="py-2 px-3 text-right">CVR</th>
                  <th className="py-2 px-3 text-right">Checkout Err</th>
                  <th className="py-2 px-4 text-right">Rain Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.cityWk21Comparison.map((c) => (
                  <tr key={c.city_name} className={c.city_name === 'Mumbai' ? 'bg-tomato-soft/70 font-semibold' : ''}>
                    <td className="py-2 px-4 text-ink">{c.city_name}</td>
                    <td className={`py-2 px-3 text-right font-mono text-xs tabular-nums ${c.gmv_change_pct < -10 ? 'text-tomato' : 'text-positive'}`}>
                      {c.gmv_change_pct > 0 ? '+' : ''}{c.gmv_change_pct}%
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">{c.wk21_cvr}%</td>
                    <td className={`py-2 px-3 text-right font-mono text-xs tabular-nums ${c.wk21_checkout_error > 5 ? 'text-tomato' : 'text-ink-secondary'}`}>
                      {c.wk21_checkout_error}%
                    </td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums">{c.wk21_rainy_days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-hairline">
            <h2 className="text-base font-semibold text-ink">Mumbai Segment Drill-Down (Price Tier)</h2>
            <p className="text-xs text-ink-muted">Premium & Mid restaurants suffered the steepest checkout-error and ETA shock</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2 px-4">Price Tier</th>
                  <th className="py-2 px-3 text-right">GMV Δ %</th>
                  <th className="py-2 px-3 text-right">CVR (Base → W21)</th>
                  <th className="py-2 px-3 text-right">Err %</th>
                  <th className="py-2 px-4 text-right">ETA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.priceTierDrill.map((p) => (
                  <tr key={p.price_tier}>
                    <td className="py-3 px-4 font-medium text-ink">{p.price_tier}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-tomato font-semibold">{p.gmv_change_pct}%</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{p.base_cvr}% → {p.wk21_cvr}%</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-tomato">{p.wk21_checkout_err}%</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{p.wk21_eta_mins}m</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
