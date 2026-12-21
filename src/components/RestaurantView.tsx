import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RestaurantViewData } from '../types';

interface Props {
  data: RestaurantViewData;
  onSelectRestaurant: (id: number) => void;
}

export function RestaurantView({ data, onSelectRestaurant }: Props) {
  const { profile, summary, weekly, catalog } = data;
  const activeWeeks = weekly.filter((w) => w.ad_spend > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Partner Restaurant View — Honest Ad Performance
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Transparently separates likely net-new diners from orders your regulars would have placed anyway
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="rest-select" className="text-xs font-medium text-ink-muted whitespace-nowrap">
            Partner
          </label>
          <select
            id="rest-select"
            value={profile.restaurant_id}
            onChange={(e) => onSelectRestaurant(Number(e.target.value))}
            className="h-9 rounded-md border border-hairline bg-surface px-3 text-sm text-ink max-w-[280px] focus:border-tomato focus:outline-none"
          >
            {catalog.map((r) => (
              <option key={r.restaurant_id} value={r.restaurant_id}>
                {r.restaurant_name} ({r.discovery_bucket})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Partner Profile Line (Zero-pill clean text metadata) */}
      <div className="text-sm text-ink-secondary flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold text-ink">{profile.restaurant_name}</span>
        <span aria-hidden="true">·</span>
        <span>{profile.city_name}</span>
        <span aria-hidden="true">·</span>
        <span>{profile.cuisine}</span>
        <span aria-hidden="true">·</span>
        <span>{profile.segment} ({profile.lifecycle_stage})</span>
        <span aria-hidden="true">·</span>
        <span>{profile.price_tier} tier</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">{profile.rating}★ rating</span>
        <span aria-hidden="true">·</span>
        <span>{profile.discovery_bucket} cohort</span>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-hairline bg-surface divide-y lg:divide-y-0 lg:divide-x divide-hairline rounded-lg overflow-hidden">
        <div className="p-4">
          <div className="text-xs text-ink-muted">Your Boost Spend</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            ₹{summary.total_spend.toLocaleString()}
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            Total net GMV ₹{summary.total_gmv.toLocaleString()}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Reported 7d ROAS</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-caution">
            {summary.reported_roas_7d}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            {summary.reported_orders_7d.toLocaleString()} claimed orders
          </div>
        </div>
        <div className="p-4 bg-tomato-soft/50">
          <div className="text-xs font-medium text-tomato">Estimated Incremental ROAS</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-tomato">
            {summary.estimated_iroas}×
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary tabular-nums">
            ~{summary.estimated_new_orders.toLocaleString()} net-new orders
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-ink-muted">Estimated Regular Overlap</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-ink">
            {summary.estimated_overlap_orders.toLocaleString()}
          </div>
          <div className="mt-0.5 text-xs text-ink-secondary">
            Orders likely placed organically
          </div>
        </div>
      </div>

      {/* Guidance note */}
      <div className={`border border-hairline rounded-lg p-4 text-sm ${
        summary.estimated_iroas >= 1.5 ? 'bg-positive-soft/60' : summary.estimated_iroas >= 1.0 ? 'bg-caution-soft/60' : 'bg-tomato-soft/60'
      }`}>
        <div className="font-semibold text-ink mb-1">Recommended Boost Strategy for {profile.restaurant_name}</div>
        <p className="text-sm text-ink-secondary">{summary.guidance}</p>
        <p className="mt-1 text-xs text-ink-muted font-mono tabular-nums">
          Illustrative contribution after 58% food/ops cost & ad spend: ₹{summary.estimated_net_profit_after_food_cost.toLocaleString()}
        </p>
      </div>

      {/* Stacked Bar: Net-New vs Regular Overlap */}
      <div className="bg-surface border border-hairline rounded-lg p-5">
        <h2 className="text-base font-semibold text-ink">Weekly Ad-Claimed Orders: Net-New vs Organic Overlap</h2>
        <p className="text-xs text-ink-muted mb-4">
          Based on your peer cohort’s staggered-rollout causal lift factor ({summary.estimated_iroas}× iROAS)
        </p>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activeWeeks} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#E2E6EC" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="week_num" tickFormatter={(v) => `W${v}`} tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderColor: '#E2E6EC', borderRadius: 6, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="est_incremental_orders" stackId="a" name="Estimated Net-New Orders" fill="#157347" />
              <Bar dataKey="est_overlap_orders" stackId="a" name="Likely Organic Overlap" fill="#CBD2DC" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
