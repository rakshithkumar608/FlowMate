import * as React from 'react';
import { cn } from '@/lib/cn';

export function Alert({
  variant = 'info',
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: 'info' | 'warning' | 'error' | 'success' }) {
  const styles = {
    info: 'border-blue-200 bg-blue-50 text-blue-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-red-200 bg-red-50 text-fm-error',
    success: 'border-emerald-200 bg-fm-mint/60 text-fm-emerald',
  };
  return (
    <div
      role="alert"
      className={cn('rounded-card border p-4 text-sm', styles[variant], className)}
      {...props}
    />
  );
}
