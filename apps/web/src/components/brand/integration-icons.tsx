import { Clock, Globe, Play, Webhook, Zap } from 'lucide-react';
import { cn } from '@/lib/cn';

function SlackIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path
        fill="#E01E5A"
        d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313z"
      />
      <path
        fill="#36C5F0"
        d="M8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312z"
      />
      <path
        fill="#2EB67D"
        d="M18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312z"
      />
      <path
        fill="#ECB22E"
        d="M15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"
      />
    </svg>
  );
}

function GmailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path fill="#4285F4" d="M2 18.5V7.5l4.5 3.4V20H3.5A1.5 1.5 0 0 1 2 18.5z" />
      <path fill="#34A853" d="M17.5 20V10.9L22 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-3z" />
      <path fill="#FBBC04" d="M17.5 10.9V5.4l1.35-1.02A2 2 0 0 1 22 5.98V7.5l-4.5 3.4z" />
      <path fill="#EA4335" d="M6.5 10.9V5.4L12 9.55l5.5-4.15v5.5L12 15.05 6.5 10.9z" />
      <path fill="#C5221F" d="M2 7.5V5.98a2 2 0 0 1 3.15-1.6L6.5 5.4v5.5L2 7.5z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path
        fill="#181717"
        d="M12 .5C5.37.5 0 5.78 0 12.29c0 5.21 3.44 9.63 8.21 11.19.6.11.82-.26.82-.57 0-.28-.01-1.03-.02-2.02-3.34.71-4.04-1.58-4.04-1.58-.55-1.36-1.33-1.72-1.33-1.72-1.09-.73.08-.72.08-.72 1.2.08 1.84 1.21 1.84 1.21 1.07 1.8 2.81 1.28 3.49.98.11-.76.42-1.28.76-1.58-2.67-.3-5.47-1.31-5.47-5.82 0-1.29.47-2.34 1.24-3.16-.12-.3-.54-1.5.12-3.12 0 0 1.01-.32 3.3 1.21a11.7 11.7 0 0 1 6 0c2.29-1.53 3.3-1.21 3.3-1.21.66 1.62.24 2.82.12 3.12.77.82 1.24 1.87 1.24 3.16 0 4.52-2.81 5.52-5.49 5.81.43.36.81 1.08.81 2.18 0 1.57-.01 2.84-.01 3.22 0 .32.22.69.83.57C20.57 21.91 24 17.49 24 12.29 24 5.78 18.63.5 12 .5z"
      />
    </svg>
  );
}

function NotionIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
      <path
        fill="#0F172A"
        d="M7.5 17.5V7h2.1l4.9 6.6V7h2v10.5h-2l-5-6.8v6.8h-2z"
      />
    </svg>
  );
}

function MongoDbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path
        fill="#13AA52"
        d="M12 1.5C9.4 5.1 6.5 8.5 6.5 13.1c0 3.7 2.3 6.5 5 7.5V1.5h.5z"
      />
      <path
        fill="#00684A"
        d="M12 1.5v19.1c2.7-1 5-3.8 5-7.5 0-4.6-2.9-8-5-11.6z"
      />
      <path fill="#A6B0B2" d="M11.4 19.8h1.2v2.9h-1.2z" />
    </svg>
  );
}

function GoogleSheetsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path
        fill="#0F9D58"
        d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"
      />
      <path fill="#87CEAC" d="M14.5 2v5.5H20L14.5 2z" />
      <path
        fill="#FFFFFF"
        d="M7.5 11v7h9v-7h-9zm1.5 1.5h2.25v1.3H9v-1.3zm3.75 0H15v1.3h-2.25v-1.3zM9 15.1h2.25v1.4H9v-1.4zm3.75 0H15v1.4h-2.25v-1.4z"
      />
    </svg>
  );
}

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)}>
      <path
        fill="#5865F2"
        d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.3 18.3 0 0 0-5.48 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04c-1.7.29-3.34.81-4.89 1.52a.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06c0 .02.01.05.03.06a19.9 19.9 0 0 0 6 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.22-2a.08.08 0 0 0-.04-.1 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01c.12.1.25.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.1c.36.7.77 1.37 1.23 2a.08.08 0 0 0 .08.03 19.8 19.8 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42z"
      />
    </svg>
  );
}

export function IntegrationIcon({
  integrationKey,
  className,
}: {
  integrationKey: string;
  className?: string;
}) {
  switch (integrationKey) {
    case 'slack':
      return <SlackIcon className={className} />;
    case 'gmail':
      return <GmailIcon className={className} />;
    case 'github':
      return <GitHubIcon className={className} />;
    case 'notion':
      return <NotionIcon className={className} />;
    case 'mongodb':
      return <MongoDbIcon className={className} />;
    case 'google_sheets':
      return <GoogleSheetsIcon className={className} />;
    case 'discord':
      return <DiscordIcon className={className} />;
    case 'webhook':
      return <Webhook className={cn('h-4 w-4 shrink-0 text-fm-emerald', className)} aria-hidden="true" />;
    case 'schedule':
      return <Clock className={cn('h-4 w-4 shrink-0 text-fm-info', className)} aria-hidden="true" />;
    case 'http':
      return <Globe className={cn('h-4 w-4 shrink-0 text-fm-nodePurple', className)} aria-hidden="true" />;
    case 'manual':
      return <Play className={cn('h-4 w-4 shrink-0 text-fm-emerald', className)} aria-hidden="true" />;
    default:
      return <Zap className={cn('h-4 w-4 shrink-0 text-fm-emerald', className)} aria-hidden="true" />;
  }
}
