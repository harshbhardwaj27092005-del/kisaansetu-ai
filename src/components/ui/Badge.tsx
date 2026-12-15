import React from 'react';

type BadgeVariant = 'success' | 'softGreen' | 'warning' | 'danger' | 'info' | 'neutral' | 'demo';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-green-700 text-white border-green-700',
  softGreen: 'bg-emerald-50 text-emerald-950 border-emerald-300',
  warning: 'bg-amber-50 text-amber-950 border-amber-300',
  danger: 'bg-red-50 text-red-900 border-red-200',
  info: 'bg-sky-50 text-sky-900 border-sky-200',
  neutral: 'bg-slate-100 text-slate-800 border-slate-200',
  demo: 'bg-purple-50 text-purple-900 border-purple-200',
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-semibold leading-tight tracking-tight ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
