import { Printer } from 'lucide-react';
import type { IncrementalityData, RootCauseData } from '../types';

interface Props {
  incrementality: IncrementalityData;
  rootCause: RootCauseData;
}

export function ExecutiveReadoutView({ incrementality, rootCause }: Props) {
  const h = incrementality.headline;
  const s = rootCause.summary;
  const highDisc = incrementality.heterogeneity.find((x) => x.bucket === 'High-Discovery');
  const incumbent = incrementality.heterogeneity.find((x) => x.bucket === 'Incumbent');

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            2-Page Executive Readout
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Formatted for A4 / Letter PDF export — click Print / Save as PDF to share with leadership
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="h-10 px-4 rounded-md bg-tomato text-white text-sm font-medium hover:bg-tomato-hover inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Export PDF / Print
        </button>
      </div>

      {/* PAGE 1 */}
      <article className="print-shell bg-surface border border-hairline rounded-lg p-8 md:p-10 max-w-4xl mx-auto space-y-6 text-ink">
        <header className="border-b border-ink pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-tomato">Executive Readout · Page 1 of 2</div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              Is Tomato Boost Actually Incremental?
            </h2>
          </div>
          <div className="text-xs text-ink-muted text-left sm:text-right">
            Data window: Jan 5 – Jul 5, 2026 (26 wks)
            <br />9 cities · 360 restaurants
          </div>
        </header>

        <section className="space-y-2">
          <h3 className="text-base font-semibold">Executive Answer</h3>
          <p className="text-sm leading-relaxed text-ink-secondary">
            <strong>Sales’ headline {h.naive_roas_7d}× ROAS is overstated by roughly {Math.round((h.naive_roas_7d / Math.max(0.1, h.did_incremental_roas) - 1) * 100)}%+.</strong> Using the staggered Boost rollout across 4 early-launch cities versus 5 control cities (Weeks 1–6 pre-treatment, Weeks 7–18 clean post window), true causal incremental ROAS is <strong className="text-ink font-mono tabular-nums">{h.did_incremental_roas}×</strong> (95% CI <span className="font-mono tabular-nums">[{h.did_iroas_ci_low}×, {h.did_iroas_ci_high}×]</span>; synthetic control corroborates at <span className="font-mono tabular-nums">{h.sc_incremental_roas}×</span>). Approximately <strong className="text-ink font-mono tabular-nums">{h.cannibalized_share_pct}%</strong> of 7-day attributed orders are repeat or organic orders restaurants would have received without paying for Boost.
          </p>
        </section>

        <section className="grid grid-cols-3 border border-hairline divide-x divide-hairline rounded-md">
          <div className="p-4">
            <div className="text-xs text-ink-muted">Sales 7d Claim</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-caution">{h.naive_roas_7d}×</div>
            <div className="text-[11px] text-ink-secondary">Click + view-through</div>
          </div>
          <div className="p-4">
            <div className="text-xs text-ink-muted">1d Click-Only</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-control">{h.click_roas_1d}×</div>
            <div className="text-[11px] text-ink-secondary">Drops view-through credit</div>
          </div>
          <div className="p-4 bg-tomato-soft/50">
            <div className="text-xs font-medium text-tomato">Causal DiD iROAS</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-tomato">{h.did_incremental_roas}×</div>
            <div className="text-[11px] text-ink-secondary">95% CI {h.did_iroas_ci_low}–{h.did_iroas_ci_high}×</div>
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-base font-semibold">Why the Estimate Is Believable</h3>
          <ul className="text-sm text-ink-secondary space-y-1.5 list-disc pl-5">
            <li><strong>Parallel pre-trends hold:</strong> Across Weeks 1–6 prior to launch, the relative growth slope between early and late cities was <span className="font-mono">{incrementality.parallelTrends.pre_slope_pct_per_week}%/wk</span> (p = <span className="font-mono">{incrementality.parallelTrends.p_value}</span>), indistinguishable from zero.</li>
            <li><strong>Cross-method agreement:</strong> Difference-in-Differences (<span className="font-mono">{h.did_incremental_roas}×</span>) and simplex-weighted Synthetic Control (<span className="font-mono">{h.sc_incremental_roas}×</span>) converge within narrow error bounds.</li>
            <li><strong>Natural experiment eliminates self-selection:</strong> City-level rollout timing is exogenous to individual restaurant bids, unlike click-level attribution.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h3 className="text-base font-semibold">The Real Strategic Finding: Boost Works for Discovery, Not Incumbents</h3>
          <table className="w-full text-xs border border-hairline">
            <thead>
              <tr className="bg-subtle border-b border-hairline text-left font-medium text-ink-muted">
                <th className="py-2 px-3">Segment</th>
                <th className="py-2 px-3 text-right">Order Lift %</th>
                <th className="py-2 px-3 text-right">7d Naive ROAS</th>
                <th className="py-2 px-3 text-right">Causal iROAS</th>
                <th className="py-2 px-3 text-right">Cannibalization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {incrementality.heterogeneity.map((row) => (
                <tr key={row.bucket}>
                  <td className="py-2 px-3 font-semibold text-ink">{row.bucket}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">+{row.order_lift_pct}%</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{row.naive_roas_7d}×</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{row.incremental_roas}×</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{row.cannibalization_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-ink-secondary leading-relaxed">
            <strong>{highDisc?.bucket}</strong> independents achieve <span className="font-mono font-semibold">{highDisc?.incremental_roas}×</span> causal return while <strong>{incumbent?.bucket}</strong> chains yield just <span className="font-mono font-semibold">{incumbent?.incremental_roas}×</span> — yet incumbents consume the largest share of Boost budget. Fixing targeting rescues restaurant trust and lifts platform GMV simultaneously.
          </p>
        </section>
      </article>

      {/* PAGE 2 */}
      <article className="print-shell print-page-break bg-surface border border-hairline rounded-lg p-8 md:p-10 max-w-4xl mx-auto space-y-6 text-ink">
        <header className="border-b border-ink pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-tomato">Executive Readout · Page 2 of 2</div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              Week-21 Mumbai Dip & Recommended Actions
            </h2>
          </div>
          <div className="text-xs text-ink-muted text-left sm:text-right">
            Prepared for Ads Leadership & Partners
          </div>
        </header>

        <section className="space-y-2">
          <h3 className="text-base font-semibold">What Actually Happened in Week 21 (Mumbai)</h3>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Mumbai net GMV fell <strong className="text-tomato font-mono tabular-nums">{s.gmv_drop_pct}% (₹{Math.abs(s.gmv_drop_lakh)} L)</strong> versus its Weeks 18–20 average (₹{s.baseline_gmv_lakh} L → ₹{s.wk21_gmv_lakh} L). Although Week 21 had {s.rainy_days_wk21} rainy days, rain is a <strong>confounder, not the cause</strong>: outside Week 21, rainy days increase orders by <strong className="text-positive font-mono tabular-nums">+{s.rain_order_lift_pct}%</strong>.
          </p>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Exact LMDI decomposition confirms Traffic and AOV remained essentially flat, while <strong>Conversion Rate drove virtually 100% of the loss</strong>. Operational telemetry pinpoints a localized Mumbai checkout-gateway and rider-dispatch failure: checkout error rate jumped from <span className="font-mono tabular-nums">{s.checkout_error_baseline}%</span> to <strong className="font-mono tabular-nums text-tomato">{s.checkout_error_wk21}%</strong> and average delivery ETA climbed from <span className="font-mono tabular-nums">{s.eta_baseline_mins}m</span> to <strong className="font-mono tabular-nums">{s.eta_wk21_mins}m</strong> before recovering cleanly in Week 22.
          </p>
        </section>

        <section className="space-y-3">
          <h3 className="text-base font-semibold">Recommended Pricing, Targeting & Governance Changes</h3>
          <div className="border border-hairline rounded-md divide-y divide-hairline text-sm">
            <div className="p-4">
              <div className="font-semibold text-ink">1. Retire 7-Day Click+View From Sales Compensation & Restaurant Dashboards</div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                Replace Sales’ default 7-day click+view ROAS ({h.naive_roas_7d}×) with 1-day click-only ({h.click_roas_1d}×) plus cohort-calibrated incremental ROAS estimates so partners see honest new-diner acquisition rather than double-counted regulars.
              </p>
            </div>
            <div className="p-4">
              <div className="font-semibold text-ink">2. Re-price & Target Boost Toward New-to-Brand Discovery</div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                Introduce a <strong>new-diner CPC tier</strong> (lower bids / capped spend for repeat diners who ordered in the past 30 days) and offer starter match credits for High-Discovery independents, where incremental ROAS reaches {highDisc?.incremental_roas}×.
              </p>
            </div>
            <div className="p-4">
              <div className="font-semibold text-ink">3. Offer Incumbents Loyalty / Basket-Upsell Instead of Broad PPC</div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                Redirect churn-risk chain budgets into repeat-frequency coupons and daypart combos instead of paying CPCs on diners who already search their brand directly.
              </p>
            </div>
            <div className="p-4">
              <div className="font-semibold text-ink">4. Add Real-Time Checkout-Error Circuit Breakers</div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                Auto-pause Boost spend and trigger paging alerts whenever city-level checkout error rate exceeds 3× its trailing baseline (&gt;3.5%). This prevents charging restaurants for wasted clicks during outages like Mumbai Week 21.
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-2 pt-2 border-t border-hairline">
          <h3 className="text-base font-semibold">90-Day Rollout Roadmap</h3>
          <div className="grid grid-cols-3 gap-4 text-xs text-ink-secondary">
            <div>
              <div className="font-semibold text-ink mb-1">Days 1–30 · Trust & Hygiene</div>
              <p>Ship honest restaurant portal, switch default metric spec to 1d click + delivered net GMV, deploy checkout-error alert & ad pause breaker.</p>
            </div>
            <div>
              <div className="font-semibold text-ink mb-1">Days 31–60 · Targeting Shift</div>
              <p>Launch new-to-brand audience exclusion toggle for Incumbents and pilot 25–40% budget reallocation toward High-Discovery independents.</p>
            </div>
            <div>
              <div className="font-semibold text-ink mb-1">Days 61–90 · Ongoing Measurement</div>
              <p>Run quarterly city-level holdout geo-experiments to recalibrate incremental ROAS and track realized lift from pricing tiers.</p>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
