export type NavTab =
  | 'overview'
  | 'incrementality'
  | 'root-cause'
  | 'analyst'
  | 'restaurant'
  | 'questions'
  | 'models'
  | 'bonus'
  | 'readout';

export interface OverviewData {
  cities: string[];
  totals: {
    net_gmv_cr: number;
    delivered_orders: number;
    ad_spend_lakh: number;
    ctr: number;
    cpc: number;
    roas_7d: number;
    roas_1d: number;
    marketplace_cvr: number;
    aov_net: number;
    avg_eta: number;
  };
  weeklyTrend: Array<{
    week_num: number;
    gmv_lakh: number;
    delivered_orders: number;
    ad_spend_lakh: number;
    roas_7d: number;
    roas_1d: number;
    cvr_pct: number;
  }>;
  citySummary: Array<{
    city_name: string;
    cohort: string;
    boost_launch_week: number;
    gmv_lakh: number;
    orders: number;
    spend_lakh: number;
    roas_7d: number;
    roas_1d: number;
    ctr: number;
    cvr_pct: number;
  }>;
  topCampaigns: Array<{
    campaign_id: number;
    restaurant_name: string;
    city_name: string;
    discovery_bucket: string;
    objective: string;
    spend: number;
    clicks: number;
    ctr: number;
    cpc: number;
    roas_1d_click: number;
    roas_7d_naive: number;
    view_through_share: number;
  }>;
}

export interface IncrementalityData {
  headline: {
    naive_roas_7d: number;
    click_roas_1d: number;
    did_incremental_roas: number;
    did_iroas_ci_low: number;
    did_iroas_ci_high: number;
    sc_incremental_roas: number;
    order_lift_pct: number;
    order_lift_ci_low: number;
    order_lift_ci_high: number;
    incremental_orders: number;
    attributed_orders_7d: number;
    incremental_gmv_lakh: number;
    post_ad_spend_lakh: number;
    cannibalized_share_pct: number;
  };
  parallelTrends: {
    pre_slope_pct_per_week: number;
    p_value: number;
    verdict: 'PASS' | 'WARN';
    explanation: string;
  };
  cohortSeries: Array<{
    week_num: number;
    early_orders_idx: number;
    late_orders_idx: number;
    early_gmv_idx: number;
    late_gmv_idx: number;
    diff_log_orders_pct: number;
    early_avg_orders: number;
    late_avg_orders: number;
    early_ad_spend_lakh: number;
    late_ad_spend_lakh: number;
    phase: string;
  }>;
  eventStudy: Array<{
    week_num: number;
    rel_week: number;
    estimate_pct: number;
    ci_low_pct: number;
    ci_high_pct: number;
    is_pre: boolean;
  }>;
  syntheticControl: {
    weights: Array<{ city_name: string; weight: number }>;
    series: Array<{ week_num: number; treated_idx: number; synthetic_idx: number }>;
  };
  heterogeneity: Array<{
    bucket: string;
    restaurants: number;
    ad_spend_lakh: number;
    order_lift_pct: number;
    naive_roas_7d: number;
    click_roas_1d: number;
    incremental_roas: number;
    cannibalization_pct: number;
    recommendation: string;
  }>;
  methodComparison: Array<{ method: string; roas: number; note: string }>;
}

