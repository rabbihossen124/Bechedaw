import { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'dark' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover border border-brand hover:border-brand-hover',
  dark: 'bg-ink text-surface hover:bg-ink-soft border border-ink',
  outline:
    'bg-transparent text-ink border border-border-dark hover:border-brand hover:text-brand',
  ghost: 'bg-transparent text-ink border border-transparent hover:text-brand',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs tracking-wider uppercase',
  md: 'px-6 py-2.5 text-xs tracking-wider uppercase',
  lg: 'px-8 py-3.5 text-xs tracking-widest uppercase',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[2px] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
