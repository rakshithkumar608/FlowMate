import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-fm-bg px-4 text-center">
      <FlowMateLogo href="/" />
      <p className="mt-8 text-xs font-semibold uppercase tracking-wider text-fm-emerald">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-fm-text">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-fm-secondary">
        The page you requested does not exist or has not been published yet.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/docs">Browse Docs</Link>
        </Button>
      </div>
    </div>
  );
}
