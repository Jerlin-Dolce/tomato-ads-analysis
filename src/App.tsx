import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  FileText,
  HelpCircle,
  Menu,
  MessageSquare,
  SlidersHorizontal,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { AiAnalystView } from './components/AiAnalystView';
import { BonusView } from './components/BonusView';
import { ExecutiveReadoutView } from './components/ExecutiveReadoutView';
import { IncrementalityView } from './components/IncrementalityView';
import { ModelsView } from './components/ModelsView';
import { OverviewView } from './components/OverviewView';
import { QuestionsView } from './components/QuestionsView';
import { RestaurantView } from './components/RestaurantView';
import { RootCauseView } from './components/RootCauseView';
import type {
  BonusData,
  IncrementalityData,
  ModelsData,
  NavTab,
  OverviewData,
  QuestionRow,
  RestaurantViewData,
  RootCauseData,
} from './types';

const NAV_ITEMS: Array<{ id: NavTab; label: string; group: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Ads Team Overview', group: 'Analytics', icon: BarChart3 },
  { id: 'incrementality', label: 'Incrementality (DiD)', group: 'Analytics', icon: TrendingUp },
  { id: 'root-cause', label: 'Week-21 Root Cause', group: 'Analytics', icon: Activity },
  { id: 'restaurant', label: 'Restaurant View', group: 'Analytics', icon: Store },
  { id: 'analyst', label: 'AI SQL Analyst', group: 'Workbench', icon: MessageSquare },
  { id: 'questions', label: '15 Questions', group: 'Workbench', icon: HelpCircle },
  { id: 'models', label: 'Data & Semantic YAML', group: 'Workbench', icon: Database },
  { id: 'bonus', label: 'Optimiser & Alerts', group: 'Planning', icon: SlidersHorizontal },
  { id: 'readout', label: 'Executive Readout', group: 'Planning', icon: FileText },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cityFilter, setCityFilter] = useState('All');
  const [selectedRestId, setSelectedRestId] = useState<number | undefined>(undefined);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [incrementality, setIncrementality] = useState<IncrementalityData | null>(null);
  const [rootCause, setRootCause] = useState<RootCauseData | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[] | null>(null);
  const [models, setModels] = useState<ModelsData | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantViewData | null>(null);
  const [bonus, setBonus] = useState<BonusData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = useCallback(async (city: string) => {
    const res = await fetch(`/api/overview?city=${encodeURIComponent(city)}`);
    if (!res.ok) throw new Error('Failed to load overview metrics');
    setOverview((await res.json()) as OverviewData);
  }, []);

  const fetchRestaurant = useCallback(async (id?: number) => {
    const url = id ? `/api/restaurant?id=${id}` : '/api/restaurant';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load restaurant portal');
    setRestaurant((await res.json()) as RestaurantViewData);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/overview?city=All').then((r) => r.json()),
      fetch('/api/incrementality').then((r) => r.json()),
      fetch('/api/root-cause').then((r) => r.json()),
      fetch('/api/questions').then((r) => r.json()),
      fetch('/api/models').then((r) => r.json()),
      fetch('/api/restaurant').then((r) => r.json()),
      fetch('/api/bonus').then((r) => r.json()),
    ])
      .then(([ov, inc, rc, qs, md, rs, bn]) => {
        if (!active) return;
        setOverview(ov);
        setIncrementality(inc);
        setRootCause(rc);
        setQuestions(qs.questions ?? []);
        setModels(md);
        setRestaurant(rs);
        setBonus(bn);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load analytics data');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCityChange = (city: string) => {
    setCityFilter(city);
    void fetchOverview(city).catch(() => {});
  };

  const handleSelectRestaurant = (id: number) => {
    setSelectedRestId(id);
    void fetchRestaurant(id).catch(() => {});
  };

  const activeLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Overview';
  const groups = ['Analytics', 'Workbench', 'Planning'];

  const renderSidebar = () => (
    <div className="flex h-full flex-col bg-surface border-r border-hairline">
      <div className="h-14 px-5 border-b border-hairline flex items-center justify-between shrink-0">
        <button
          onClick={() => {
            setActiveTab('overview');
            setMobileMenuOpen(false);
          }}
          className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap"
        >
          Tomato <span className="text-tomato">Ads</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-ink-muted hover:text-ink"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => (
          <div key={grp}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">{grp}</div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === grp).map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-tomato-soft text-tomato font-medium'
                        : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-hairline text-xs text-ink-muted">
        <div>SQLite star schema · read-only</div>
        <div className="mt-0.5 font-mono tabular-nums">9 cities · 26 weeks</div>
      </div>
    </div>
  );

  const isLoading = !overview || !incrementality || !rootCause || !questions || !models || !restaurant || !bonus;

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full">{renderSidebar()}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 1-row Top Header Bar */}
        <header className="no-print sticky top-0 z-30 h-14 bg-surface border-b border-hairline px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-ink-secondary hover:text-ink"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-ink-muted truncate">
              <span className="hidden sm:inline">Tomato Ads Intelligence</span>
              <span className="hidden sm:inline mx-2">/</span>
              <span className="font-medium text-ink">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('readout')}
              className="hidden sm:inline-flex h-9 px-3.5 items-center rounded-md border border-hairline bg-surface text-xs font-medium text-ink hover:bg-subtle whitespace-nowrap transition-colors"
            >
              Executive PDF
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analyst')}
              className="inline-flex h-9 px-3.5 items-center rounded-md bg-tomato text-xs font-medium text-white hover:bg-tomato-hover whitespace-nowrap transition-colors"
            >
              Ask AI Analyst
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {error && (
            <div className="bg-tomato-soft border border-tomato/30 rounded-lg p-4 text-sm text-tomato mb-6">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-hairline/70 rounded animate-pulse" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-surface border border-hairline rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-surface border border-hairline rounded-lg animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  data={overview}
                  incrementality={incrementality}
                  cityFilter={cityFilter}
                  onCityChange={handleCityChange}
                />
              )}
              {activeTab === 'incrementality' && <IncrementalityView data={incrementality} />}
              {activeTab === 'root-cause' && <RootCauseView data={rootCause} />}
              {activeTab === 'restaurant' && (
                <RestaurantView
                  data={restaurant}
                  onSelectRestaurant={handleSelectRestaurant}
                />
              )}
              {activeTab === 'analyst' && <AiAnalystView />}
              {activeTab === 'questions' && <QuestionsView questions={questions} />}
              {activeTab === 'models' && <ModelsView data={models} />}
              {activeTab === 'bonus' && <BonusView data={bonus} />}
              {activeTab === 'readout' && (
                <ExecutiveReadoutView incrementality={incrementality} rootCause={rootCause} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
