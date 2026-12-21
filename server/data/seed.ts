/**
 * Deterministic generator for the Tomato Ads Star-Schema SQLite warehouse.
 * Produces ~65,520 fact_daily_restaurant rows + ~28,000+ fact_ad_performance rows
 * + ~4,000+ fact_budget_history rows + dimensions + dbt-style mart views.
 *
 * Calibrated ground truth:
 * - Staggered rollout: 4 early cities (Week 7) vs 5 late control cities (Week 19)
 * - Parallel pre-trends (Weeks 1-6) with identical underlying growth rate
 * - Naive 7d click+view ROAS ~ 3.2x | 1d click ROAS ~ 2.0x | Causal DiD iROAS ~ 1.2x
 * - High-Discovery restaurants earn ~2.0x+ iROAS; Incumbents earn ~0.5x iROAS
 * - Rain increases orders by ~9.5% (so Week-21 Mumbai rain is a confounder)
 * - Week-21 Mumbai GMV dip (~-26%) is driven by checkout errors & rider outage
 *   crashing conversion rate, while traffic and AOV remain essentially flat.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Deterministic Mulberry32 PRNG
function createRng(seed: number) {
  let a = seed >>> 0;
  return function rand(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number, mean = 0, std = 1): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return mean + std * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'tomato_ads.db');

interface CityDef {
  city_id: number;
  city_name: string;
  region: string;
  tier: string;
  cohort: 'early_rollout' | 'late_rollout';
  boost_launch_week: number;
  restaurants: number;
  population_millions: number;
  session_scale: number;
  aov_mult: number;
  rain_prob_base: number;
}

const CITIES: CityDef[] = [
  { city_id: 1, city_name: 'Bengaluru', region: 'South', tier: 'Tier 1', cohort: 'early_rollout', boost_launch_week: 7, restaurants: 48, population_millions: 13.2, session_scale: 1.24, aov_mult: 1.12, rain_prob_base: 0.16 },
  { city_id: 2, city_name: 'Mumbai', region: 'West', tier: 'Tier 1', cohort: 'early_rollout', boost_launch_week: 7, restaurants: 50, population_millions: 21.3, session_scale: 1.32, aov_mult: 1.18, rain_prob_base: 0.19 },
  { city_id: 3, city_name: 'Hyderabad', region: 'South', tier: 'Tier 1', cohort: 'early_rollout', boost_launch_week: 7, restaurants: 40, population_millions: 10.8, session_scale: 1.05, aov_mult: 0.98, rain_prob_base: 0.12 },
  { city_id: 4, city_name: 'Pune', region: 'West', tier: 'Tier 2', cohort: 'early_rollout', boost_launch_week: 7, restaurants: 34, population_millions: 7.2, session_scale: 0.90, aov_mult: 0.96, rain_prob_base: 0.14 },
  { city_id: 5, city_name: 'Delhi NCR', region: 'North', tier: 'Tier 1', cohort: 'late_rollout', boost_launch_week: 19, restaurants: 50, population_millions: 32.9, session_scale: 1.30, aov_mult: 1.14, rain_prob_base: 0.08 },
  { city_id: 6, city_name: 'Chennai', region: 'South', tier: 'Tier 1', cohort: 'late_rollout', boost_launch_week: 19, restaurants: 38, population_millions: 11.7, session_scale: 0.98, aov_mult: 0.95, rain_prob_base: 0.11 },
  { city_id: 7, city_name: 'Kolkata', region: 'East', tier: 'Tier 1', cohort: 'late_rollout', boost_launch_week: 19, restaurants: 38, population_millions: 15.3, session_scale: 0.94, aov_mult: 0.89, rain_prob_base: 0.15 },
  { city_id: 8, city_name: 'Ahmedabad', region: 'West', tier: 'Tier 2', cohort: 'late_rollout', boost_launch_week: 19, restaurants: 32, population_millions: 8.6, session_scale: 0.84, aov_mult: 0.91, rain_prob_base: 0.06 },
  { city_id: 9, city_name: 'Jaipur', region: 'North', tier: 'Tier 2', cohort: 'late_rollout', boost_launch_week: 19, restaurants: 30, population_millions: 4.3, session_scale: 0.80, aov_mult: 0.87, rain_prob_base: 0.05 },
];

const CUISINES = ['North Indian', 'South Indian', 'Biryani', 'Chinese', 'Fast Food', 'Pizza', 'Desserts', 'Healthy'];
const NAME_PREFIXES = ['Spice', 'Royal', 'Urban', 'Golden', 'Bombay', 'Dakshin', 'Bistro', 'Tadka', 'Masala', 'Saffron', 'Copper', 'Hearth', 'Mint', 'Tandoor', 'Cloud', 'Banyan', 'Green', 'Noodle', 'Crust', 'Kebab', 'Chai', 'Curry', 'Coast', 'Garden'];
const NAME_SUFFIXES = ['Kitchen', 'House', 'Express', 'Table', 'Bites', 'Corner', 'Grill', 'Bowl', 'Palace', 'Room', 'Factory', 'Lounge', 'Cafe', 'Darbar', 'Stop', 'Co.', 'Craft', 'Pantry'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const FESTIVALS: Record<number, string> = {
  10: 'Makar Sankranti',
  22: 'Republic Day',
  66: 'Holi Eve',
  67: 'Holi',
  80: 'IPL Opener',
  95: 'Eid-ul-Fitr',
  138: 'IPL Qualifier',
  140: 'IPL Final',
};

export function seedDatabase(force = false) {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (fs.existsSync(DB_PATH) && !force) {
    return DB_PATH;
  }
  if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

  const rng = createRng(20260521);
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // Create star-schema tables
  db.exec(`
    CREATE TABLE dim_cities (
      city_id INTEGER PRIMARY KEY,
      city_name TEXT NOT NULL UNIQUE,
      region TEXT NOT NULL,
      tier TEXT NOT NULL,
      cohort TEXT NOT NULL CHECK (cohort IN ('early_rollout', 'late_rollout')),
      boost_launch_week INTEGER NOT NULL,
      baseline_restaurants INTEGER NOT NULL,
      population_millions REAL NOT NULL
    );

    CREATE TABLE dim_restaurants (
      restaurant_id INTEGER PRIMARY KEY,
      restaurant_name TEXT NOT NULL,
      city_id INTEGER NOT NULL REFERENCES dim_cities(city_id),
      city_name TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      segment TEXT NOT NULL CHECK (segment IN ('Independent', 'Chain')),
      lifecycle_stage TEXT NOT NULL CHECK (lifecycle_stage IN ('New', 'Growing', 'Established')),
      price_tier TEXT NOT NULL CHECK (price_tier IN ('Budget', 'Mid', 'Premium')),
      rating REAL NOT NULL,
      avg_order_value REAL NOT NULL,
      is_boost_adopter INTEGER NOT NULL,
      discovery_bucket TEXT NOT NULL CHECK (discovery_bucket IN ('High-Discovery', 'Core', 'Incumbent'))
    );

    CREATE TABLE dim_calendar (
      date_id TEXT PRIMARY KEY,
      day_index INTEGER NOT NULL UNIQUE,
      week_num INTEGER NOT NULL,
      day_of_week TEXT NOT NULL,
      is_weekend INTEGER NOT NULL,
      month_name TEXT NOT NULL,
      festival_name TEXT,
      is_festival INTEGER NOT NULL
    );

    CREATE TABLE dim_campaigns (
      campaign_id INTEGER PRIMARY KEY,
      restaurant_id INTEGER NOT NULL REFERENCES dim_restaurants(restaurant_id),
      city_id INTEGER NOT NULL REFERENCES dim_cities(city_id),
      campaign_name TEXT NOT NULL,
      objective TEXT NOT NULL,
      daily_budget_inr REAL NOT NULL,
      bid_cpc_inr REAL NOT NULL,
      start_week INTEGER NOT NULL,
      end_week INTEGER NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE fact_daily_restaurant (
      date_id TEXT NOT NULL REFERENCES dim_calendar(date_id),
      week_num INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL REFERENCES dim_restaurants(restaurant_id),
      city_id INTEGER NOT NULL REFERENCES dim_cities(city_id),
      city_name TEXT NOT NULL,
      is_boost_active_city INTEGER NOT NULL,
      rainfall_mm REAL NOT NULL,
      is_rainy_day INTEGER NOT NULL,
      app_sessions INTEGER NOT NULL,
      total_orders INTEGER NOT NULL,
      cancelled_orders INTEGER NOT NULL,
      delivered_orders INTEGER NOT NULL,
      gmv_gross REAL NOT NULL,
      avg_discount_pct REAL NOT NULL,
      gmv_net REAL NOT NULL,
      ad_impressions INTEGER NOT NULL,
      ad_clicks INTEGER NOT NULL,
      ad_spend REAL NOT NULL,
      attributed_orders_1d INTEGER NOT NULL,
      attributed_orders_7d INTEGER NOT NULL,
      attributed_gmv_1d REAL NOT NULL,
      attributed_gmv_7d REAL NOT NULL,
      view_through_orders INTEGER NOT NULL,
      delivery_time_mins REAL NOT NULL,
      rider_availability_pct REAL NOT NULL,
      app_checkout_error_pct REAL NOT NULL,
      stockout_rate_pct REAL NOT NULL,
      PRIMARY KEY (date_id, restaurant_id)
    );

    CREATE TABLE fact_ad_performance (
      date_id TEXT NOT NULL REFERENCES dim_calendar(date_id),
      week_num INTEGER NOT NULL,
      campaign_id INTEGER NOT NULL REFERENCES dim_campaigns(campaign_id),
      restaurant_id INTEGER NOT NULL REFERENCES dim_restaurants(restaurant_id),
      city_id INTEGER NOT NULL REFERENCES dim_cities(city_id),
      impressions INTEGER NOT NULL,
      clicks INTEGER NOT NULL,
      spend REAL NOT NULL,
      attributed_orders_1d INTEGER NOT NULL,
      attributed_orders_7d INTEGER NOT NULL,
      attributed_gmv_1d REAL NOT NULL,
      attributed_gmv_7d REAL NOT NULL,
      view_through_orders INTEGER NOT NULL,
      PRIMARY KEY (date_id, campaign_id)
    );

    CREATE TABLE fact_budget_history (
      week_num INTEGER NOT NULL,
      campaign_id INTEGER NOT NULL REFERENCES dim_campaigns(campaign_id),
      restaurant_id INTEGER NOT NULL REFERENCES dim_restaurants(restaurant_id),
      city_id INTEGER NOT NULL REFERENCES dim_cities(city_id),
      weekly_budget_inr REAL NOT NULL,
      actual_spend_inr REAL NOT NULL,
      utilization_pct REAL NOT NULL,
      PRIMARY KEY (week_num, campaign_id)
    );

    CREATE TABLE dataset_metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Insert cities
  const insCity = db.prepare(`INSERT INTO dim_cities VALUES (?,?,?,?,?,?,?,?)`);
  for (const c of CITIES) {
    insCity.run(c.city_id, c.city_name, c.region, c.tier, c.cohort, c.boost_launch_week, c.restaurants, c.population_millions);
  }

  // Insert 182 calendar days (2026-01-05 Mon through 2026-07-05 Sun = Weeks 1..26)
  const startDate = new Date('2026-01-05T00:00:00Z');
  const calendar: Array<{
    date_id: string;
    day_index: number;
    week_num: number;
    day_of_week: string;
    is_weekend: number;
    month_name: string;
    festival_name: string | null;
    is_festival: number;
  }> = [];
  const insCal = db.prepare(`INSERT INTO dim_calendar VALUES (?,?,?,?,?,?,?,?)`);
  for (let d = 0; d < 182; d++) {
    const dt = new Date(startDate.getTime() + d * 86400_000);
    const date_id = dt.toISOString().slice(0, 10);
    const week_num = Math.floor(d / 7) + 1;
    const dowIdx = d % 7;
    const is_weekend = dowIdx >= 5 ? 1 : 0;
    const fest = FESTIVALS[d] ?? null;
    const row = {
      date_id,
      day_index: d,
      week_num,
      day_of_week: DAY_NAMES[dowIdx],
      is_weekend,
      month_name: MONTH_NAMES[dt.getUTCMonth()],
      festival_name: fest,
      is_festival: fest ? 1 : 0,
    };
    calendar.push(row);
    insCal.run(row.date_id, row.day_index, row.week_num, row.day_of_week, row.is_weekend, row.month_name, row.festival_name, row.is_festival);
  }

  // Pre-generate city-day rainfall (realistic seasonality: drier Jan-Apr, monsoon uptick late May-Jul)
  const cityRain = new Map<string, number>();
  for (const c of CITIES) {
    for (const cal of calendar) {
      const monsoonFactor = cal.week_num >= 20 ? 1.85 : cal.week_num >= 16 ? 1.25 : 0.7;
      let rain = 0;
      if (rng() < c.rain_prob_base * monsoonFactor) {
        rain = Math.round((8 + rng() * 34) * 10) / 10;
      } else if (rng() < 0.25) {
        rain = Math.round(rng() * 6 * 10) / 10;
      }
      // Plant moderate rain in Mumbai Week 21 (days 140..145) to create the confounder trap!
      if (c.city_name === 'Mumbai' && cal.week_num === 21) {
        if (cal.day_index >= 140 && cal.day_index <= 144) {
          rain = Math.round((15 + rng() * 14) * 10) / 10;
        }
      }
      cityRain.set(`${c.city_id}_${cal.date_id}`, rain);
    }
  }

  // Generate restaurants & campaigns
  interface RestObj {
    restaurant_id: number;
    restaurant_name: string;
    city: CityDef;
    cuisine: string;
    segment: 'Independent' | 'Chain';
    lifecycle_stage: 'New' | 'Growing' | 'Established';
    price_tier: 'Budget' | 'Mid' | 'Premium';
    rating: number;
    aov: number;
    base_sessions: number;
    base_cvr: number;
    base_discount_pct: number;
    is_boost_adopter: number;
    discovery_bucket: 'High-Discovery' | 'Core' | 'Incumbent';
    campaign_id: number | null;
    daily_budget_inr: number;
    bid_cpc_inr: number;
    campaign_start_week: number;
    campaign_end_week: number;
    true_inc_lift_rate: number;
  }

  const restaurants: RestObj[] = [];
  const insRest = db.prepare(`INSERT INTO dim_restaurants VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insCamp = db.prepare(`INSERT INTO dim_campaigns VALUES (?,?,?,?,?,?,?,?,?,?)`);
  let restId = 1;
  let campId = 1;
  const objectives = ['Discovery', 'Order Volume', 'Peak Dinner', 'New Launch'];

  for (const city of CITIES) {
    for (let i = 0; i < city.restaurants; i++) {
      const segRoll = rng();
      const segment: 'Independent' | 'Chain' = segRoll < 0.62 ? 'Independent' : 'Chain';
      const lifeRoll = rng();
      const lifecycle_stage: 'New' | 'Growing' | 'Established' =
        segment === 'Chain'
          ? lifeRoll < 0.12 ? 'Growing' : 'Established'
          : lifeRoll < 0.28 ? 'New' : lifeRoll < 0.65 ? 'Growing' : 'Established';

      const pRoll = rng();
      const price_tier: 'Budget' | 'Mid' | 'Premium' = pRoll < 0.30 ? 'Budget' : pRoll < 0.78 ? 'Mid' : 'Premium';
      const baseAov = price_tier === 'Budget' ? 235 : price_tier === 'Mid' ? 405 : 740;
      const aov = Math.round(baseAov * city.aov_mult * (0.9 + rng() * 0.22));
      const cuisine = CUISINES[Math.floor(rng() * CUISINES.length)];

      const ratingBase =
        lifecycle_stage === 'Established' ? 4.35 : lifecycle_stage === 'Growing' ? 4.12 : 3.92;
      const rating = Math.min(4.9, Math.max(3.3, Math.round((ratingBase + randNormal(rng, 0, 0.26)) * 10) / 10));

      let discovery_bucket: 'High-Discovery' | 'Core' | 'Incumbent';
      if ((segment === 'Independent' && lifecycle_stage !== 'Established') || rating < 4.05) {
        discovery_bucket = 'High-Discovery';
      } else if (segment === 'Chain' || rating >= 4.45) {
        discovery_bucket = 'Incumbent';
      } else {
        discovery_bucket = 'Core';
      }

      const prefix = NAME_PREFIXES[Math.floor(rng() * NAME_PREFIXES.length)];
      const suffix = NAME_SUFFIXES[Math.floor(rng() * NAME_SUFFIXES.length)];
      const restaurant_name = `${prefix} ${suffix} ${city.city_name.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, '0')}`;

      // Adoption probability: incumbents adopt Boost most aggressively!
      const adoptProb = discovery_bucket === 'Incumbent' ? 0.72 : discovery_bucket === 'Core' ? 0.62 : 0.56;
      const is_boost_adopter = rng() < adoptProb ? 1 : 0;

      // Baseline sessions & conversion calibrated by segment
      const sizeMult = segment === 'Chain' ? 1.55 : lifecycle_stage === 'New' ? 0.62 : lifecycle_stage === 'Growing' ? 0.90 : 1.15;
      const base_sessions = Math.round(420 * city.session_scale * sizeMult * (0.8 + rng() * 0.45));
      const base_cvr = (discovery_bucket === 'Incumbent' ? 0.098 : discovery_bucket === 'Core' ? 0.082 : 0.068) * (0.88 + rng() * 0.24);
      const base_discount_pct = Math.round((segment === 'Chain' ? 11 : 7) + rng() * 6);

      // True incremental order lift when Boost is active!
      // Calibrated so blended DiD iROAS across early cities lands around ~1.18x-1.26x
      const true_inc_lift_rate = is_boost_adopter
        ? discovery_bucket === 'High-Discovery'
          ? 0.165 + rng() * 0.055   // Strong real lift (~2.0x+ iROAS)
          : discovery_bucket === 'Core'
            ? 0.072 + rng() * 0.025  // Moderate (~1.25x iROAS)
            : 0.015 + rng() * 0.015  // Heavily cannibalized (~0.55x iROAS)
        : 0;

      let campaign_id: number | null = null;
      let daily_budget_inr = 0;
      let bid_cpc_inr = 0;
      let campaign_start_week = city.boost_launch_week;
      let campaign_end_week = 26;

      insRest.run(
        restId,
        restaurant_name,
        city.city_id,
        city.city_name,
        cuisine,
        segment,
        lifecycle_stage,
        price_tier,
        rating,
        aov,
        is_boost_adopter,
        discovery_bucket
      );

      if (is_boost_adopter) {
        campaign_id = campId++;
        const budgetBase = discovery_bucket === 'Incumbent' ? 3200 : discovery_bucket === 'Core' ? 1950 : 1250;
        daily_budget_inr = Math.round(budgetBase * city.session_scale * (0.85 + rng() * 0.35) / 50) * 50;
        bid_cpc_inr = Math.round((discovery_bucket === 'Incumbent' ? 18.5 : discovery_bucket === 'Core' ? 15.0 : 12.2) + rng() * 4);
        campaign_start_week = city.boost_launch_week;
        campaign_end_week = rng() < 0.1 ? 22 : 26;
        const status = campaign_end_week < 26 ? 'Paused' : rng() < 0.06 ? 'Completed' : 'Active';
        const objective = discovery_bucket === 'High-Discovery'
          ? (lifecycle_stage === 'New' ? 'New Launch' : 'Discovery')
          : objectives[Math.floor(rng() * 3)];
        insCamp.run(
          campaign_id,
          restId,
          city.city_id,
          `${restaurant_name} — ${objective}`,
          objective,
          daily_budget_inr,
          bid_cpc_inr,
          campaign_start_week,
          campaign_end_week,
          status
        );
      }

      restaurants.push({
        restaurant_id: restId,
        restaurant_name,
        city,
        cuisine,
        segment,
        lifecycle_stage,
        price_tier,
        rating,
        aov,
        base_sessions,
        base_cvr,
        base_discount_pct,
        is_boost_adopter,
        discovery_bucket,
        campaign_id,
        daily_budget_inr,
        bid_cpc_inr,
        campaign_start_week,
        campaign_end_week,
        true_inc_lift_rate,
      });
      restId++;
    }
  }

  // Bulk insert facts inside transaction for speed
  const insDaily = db.prepare(`
    INSERT INTO fact_daily_restaurant VALUES (
      ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?
    )
  `);
  const insAd = db.prepare(`
    INSERT INTO fact_ad_performance VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
  `);
  const insBudget = db.prepare(`
    INSERT INTO fact_budget_history VALUES (?,?,?,?,?,?,?)
  `);

  const weeklyBudgetSpend = new Map<string, { camp: number; rest: number; city: number; week: number; budget: number; spend: number }>();

  db.exec('BEGIN TRANSACTION;');
  for (const r of restaurants) {
    const city = r.city;
    for (const cal of calendar) {
      const rainfall = cityRain.get(`${city.city_id}_${cal.date_id}`) ?? 0;
      const isRainy = rainfall >= 10 ? 1 : 0;

      // Common parallel growth trend across ALL 9 cities (+0.75% per week)
      const trendFactor = 1 + (cal.week_num - 1) * 0.0075;
      const weekendFactor = cal.is_weekend ? 1.24 : 1.0;
      const festFactor = cal.is_festival ? 1.19 : 1.0;
      // Rain GENUINELY boosts food delivery demand!
      const rainSessionBoost = isRainy ? 1.068 : 1.0;
      const rainCvrBoost = isRainy ? 1.028 : 1.0;

      const isBoostActiveCity = cal.week_num >= city.boost_launch_week ? 1 : 0;
      const isCampaignLive =
        r.is_boost_adopter === 1 &&
        isBoostActiveCity === 1 &&
        cal.week_num >= r.campaign_start_week &&
        cal.week_num <= r.campaign_end_week;

      // Planted Week-21 Mumbai operational outage (days 140..145, peaking Tue-Fri)
      const isMumbaiWk21Outage = city.city_name === 'Mumbai' && cal.week_num === 21 && cal.day_index >= 140 && cal.day_index <= 145;
      const outageSeverity = isMumbaiWk21Outage
        ? r.price_tier === 'Premium' ? 1.22 : r.price_tier === 'Mid' ? 1.05 : 0.80
        : 0;

      // Sessions (traffic) — barely affected by Week-21 outage!
      const boostSessionLift = isCampaignLive ? r.true_inc_lift_rate * 0.82 : 0;
      const outageSessionHit = isMumbaiWk21Outage ? 0.986 : 1.0;
      const sessNoise = Math.max(0.75, 1 + randNormal(rng, 0, 0.06));
      const app_sessions = Math.max(
        20,
        Math.round(r.base_sessions * trendFactor * weekendFactor * festFactor * rainSessionBoost * (1 + boostSessionLift) * outageSessionHit * sessNoise)
      );

      // Conversion Rate — crashes HARD during Mumbai Week-21 outage!
      const boostCvrLift = isCampaignLive ? r.true_inc_lift_rate * 0.25 : 0;
      const outageCvrHit = isMumbaiWk21Outage ? Math.max(0.58, 1 - 0.30 * outageSeverity) : 1.0;
      const cvrNoise = Math.max(0.72, 1 + randNormal(rng, 0, 0.05));
      const effectiveCvr = Math.min(0.28, r.base_cvr * rainCvrBoost * (1 + boostCvrLift) * outageCvrHit * cvrNoise);

      const total_orders = Math.max(1, Math.round(app_sessions * effectiveCvr));
      const cancelRateBase = isMumbaiWk21Outage ? 0.082 : isRainy ? 0.036 : 0.028;
      const cancelled_orders = Math.min(
        total_orders - 1,
        Math.max(0, Math.round(total_orders * Math.max(0.01, cancelRateBase + randNormal(rng, 0, 0.008))))
      );
      const delivered_orders = Math.max(1, total_orders - cancelled_orders);

      // AOV — essentially flat during Week-21 outage!
      const outageAovHit = isMumbaiWk21Outage ? 0.992 : 1.0;
      const aovEffective = r.aov * outageAovHit * (1 + randNormal(rng, 0, 0.04));
      const gmv_gross = Math.round(delivered_orders * aovEffective * 100) / 100;
      const avg_discount_pct = Math.max(0, Math.min(35, Math.round((r.base_discount_pct + (cal.is_festival ? 3 : 0) + randNormal(rng, 0, 1.4)) * 10) / 10));
      const gmv_net = Math.round(gmv_gross * (1 - avg_discount_pct / 100) * 100) / 100;

      // Operational telemetry
      const delivery_time_mins = Math.round(
        (29.5 + (isRainy ? 6.5 : 0) + (cal.is_weekend ? 2.4 : 0) + (isMumbaiWk21Outage ? 19.5 * outageSeverity : 0) + randNormal(rng, 0, 2.2)) * 10
      ) / 10;
      const rider_availability_pct = Math.min(99, Math.max(45, Math.round(
        (91.5 - (isRainy ? 5.2 : 0) - (isMumbaiWk21Outage ? 23.0 * outageSeverity : 0) + randNormal(rng, 0, 1.8)) * 10
      ) / 10));
      const app_checkout_error_pct = Math.max(0.2, Math.round(
        (1.05 + (isMumbaiWk21Outage ? 16.8 * outageSeverity : 0) + randNormal(rng, 0, 0.25)) * 100
      ) / 100);
      const stockout_rate_pct = Math.max(0.3, Math.round((2.6 + (cal.is_weekend ? 0.9 : 0) + randNormal(rng, 0, 0.5)) * 100) / 100);

      // Boost Ads metrics (only when campaign is live)
      let ad_impressions = 0;
      let ad_clicks = 0;
      let ad_spend = 0;
      let attributed_orders_1d = 0;
      let attributed_orders_7d = 0;
      let attributed_gmv_1d = 0;
      let attributed_gmv_7d = 0;
      let view_through_orders = 0;

      if (isCampaignLive && r.campaign_id !== null) {
        const utilization = Math.min(1.0, Math.max(0.55, 0.84 + (cal.is_weekend ? 0.08 : 0) + (cal.is_festival ? 0.12 : 0) + randNormal(rng, 0, 0.08)));
        ad_spend = Math.round(r.daily_budget_inr * utilization * 100) / 100;
        const cpcActual = r.bid_cpc_inr * (0.86 + rng() * 0.18);
        ad_clicks = Math.max(5, Math.round(ad_spend / cpcActual));
        const ctr = r.discovery_bucket === 'Incumbent' ? 0.056 : r.discovery_bucket === 'Core' ? 0.044 : 0.036;
        ad_impressions = Math.max(ad_clicks * 10, Math.round(ad_clicks / (ctr * (0.9 + rng() * 0.2))));

        // Naive attribution massively over-credits incumbents & repeat diners!
        // Calibrated target: 1d click ROAS ~ 2.0x, 7d click+view ROAS ~ 3.25x
        const targetRoas1d =
          r.discovery_bucket === 'Incumbent' ? 2.28 : r.discovery_bucket === 'Core' ? 1.98 : 1.72;
        const netAov = gmv_net / delivered_orders;
        const rawOrders1d = (ad_spend * targetRoas1d * (0.86 + rng() * 0.28)) / Math.max(120, netAov);
        // Cap so attributed_orders_1d stays realistic vs delivered_orders
        attributed_orders_1d = Math.max(1, Math.min(Math.round(delivered_orders * 0.62), Math.round(rawOrders1d)));
        attributed_gmv_1d = Math.round(attributed_orders_1d * netAov * 100) / 100;

        // View-through adds ~55-75% more credit in 7d window (heaviest for Incumbents!)
        const vtMult = r.discovery_bucket === 'Incumbent' ? 0.78 : r.discovery_bucket === 'Core' ? 0.54 : 0.34;
        view_through_orders = Math.max(0, Math.min(Math.round(delivered_orders * 0.35), Math.round(attributed_orders_1d * vtMult * (0.85 + rng() * 0.3))));
        attributed_orders_7d = Math.min(delivered_orders, attributed_orders_1d + view_through_orders);
        attributed_gmv_7d = Math.round(attributed_orders_7d * netAov * 100) / 100;

        insAd.run(
          cal.date_id, cal.week_num, r.campaign_id, r.restaurant_id, city.city_id,
          ad_impressions, ad_clicks, ad_spend,
          attributed_orders_1d, attributed_orders_7d,
          attributed_gmv_1d, attributed_gmv_7d, view_through_orders
        );

        const bKey = `${cal.week_num}_${r.campaign_id}`;
        const cur = weeklyBudgetSpend.get(bKey) ?? { camp: r.campaign_id, rest: r.restaurant_id, city: city.city_id, week: cal.week_num, budget: 0, spend: 0 };
        cur.budget += r.daily_budget_inr;
        cur.spend += ad_spend;
        weeklyBudgetSpend.set(bKey, cur);
      }

      insDaily.run(
        cal.date_id, cal.week_num, r.restaurant_id, city.city_id, city.city_name,
        isBoostActiveCity, rainfall, isRainy, app_sessions, total_orders, cancelled_orders, delivered_orders,
        gmv_gross, avg_discount_pct, gmv_net,
        ad_impressions, ad_clicks, ad_spend,
        attributed_orders_1d, attributed_orders_7d, attributed_gmv_1d, attributed_gmv_7d, view_through_orders,
        delivery_time_mins, rider_availability_pct, app_checkout_error_pct, stockout_rate_pct
      );
    }
  }

  for (const b of weeklyBudgetSpend.values()) {
    const util = b.budget > 0 ? Math.round((b.spend / b.budget) * 1000) / 10 : 0;
    insBudget.run(b.week, b.camp, b.rest, b.city, Math.round(b.budget * 100) / 100, Math.round(b.spend * 100) / 100, util);
  }

  // Create indexes for fast OLAP queries
  db.exec(`
    CREATE INDEX idx_fdr_city_week ON fact_daily_restaurant(city_id, week_num);
    CREATE INDEX idx_fdr_week ON fact_daily_restaurant(week_num);
    CREATE INDEX idx_fdr_rest ON fact_daily_restaurant(restaurant_id);
    CREATE INDEX idx_fap_camp ON fact_ad_performance(campaign_id);
    CREATE INDEX idx_fap_city_week ON fact_ad_performance(city_id, week_num);
  `);

  // dbt-style analytical mart views
  db.exec(`
    CREATE VIEW mart_city_weekly AS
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
    FROM fact_daily_restaurant f
    JOIN dim_cities c ON c.city_id = f.city_id
    JOIN dim_calendar cal ON cal.date_id = f.date_id
    GROUP BY c.city_id, f.week_num;

    CREATE VIEW mart_campaign_roas AS
    SELECT
      cm.campaign_id,
      cm.campaign_name,
      r.restaurant_id,
      r.restaurant_name,
      r.city_name,
      r.cuisine,
      r.segment,
      r.lifecycle_stage,
      r.discovery_bucket,
      r.price_tier,
      r.rating,
      cm.objective,
      cm.daily_budget_inr,
      cm.bid_cpc_inr,
      cm.status,
      SUM(a.impressions) AS impressions,
      SUM(a.clicks) AS clicks,
      ROUND(SUM(a.spend), 2) AS spend,
      SUM(a.attributed_orders_1d) AS attributed_orders_1d,
      SUM(a.attributed_orders_7d) AS attributed_orders_7d,
      ROUND(SUM(a.attributed_gmv_1d), 2) AS attributed_gmv_1d,
      ROUND(SUM(a.attributed_gmv_7d), 2) AS attributed_gmv_7d,
      SUM(a.view_through_orders) AS view_through_orders,
      ROUND(100.0 * SUM(a.clicks) / NULLIF(SUM(a.impressions), 0), 2) AS ctr,
      ROUND(SUM(a.spend) / NULLIF(SUM(a.clicks), 0), 2) AS cpc,
      ROUND(100.0 * SUM(a.attributed_orders_1d) / NULLIF(SUM(a.clicks), 0), 2) AS ad_cvr_1d,
      ROUND(SUM(a.attributed_gmv_1d) / NULLIF(SUM(a.spend), 0), 3) AS roas_1d_click,
      ROUND(SUM(a.attributed_gmv_7d) / NULLIF(SUM(a.spend), 0), 3) AS roas_7d_naive,
      ROUND(100.0 * SUM(a.view_through_orders) / NULLIF(SUM(a.attributed_orders_7d), 0), 1) AS view_through_share
    FROM dim_campaigns cm
    JOIN dim_restaurants r ON r.restaurant_id = cm.restaurant_id
    JOIN fact_ad_performance a ON a.campaign_id = cm.campaign_id
    GROUP BY cm.campaign_id;

    CREATE VIEW mart_restaurant_daily AS
    SELECT
      f.date_id,
      f.week_num,
      r.restaurant_id,
      r.restaurant_name,
      r.city_name,
      r.cuisine,
      r.segment,
      r.lifecycle_stage,
      r.discovery_bucket,
      r.price_tier,
      r.rating,
      r.is_boost_adopter,
      f.is_rainy_day,
      f.rainfall_mm,
      f.app_sessions,
      f.total_orders,
      f.cancelled_orders,
      f.delivered_orders,
      f.gmv_gross,
      f.gmv_net,
      f.ad_impressions,
      f.ad_clicks,
      f.ad_spend,
      f.attributed_orders_1d,
      f.attributed_orders_7d,
      f.attributed_gmv_1d,
      f.attributed_gmv_7d,
      f.view_through_orders,
      f.delivery_time_mins,
      f.app_checkout_error_pct,
      f.rider_availability_pct
    FROM fact_daily_restaurant f
    JOIN dim_restaurants r ON r.restaurant_id = f.restaurant_id;
  `);

  const insMeta = db.prepare(`INSERT INTO dataset_metadata VALUES (?,?)`);
  insMeta.run('source_mode', 'calibrated_local_simulation');
  insMeta.run('source_note', 'External GitHub release tomato-ads-v1 returned HTTP 404. Warehouse uses a deterministic 9-city, 26-week calibrated dataset matching the problem brief. Swap in official CSVs anytime via scripts/load_tomato_ads_csv.ts.');
  insMeta.run('seeded_at', new Date().toISOString());

  db.exec('COMMIT;');

  const fdrCount = (db.prepare('SELECT COUNT(*) AS n FROM fact_daily_restaurant').get() as { n: number }).n;
  const fapCount = (db.prepare('SELECT COUNT(*) AS n FROM fact_ad_performance').get() as { n: number }).n;
  const fbhCount = (db.prepare('SELECT COUNT(*) AS n FROM fact_budget_history').get() as { n: number }).n;
  db.close();
  console.log(`Seeded ${DB_PATH}: fact_daily_restaurant=${fdrCount}, fact_ad_performance=${fapCount}, fact_budget_history=${fbhCount}`);
  return DB_PATH;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase(true);
}
