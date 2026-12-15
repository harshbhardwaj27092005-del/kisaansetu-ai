import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section
      className={`rounded-lg border border-slate-200 bg-white ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ children, className = '' }: CardProps) {
  return (
    <div className={`border-b border-slate-100 px-4 py-3 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }: CardProps) {
  return (
    <h2 className={`text-sm font-bold text-slate-900 sm:text-base ${className}`}>
      {children}
    </h2>
  );
}

export function CardDescription({ children, className = '' }: CardProps) {
  return (
    <p className={`mt-0.5 text-xs text-slate-600 sm:text-sm ${className}`}>{children}</p>
  );
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={`px-4 py-3 ${className}`}>{children}</div>;
}