export interface RootCauseData {
  summary: {
    city: string;
    week: number;
    baseline_gmv_lakh: number;
    wk21_gmv_lakh: number;
    gmv_drop_lakh: number;
    gmv_drop_pct: number;
    checkout_error_baseline: number;
    checkout_error_wk21: number;
    eta_baseline_mins: number;
    eta_wk21_mins: number;
    rainy_days_wk21: number;
    rain_order_lift_pct: number;
  };
  decomposition: Array<{
    factor: string;
    baseline: number;
    week_21: number;
    change_pct: number;
    impact_lakh: number;
    share_of_dip_pct: number;
  }>;
  mumbaiWeeks: Array<{
    week_num: number;
    app_sessions: number;
    delivered_orders: number;
    gmv_lakh: number;
    marketplace_cvr: number;
    aov_net: number;
    rainy_days: number;
    avg_checkout_error_pct: number;
    avg_delivery_time_mins: number;
    avg_rider_availability_pct: number;
  }>;
  dailyTrace: Array<{
    date_id: string;
    week_num: number;
    day_of_week: string;
    app_sessions: number;
    delivered_orders: number;
    gmv_lakh: number;
    cvr_pct: number;
    rainfall_mm: number;
    checkout_error_pct: number;
    delivery_time_mins: number;
    rider_availability_pct: number;
  }>;
  cityWk21Comparison: Array<{
    city_name: string;
    wk21_gmv_lakh: number;
    base_gmv_lakh: number;
    gmv_change_pct: number;
    wk21_cvr: number;
    wk21_checkout_error: number;
    wk21_rainy_days: number;
  }>;
  priceTierDrill: Array<{
    price_tier: string;
    base_gmv_lakh: number;
    wk21_gmv_lakh: number;
    gmv_change_pct: number;
    base_cvr: number;
    wk21_cvr: number;
    wk21_checkout_err: number;
    wk21_eta_mins: number;
  }>;
  rainEffect: {
    dry: { avg_orders_per_rest: number; avg_sessions_per_rest: number; cvr_pct: number; avg_eta_mins: number; days_count: number };
    wet: { avg_orders_per_rest: number; avg_sessions_per_rest: number; cvr_pct: number; avg_eta_mins: number; days_count: number };
    order_lift_pct: number;
    verdict: string;
  };
}

export interface QuestionRow {
  id: number;
  category: string;
  question: string;
  value: string;
  answer: string;
  sql: string;
  rowCount: number;
}

export interface ModelsData {
  rowCounts: Array<{ tbl: string; cnt: number }>;
  testsPassed: number;
  testsTotal: number;
  checks: Array<{
    model: string;
    test: string;
    column: string;
    status: 'PASS' | 'FAIL';
    violations: number;
    description: string;
  }>;
  metadata: Record<string, string>;
  ambiguityDecisions: Array<{
    metric: string;
    ambiguity: string;
    decision: string;
    impact: string;
  }>;
  semanticYaml: string;
}

export interface RestaurantViewData {
  catalog: Array<{
    restaurant_id: number;
    restaurant_name: string;
    city_name: string;
    cuisine: string;
    segment: string;
    discovery_bucket: string;
    rating: number;
    price_tier: string;
    spend_k: number;
  }>;
  profile: {
    restaurant_id: number;
    restaurant_name: string;
    city_name: string;
    cuisine: string;
    segment: string;
    lifecycle_stage: string;
    discovery_bucket: string;
    price_tier: string;
    rating: number;
    boost_launch_week: number;
  };
  summary: {
    total_spend: number;
    total_orders: number;
    total_gmv: number;
    reported_roas_7d: number;
    estimated_iroas: number;
    reported_orders_7d: number;
    estimated_new_orders: number;
    estimated_overlap_orders: number;
    estimated_net_profit_after_food_cost: number;
    guidance: string;
  };
  weekly: Array<{
    week_num: number;
    delivered_orders: number;
    gmv_net: number;
    ad_spend: number;
    ad_clicks: number;
    attributed_orders_7d: number;
    attributed_orders_1d: number;
    est_incremental_orders: number;
    est_overlap_orders: number;
  }>;
}

export interface BonusData {
  optimizerBase: Array<{
    bucket: string;
    current_weekly_spend: number;
    base_iroas: number;
    naive_roas_7d: number;
    restaurants: number;
  }>;
  forecastSeries: Array<{
    week_num: number;
    actual_gmv_lakh: number | null;
    forecast_gmv_lakh: number | null;
    ci80_range: [number, number] | null;
    ci95_range: [number, number] | null;
  }>;
  forecastSlopePerWeekLakh: number;
  alerts: Array<{
    severity: 'Critical' | 'High' | 'Medium';
    city_name: string;
    week_num: number;
    metric: string;
    observed: string;
    baseline: string;
    z_score: number;
    note: string;
  }>;
}

export interface AskResult {
  answer: string;
  value: number | string | null;
  sql: string;
  status: 'answered' | 'ambiguous' | 'refused' | 'error';
  clarification_options?: string[];
  chart?: {
    type: 'bar' | 'line' | 'area' | 'none';
    xKey: string;
    yKey: string;
    title: string;
  };
  rows?: Array<Record<string, unknown>>;
}

export interface EvalCase {
  id: number;
  category: 'SQL Accuracy' | 'Multi-Table' | 'Ambiguity' | 'Safety';
  question: string;
  expectedType: 'numeric' | 'label' | 'ambiguous' | 'refused';
  expectedHint: string;
  knownFailureNote?: string;
}
