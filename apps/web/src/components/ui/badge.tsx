import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        emerald: 'bg-fm-mint text-fm-emerald',
        neutral: 'border border-fm-border bg-fm-bg text-fm-secondary',
        warning: 'bg-amber-100 text-amber-800',
        error: 'bg-red-100 text-fm-error',
        info: 'bg-blue-100 text-fm-info',
      },
    },
    defaultVariants: {
      variant: 'emerald',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
