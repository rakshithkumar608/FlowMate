import Link from 'next/link';
import { cn } from '@/lib/cn';

export function FlowMateLogo({
  href = '/',
  showWordmark = true,
  className,
}: {
  href?: string;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald',
        className,
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-btn bg-fm-emerald text-white shadow-sm">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="12" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="6" cy="17.5" r="2.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="17.5" r="2.5" stroke="currentColor" strokeWidth="2" />
          <path
            d="M10.7 7.7L7.3 15.3M13.3 7.7L16.7 15.3M8.5 17.5H15.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className="text-lg font-bold tracking-tight text-fm-text">FlowMate</span>
      )}
    </Link>
  );
}
