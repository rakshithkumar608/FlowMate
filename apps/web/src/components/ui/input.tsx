import * as React from 'react';
import { cn } from '@/lib/cn';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-btn border border-fm-border bg-fm-surface px-3 py-2 text-sm text-fm-text placeholder:text-fm-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald disabled:cursor-not-allowed disabled:opacity-50',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
