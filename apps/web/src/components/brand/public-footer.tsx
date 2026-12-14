import Link from 'next/link';
import { ArrowUpRight, Github } from 'lucide-react';
import { FlowMateLogo } from './flowmate-logo';

const FOOTER_SECTIONS = [
  {
    title: 'Platform',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/status', label: 'System Status' },
    ],
  },
  {
    title: 'Documentation',
    links: [
      { href: '/docs', label: 'Overview & Quick Start' },
      { href: '/docs/workflows', label: 'Workflows & DAGs' },
      { href: '/docs/rest-api', label: 'REST API v1' },
    ],
  },
  {
    title: 'Get Started',
    links: [
      { href: '/login', label: 'Log in' },
      { href: '/register', label: 'Create Account' },
      {
        href: 'https://github.com/rakshithkumar608/FlowMate',
        label: 'GitHub Repository',
        external: true,
      },
    ],
  },
] as const;

export function PublicFooter() {
  return (
    <footer className="border-t border-fm-border bg-fm-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <FlowMateLogo href="/" />
            <p className="mt-3 max-w-xs text-sm leading-6 text-fm-secondary">
              Deterministic workflow automation with inspectable executions and safe failure
              recovery.
            </p>
            <Link
              href="/status"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-fm-border bg-fm-bg px-3 py-1 text-xs font-medium text-fm-secondary transition-colors hover:border-fm-emerald/40 hover:text-fm-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
            >
              <span className="h-2 w-2 rounded-full bg-fm-emerald" aria-hidden="true" />
              System Status
            </Link>
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8"
          >
            {FOOTER_SECTIONS.map((section) => (
              <div key={section.title}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-fm-text">
                  {section.title}
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-fm-secondary">
                  {section.links.map((item) => (
                    <li key={item.href}>
                      {'external' in item && item.external ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded transition-colors hover:text-fm-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <Link
                          href={item.href}
                          className="rounded transition-colors hover:text-fm-emerald focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-fm-border pt-6 text-xs text-fm-secondary sm:flex-row">
          <p>© {new Date().getFullYear()} FlowMate. Deterministic workflow automation platform.</p>
          <a
            href="https://github.com/rakshithkumar608/FlowMate"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="FlowMate GitHub Repository"
            className="inline-flex items-center gap-1.5 rounded-btn px-2 py-1 text-fm-secondary transition-colors hover:bg-fm-bg hover:text-fm-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            <span>Open Source</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
