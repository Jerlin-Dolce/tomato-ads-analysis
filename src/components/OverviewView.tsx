import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Search } from 'lucide-react';
import type { IncrementalityData, OverviewData } from '../types';

interface Props {
  data: OverviewData;
  incrementality: IncrementalityData;
  cityFilter: string;
  onCityChange: (city: string) => void;
}

export function OverviewView({ data, incrementality, cityFilter, onCityChange }: Props) {
  const [search, setSearch] = useState('');
  const [bucketFilter, setBucketFilter] = useState<'All' | 'High-Discovery' | 'Core' | 'Incumbent'>('All');

  const filteredCampaigns = data.topCampaigns.filter((c) => {
    const matchesBucket = bucketFilter === 'All' || c.discovery_bucket === bucketFilter;
    const matchesQuery =
      !search.trim() ||
      c.restaurant_name.toLowerCase().includes(search.toLowerCase()) ||
      c.city_name.toLowerCase().includes(search.toLowerCase()) ||
      c.objective.toLowerCase().includes(search.toLowerCase());
    return matchesBucket && matchesQuery;
  });

  const { totals } = data;

  return (
    <div className="space-y-6">
      {/* Header & City Filter Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Ads Team Performance Overview
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            9 cities · 26 weeks (Jan 5 – Jul 5, 2026) · 360 restaurants · Staggered Boost rollout
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="city-select" className="text-xs font-medium text-ink-muted whitespace-nowrap">
            Market
          </label>
          <select
            id="city-select"
            value={cityFilter}
            onChange={(e) => onCityChange(e.target.value)}
            className="h-9 rounded-md border border-hairline bg-surface px-3 text-sm text-ink focus:border-tomato focus:outline-none"
          >
            <option value="All">All 9 Cities</option>
            {data.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Headline KPI strip — single hairline grid, no nested card sandwiches */}
      <div className="grid grid-cols-2 lg:grid-cols-5 border border-hairline bg-surface divide-y lg:divide-y-0 lg:divide-x divide-hairline rounded-lg overflow-hidden">
        <div className="p-4">
          <div className="text-xs text-ink-muted">Net GMV</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">
            ₹{totals.net_gmv_cr} Cr
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            {totals.delivered_orders.toLocaleString()} delivered
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Boost Ad Spend</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink">
            ₹{totals.ad_spend_lakh} L
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            CTR {totals.ctr}% · CPC ₹{totals.cpc}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Sales 7d ROAS (Naive)</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-caution">
            {totals.roas_7d}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Click + view-through
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">1d Click ROAS</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-control">
            {totals.roas_1d}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Canonical last-click
          </div>
        </div>
        <div className="p-4 col-span-2 lg:col-span-1 bg-tomato-soft/60">
          <div className="text-xs font-medium text-tomato">Causal DiD iROAS (9 cities)</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-tomato">
            {incrementality.headline.did_incremental_roas}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            95% CI {incrementality.headline.did_iroas_ci_low}–{incrementality.headline.did_iroas_ci_high}×
          </div>
        </div>
      </div>

      {/* Primary charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-surface border border-hairline rounded-lg p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Weekly Net GMV & Boost Ad Spend</h2>
              <p className="text-xs text-ink-muted">
                Vertical markers denote Early Rollout (Wk 7), Late Rollout (Wk 19), and Mumbai Dip (Wk 21)
              </p>
            </div>
            <div className="text-xs text-ink-muted tabular-nums">₹ Lakhs</div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value, name) => [`₹${Number(value ?? 0).toFixed(1)} L`, String(name ?? '')]}
                  labelFormatter={(l) => `Week ${l}`}
                  contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine x={7} stroke="#254A8A" strokeDasharray="3 3" label={{ value: 'Early W7', position: 'insideTopLeft', fontSize: 10, fill: '#254A8A' }} />
                <ReferenceLine x={19} stroke="#64748B" strokeDasharray="3 3" label={{ value: 'Late W19', position: 'insideTopLeft', fontSize: 10, fill: '#64748B' }} />
                <ReferenceLine x={21} stroke="#C82D24" strokeDasharray="2 2" label={{ value: 'W21 Dip', position: 'insideTopRight', fontSize: 10, fill: '#C82D24' }} />
                <Area type="monotone" dataKey="gmv_lakh" name="Net GMV (₹L)" stroke="#0F172A" fill="#E2E6EC" fillOpacity={0.55} strokeWidth={2} />
                <Area type="monotone" dataKey="ad_spend_lakh" name="Boost Spend (₹L)" stroke="#C82D24" fill="#FDF2F1" fillOpacity={0.8} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-surface border border-hairline rounded-lg p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-ink">Attribution Gap Over Time</h2>
            <p className="text-xs text-ink-muted">
              7-day click+view ROAS vs 1-day click-only ROAS (Boost active weeks)
            </p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.weeklyTrend.filter((w) => w.ad_spend_lakh > 0)} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[0, 4.5]} tickFormatter={(v) => `${v}×`} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value, name) => [`${value ?? 0}×`, String(name ?? '')]}
                  labelFormatter={(l) => `Week ${l}`}
                  contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={incrementality.headline.did_incremental_roas} stroke="#157347" strokeDasharray="4 4" label={{ value: `DiD ${incrementality.headline.did_incremental_roas}×`, position: 'insideBottomRight', fontSize: 10, fill: '#157347' }} />
                <Line type="monotone" dataKey="roas_7d" name="7d Click+View ROAS" stroke="#B45309" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="roas_1d" name="1d Click-Only ROAS" stroke="#254A8A" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* City Summary Bar + Table */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">City Cohort Summary</h2>
            <p className="text-xs text-ink-muted">
              4 early-rollout cities launched Week 7 · 5 late-rollout control cities launched Week 19
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
          <div className="lg:col-span-5 p-4 h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.citySummary} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 4 }}>
                <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `₹${v}L`} />
                <YAxis type="category" dataKey="city_name" width={82} tick={{ fontSize: 11, fill: '#0F172A' }} />
                <Tooltip formatter={(val) => [`₹${val ?? 0} L`, 'Net GMV']} contentStyle={{ fontSize: 12, borderColor: '#E2E6EC' }} />
                <Bar dataKey="gmv_lakh" fill="#254A8A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                  <th className="py-2.5 px-4">City</th>
                  <th className="py-2.5 px-3">Cohort</th>
                  <th className="py-2.5 px-3 text-right">Net GMV</th>
                  <th className="py-2.5 px-3 text-right">Spend</th>
                  <th className="py-2.5 px-3 text-right">7d ROAS</th>
                  <th className="py-2.5 px-3 text-right">1d ROAS</th>
                  <th className="py-2.5 px-4 text-right">CVR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.citySummary.map((c) => (
                  <tr
                    key={c.city_name}
                    onClick={() => onCityChange(c.city_name === cityFilter ? 'All' : c.city_name)}
                    className={`cursor-pointer transition-colors hover:bg-subtle/60 ${cityFilter === c.city_name ? 'bg-tomato-soft/70' : ''}`}
                  >
                    <td className="py-2 px-4 font-medium text-ink whitespace-nowrap">{c.city_name}</td>
                    <td className="py-2 px-3 text-xs text-ink-secondary whitespace-nowrap">
                      {c.cohort === 'early_rollout' ? 'Early · Wk 7' : 'Control · Wk 19'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">₹{c.gmv_lakh} L</td>
                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">₹{c.spend_lakh} L</td>
                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-caution">{c.roas_7d}×</td>
                    <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-control">{c.roas_1d}×</td>
                    <td className="py-2 px-4 text-right font-mono text-xs tabular-nums">{c.cvr_pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top Campaigns Table */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">Highest-Spend Boost Campaigns</h2>
            <p className="text-xs text-ink-muted">
              Notice how Incumbent restaurants show the highest view-through share inflating 7d ROAS
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-subtle rounded-md">
              {(['All', 'High-Discovery', 'Core', 'Incumbent'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setBucketFilter(b)}
                  className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    bucketFilter === b ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search restaurant..."
                className="h-8 pl-8 pr-3 text-xs border border-hairline rounded-md bg-surface focus:border-tomato focus:outline-none w-44"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-xs font-medium text-ink-muted bg-subtle/60">
                <th className="py-2.5 px-4">Restaurant</th>
                <th className="py-2.5 px-3">City</th>
                <th className="py-2.5 px-3">Bucket</th>
                <th className="py-2.5 px-3 text-right">Spend</th>
                <th className="py-2.5 px-3 text-right">CTR</th>
                <th className="py-2.5 px-3 text-right">CPC</th>
                <th className="py-2.5 px-3 text-right">1d ROAS</th>
                <th className="py-2.5 px-3 text-right">7d ROAS</th>
                <th className="py-2.5 px-4 text-right">View-Through %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredCampaigns.slice(0, 15).map((c) => (
                <tr key={c.campaign_id} className="hover:bg-subtle/50 transition-colors">
                  <td className="py-2 px-4 font-medium text-ink whitespace-nowrap">{c.restaurant_name}</td>
                  <td className="py-2 px-3 text-xs text-ink-secondary whitespace-nowrap">{c.city_name}</td>
                  <td className="py-2 px-3 text-xs text-ink-secondary whitespace-nowrap">{c.discovery_bucket}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">₹{Math.round(c.spend).toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">{c.ctr}%</td>
                  <td className="py-2 px-3 text-right font-mono text-xs tabular-nums">₹{c.cpc}</td>
                  <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-control">{c.roas_1d_click}×</td>
                  <td className="py-2 px-3 text-right font-mono text-xs tabular-nums text-caution">{c.roas_7d_naive}×</td>
                  <td className="py-2 px-4 text-right font-mono text-xs tabular-nums">{c.view_through_share}%</td>
                </tr>
              ))}
              {filteredCampaigns.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-sm text-ink-muted">
                    No campaigns match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Honest Data Source Disclosure */}
      <p className="text-xs text-ink-muted pt-1">
        Warehouse note: External release URL returned HTTP 404 during setup, so this live instance runs on a deterministic 9-city, 26-week calibrated SQLite warehouse (65,520 restaurant-day rows · 20,860 campaign-day rows). Drop official CSVs into <code className="font-mono text-ink-secondary">data/raw/</code> and run <code className="font-mono text-ink-secondary">scripts/load_tomato_ads_csv.ts</code> to swap datasets.
      </p>
    </div>
  );
}
