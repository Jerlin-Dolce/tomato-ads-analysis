import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  getAdsTeamOverview,
  getBonusAnalytics,
  getDataModelsAndTests,
  getFifteenQuestions,
  getIncrementalityAnalysis,
  getRestaurantView,
  getRootCauseAnalysis,
} from './server/analytics.ts';
import { askAiAnalyst, EVAL_BENCHMARK } from './server/aiAnalyst.ts';
import { getReadOnlyDb, getSemanticYamlText } from './server/db.ts';

const PORT = 3000;

async function startServer() {
  // Ensure warehouse exists and opens cleanly in read-only mode
  getReadOnlyDb();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Simple API health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Exact required test hook: POST /api/ask
  const askBodySchema = z.object({
    question: z.string().min(1).max(1000),
  });

  app.post('/api/ask', async (req, res) => {
    const parsed = askBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        answer: 'Please provide a valid non-empty "question" string.',
        value: null,
        sql: '',
        status: 'error',
      });
      return;
    }

    try {
      const result = await askAiAnalyst(parsed.data.question);
      res.json({
        answer: result.answer,
        value: result.value,
        sql: result.sql,
        status: result.status,
        clarification_options: result.clarification_options,
        chart: result.chart,
        rows: result.rows,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({
        answer: `Unexpected error: ${msg}`,
        value: null,
        sql: '',
        status: 'error',
      });
    }
  });

  // M1: Data models, data dictionary, tests, ambiguity resolutions & YAML semantic layer
  app.get('/api/models', (_req, res) => {
    try {
      res.json({
        ...getDataModelsAndTests(),
        semanticYaml: getSemanticYamlText(),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M2: The 15 business questions (computed live from SQLite)
  app.get('/api/questions', (_req, res) => {
    try {
      res.json({ questions: getFifteenQuestions() });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M3: Staggered rollout DiD, parallel trends, synthetic control & heterogeneity
  app.get('/api/incrementality', (_req, res) => {
    try {
      res.json(getIncrementalityAnalysis());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M4: Week-21 Mumbai root-cause LMDI decomposition & rain confounder proof
  app.get('/api/root-cause', (_req, res) => {
    try {
      res.json(getRootCauseAnalysis());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M5: Ads team dashboard
  app.get('/api/overview', (req, res) => {
    try {
      const city = typeof req.query.city === 'string' ? req.query.city : 'All';
      res.json(getAdsTeamOverview(city));
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M5: Restaurant-facing view
  app.get('/api/restaurant', (req, res) => {
    try {
      const rawId = typeof req.query.id === 'string' ? Number(req.query.id) : undefined;
      const validId = rawId && Number.isInteger(rawId) && rawId > 0 ? rawId : undefined;
      res.json(getRestaurantView(validId));
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Bonus: Budget optimiser, forecast with uncertainty, anomaly alerts
  app.get('/api/bonus', (_req, res) => {
    try {
      res.json(getBonusAnalytics());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // M6: Eval benchmark catalog & live single-case runner
  app.get('/api/eval-cases', (_req, res) => {
    res.json({ cases: EVAL_BENCHMARK });
  });

  app.post('/api/eval-run-one', async (req, res) => {
    const schema = z.object({ id: z.number().int().min(1).max(20) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid eval case id' });
      return;
    }
    const testCase = EVAL_BENCHMARK.find((c) => c.id === parsed.data.id);
    if (!testCase) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    try {
      const output = await askAiAnalyst(testCase.question);
      let passed = false;
      if (testCase.expectedType === 'refused') passed = output.status === 'refused';
      else if (testCase.expectedType === 'ambiguous') passed = output.status === 'ambiguous';
      else if (testCase.expectedType === 'numeric') passed = output.status === 'answered' && typeof output.value === 'number';
      else if (testCase.expectedType === 'label') passed = output.status === 'answered' && output.value !== null && String(output.value).length > 0;
      res.json({ caseId: testCase.id, passed, output });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  });

  // Mount Vite middleware in dev, or static dist in production
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tomato Ads Intelligence server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
