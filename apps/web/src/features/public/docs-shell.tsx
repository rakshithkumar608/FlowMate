'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Code2,
  Home,
  Plug,
  Search,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import { DOC_ARTICLES, DocArticle, searchDocArticles } from './docs-content';

const SECTION_ORDER: Array<DocArticle['section']> = [
  'Getting Started',
  'Workflows',
  'Integrations',
  'API Reference',
];

const ARTICLE_ICONS: Record<string, typeof BookOpen> = {
  overview: BookOpen,
  workflows: Workflow,
  integrations: Plug,
  'rest-api': Code2,
};

export function DocsShell({ article }: { article: DocArticle }) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = searchDocArticles(query);

  return (
    <div className="bg-fm-bg">
      {/* Top Documentation Header Wash */}
      <div className="border-b border-fm-border bg-gradient-to-b from-white via-white to-emerald-50/40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Documentation
            </span>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-fm-text sm:text-4xl">
              Build with FlowMate
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-fm-secondary sm:text-base">
              Learn how to design deterministic DAG workflows, connect encrypted integrations, and
              inspect runs via the REST API.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex w-full items-center justify-between gap-4 rounded-btn border border-fm-border bg-fm-surface px-3.5 py-2.5 text-sm text-fm-secondary shadow-sm transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald sm:w-80"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-4 w-4 text-fm-secondary" aria-hidden="true" />
              Search documentation...
            </span>
            <kbd className="rounded border border-fm-border bg-fm-bg px-1.5 py-0.5 text-xs font-medium text-fm-text">
              Ctrl K
            </kbd>
          </button>
        </div>
      </div>

      {/* 3-Column Docs Workspace */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[230px_1fr_210px]">
          {/* Grouped Left Sidebar */}
          <aside aria-label="Documentation sections" className="space-y-6">
            <Link
              href="/docs"
              className="flex items-center gap-2 rounded-btn px-3 py-1.5 text-sm font-medium text-fm-text hover:bg-fm-surface"
            >
              <Home className="h-4 w-4 text-fm-emerald" aria-hidden="true" />
              Docs Home
            </Link>

            {SECTION_ORDER.map((sectionName) => {
              const items = DOC_ARTICLES.filter((doc) => doc.section === sectionName);
              return (
                <div key={sectionName}>
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-fm-secondary">
                    {sectionName}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {items.map((item) => {
                      const active = item.slug === article.slug;
                      const Icon = ARTICLE_ICONS[item.slug] ?? BookOpen;
                      return (
                        <li key={item.slug}>
                          <Link
                            href={`/docs/${item.slug}`}
                            className={cn(
                              'flex items-center gap-2 rounded-btn px-3 py-2 text-sm font-medium transition-colors',
                              active
                                ? 'bg-fm-mint text-emerald-900'
                                : 'text-fm-secondary hover:bg-fm-surface hover:text-fm-text',
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </aside>

          {/* Center Article Surface */}
          <article className="rounded-card border border-fm-border bg-fm-surface p-6 shadow-sm sm:p-8">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-fm-secondary"
            >
              <Link href="/docs" className="hover:text-fm-text">
                Documentation
              </Link>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{article.section}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium text-fm-text">{article.title}</span>
            </nav>

            <h2 className="text-2xl font-bold tracking-tight text-fm-text sm:text-3xl">
              {article.title}
            </h2>
            <p className="mt-2 text-base text-fm-secondary">{article.summary}</p>

            {article.slug === 'overview' && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-card border border-emerald-200 bg-fm-mint/40 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn bg-fm-surface text-fm-emerald shadow-sm">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-fm-text">New to FlowMate?</p>
                    <p className="text-xs text-fm-secondary">
                      Explore validated DAG graphs and expressions in our Workflows guide.
                    </p>
                  </div>
                </div>
                <Link
                  href="/docs/workflows"
                  className="inline-flex items-center gap-1.5 rounded-btn bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
                >
                  Read Workflows Guide
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            <div className="mt-8 space-y-8">
              {article.body.map((section) => (
                <section key={section.id} id={section.id} className="space-y-3">
                  <h3 className="text-lg font-semibold text-fm-text">{section.heading}</h3>
                  {section.paragraphs.map((p) => (
                    <p key={p} className="text-sm leading-6 text-fm-secondary">
                      {p}
                    </p>
                  ))}
                  {section.code && (
                    <pre className="overflow-x-auto rounded-btn bg-slate-900 p-4 text-xs text-emerald-300">
                      <code>{section.code}</code>
                    </pre>
                  )}
                </section>
              ))}
            </div>

            {article.slug === 'overview' && (
              <div className="mt-8 border-t border-fm-border pt-6">
                <p className="text-sm font-semibold text-fm-text">Example Trigger → Action Pipeline</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-card border border-fm-border bg-fm-bg p-4">
                  {[
                    { key: 'webhook', title: 'Webhook', sub: 'Signed payload' },
                    { key: 'mongodb', title: 'MongoDB', sub: 'Save checkpoint' },
                    { key: 'gmail', title: 'Gmail', sub: 'Send confirmation' },
                  ].map((node, idx) => (
                    <div key={node.key} className="flex items-center gap-3">
                      <div className="flex items-center gap-2.5 rounded-btn border border-fm-border bg-fm-surface px-3 py-2 shadow-sm">
                        <IntegrationIcon integrationKey={node.key} className="h-4 w-4" />
                        <div>
                          <p className="text-xs font-semibold text-fm-text">{node.title}</p>
                          <p className="text-[11px] text-fm-secondary">{node.sub}</p>
                        </div>
                      </div>
                      {idx < 2 && (
                        <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Right Sticky TOC & System Status Card */}
          <aside aria-label="On this page" className="hidden space-y-6 lg:block">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-fm-secondary">
                On this page
              </p>
              <ul className="mt-3 space-y-2 border-l border-fm-border pl-3 text-xs text-fm-secondary">
                {article.headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="transition-colors hover:text-fm-emerald">
                      {h.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-card border border-fm-border bg-fm-surface p-4 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-semibold text-fm-text">
                <Activity className="h-4 w-4 text-fm-emerald" aria-hidden="true" />
                System Health
              </div>
              <p className="mt-1.5 text-xs leading-5 text-fm-secondary">
                Check live MongoDB Replica Set and Redis queue readiness anytime.
              </p>
              <Link
                href="/status"
                className="mt-3 inline-flex w-full items-center justify-center rounded-btn border border-fm-border bg-fm-bg px-3 py-1.5 text-xs font-medium text-fm-text hover:bg-fm-mint/40"
              >
                View Status Page
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Ctrl+K Search Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-lg p-0">
          <DialogTitle className="sr-only">Search Documentation</DialogTitle>
          <div className="flex items-center border-b border-fm-border px-3">
            <Search className="h-4 w-4 text-fm-secondary" aria-hidden="true" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filtered[0]) {
                  e.preventDefault();
                  router.push(`/docs/${filtered[0].slug}`);
                  setSearchOpen(false);
                }
              }}
              placeholder="Search documentation..."
              className="h-11 w-full bg-transparent px-3 text-sm text-fm-text focus:outline-none"
            />
          </div>
          <nav aria-label="Search results" className="max-h-72 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-sm text-fm-secondary">
                No matching documentation found.
              </div>
            ) : (
              <ul className="space-y-1">
                {filtered.map((doc) => (
                  <li key={doc.slug}>
                    <Link
                      href={`/docs/${doc.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="block w-full rounded-btn px-3 py-2 text-sm transition-colors hover:bg-fm-mint hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                    >
                      <div className="font-medium">{doc.title}</div>
                      <div className="text-xs text-fm-secondary">{doc.summary}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </nav>
        </DialogContent>
      </Dialog>
    </div>
  );
}
