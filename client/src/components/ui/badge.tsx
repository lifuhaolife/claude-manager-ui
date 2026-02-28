import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-primary/20 text-primary border border-primary/30',
        secondary: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
        destructive: 'bg-red-500/20 text-red-400 border border-red-500/30',
        outline: 'border border-zinc-700 text-zinc-400',
        success: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
        warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
        haiku: 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30',
        sonnet: 'bg-violet-500/20 text-violet-400 border border-violet-500/30',
        opus: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
