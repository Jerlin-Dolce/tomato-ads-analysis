import { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import type { QuestionRow } from '../types';

interface Props {
  questions: QuestionRow[];
}

export function QuestionsView({ questions }: Props) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [expandedId, setExpandedId] = useState<number | null>(13);

  const categories = ['All', ...new Set(questions.map((q) => q.category))];
  const filtered = questions.filter((q) => {
    const matchCat = category === 'All' || q.category === category;
    const matchTxt =
      !search.trim() ||
      q.question.toLowerCase().includes(search.toLowerCase()) ||
      q.answer.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchTxt;
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          The 15 Business Questions
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Every answer is computed live from the SQLite warehouse with its underlying query inspectable inline
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-subtle rounded-md">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                category === c ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter questions..."
            className="h-9 pl-8 pr-3 text-sm border border-hairline rounded-md bg-surface focus:border-tomato focus:outline-none w-full sm:w-64"
          />
        </div>
      </div>

      {/* Answer Table */}
      <div className="bg-surface border border-hairline rounded-lg overflow-hidden divide-y divide-hairline">
        {filtered.map((q) => {
          const isOpen = expandedId === q.id;
          return (
            <div key={q.id} className="transition-colors hover:bg-subtle/30">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : q.id)}
                className="w-full text-left px-5 py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-6"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className="font-mono text-xs text-ink-muted tabular-nums pt-0.5 w-6 shrink-0">
                    {String(q.id).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{q.question}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">{q.category}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-4 pl-9 md:pl-0 shrink-0">
                  <div className="font-mono text-sm font-semibold tabular-nums text-tomato whitespace-nowrap">
                    {q.value}
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="px-5 pb-5 pl-14 space-y-3 border-t border-hairline/60 pt-3 bg-subtle/20">
                  <p className="text-sm text-ink-secondary leading-relaxed">{q.answer}</p>
                  <div>
                    <div className="text-xs text-ink-muted mb-1">Executed SQL</div>
                    <pre className="p-3 rounded-md bg-subtle text-xs font-mono text-ink overflow-x-auto whitespace-pre-wrap">
                      {q.sql}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="py-10 text-center text-sm text-ink-muted">No questions match your filter.</div>
        )}
      </div>
    </div>
  );
}
