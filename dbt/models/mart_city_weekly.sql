-- dbt model: marts/mart_city_weekly.sql
-- Grain: 1 row per city per week (9 cities x 26 weeks = 234 rows)
-- Canonical choices:
--   - delivered_orders = total_orders - cancelled_orders (excludes cancellations)
--   - gmv_net = gmv_gross * (1 - avg_discount_pct / 100)
--   - marketplace_cvr = delivered_orders / app_sessions
--   - ad_cvr_1d = attributed_orders_1d / ad_clicks
--   - roas_1d_click = attributed_gmv_1d / ad_spend (canonical non-causal default)
--   - roas_7d_naive = attributed_gmv_7d / ad_spend (Sales headline metric)

SELECT
  c.city_id,
  c.city_name,
  c.region,
  c.tier,
  c.cohort,
  c.boost_launch_week,
  f.week_num,
  MAX(f.is_boost_active_city) AS is_boost_active,
  COUNT(DISTINCT CASE WHEN f.is_rainy_day = 1 THEN f.date_id END) AS rainy_days,
  ROUND(AVG(f.rainfall_mm), 2) AS avg_rainfall_mm,
  COUNT(DISTINCT CASE WHEN cal.is_festival = 1 THEN f.date_id END) AS festival_days,
  SUM(f.app_sessions) AS app_sessions,
  SUM(f.total_orders) AS total_orders,
  SUM(f.cancelled_orders) AS cancelled_orders,
  SUM(f.delivered_orders) AS delivered_orders,
  ROUND(SUM(f.gmv_gross), 2) AS gmv_gross,
  ROUND(SUM(f.gmv_net), 2) AS gmv_net,
  SUM(f.ad_impressions) AS ad_impressions,
  SUM(f.ad_clicks) AS ad_clicks,
  ROUND(SUM(f.ad_spend), 2) AS ad_spend,
  SUM(f.attributed_orders_1d) AS attributed_orders_1d,
  SUM(f.attributed_orders_7d) AS attributed_orders_7d,
  ROUND(SUM(f.attributed_gmv_1d), 2) AS attributed_gmv_1d,
  ROUND(SUM(f.attributed_gmv_7d), 2) AS attributed_gmv_7d,
  SUM(f.view_through_orders) AS view_through_orders,
  ROUND(100.0 * SUM(f.delivered_orders) / NULLIF(SUM(f.app_sessions), 0), 3) AS marketplace_cvr,
  ROUND(SUM(f.gmv_net) / NULLIF(SUM(f.delivered_orders), 0), 2) AS aov_net,
  ROUND(AVG(f.delivery_time_mins), 2) AS avg_delivery_time_mins,
  ROUND(AVG(f.app_checkout_error_pct), 2) AS avg_checkout_error_pct,
  ROUND(AVG(f.rider_availability_pct), 2) AS avg_rider_availability_pct,
  ROUND(100.0 * SUM(f.ad_clicks) / NULLIF(SUM(f.ad_impressions), 0), 2) AS ctr,
  ROUND(100.0 * SUM(f.attributed_orders_1d) / NULLIF(SUM(f.ad_clicks), 0), 2) AS ad_cvr_1d,
  ROUND(SUM(f.attributed_gmv_1d) / NULLIF(SUM(f.ad_spend), 0), 3) AS roas_1d_click,
  ROUND(SUM(f.attributed_gmv_7d) / NULLIF(SUM(f.ad_spend), 0), 3) AS roas_7d_naive
FROM {{ ref('stg_daily_restaurant') }} f
JOIN {{ ref('stg_cities') }} c ON c.city_id = f.city_id
JOIN {{ ref('stg_calendar') }} cal ON cal.date_id = f.date_id
GROUP BY c.city_id, f.week_num;
