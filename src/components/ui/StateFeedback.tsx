'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Inbox, RefreshCw, X, XCircle } from 'lucide-react';
import { Button } from './Button';
import { useAppContext } from '@/context/AppContext';

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading content"
      className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-4"
    >
      <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-2 rounded border border-slate-100 bg-slate-50 p-3"
          >
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-4 py-6 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-green-700">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-sm font-bold text-slate-900 sm:text-base">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">{description}</p>
      {actionLabel && onAction ? (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-3.5">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  description: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, description, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-bold text-red-900">{title}</h3>
          <p className="mt-0.5 text-xs text-red-800 sm:text-sm">{description}</p>
        </div>
      </div>
      {retryLabel && onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

const TOAST_ICON = {
  success: <CheckCircle2 className="h-4 w-4 text-green-700 shrink-0" aria-hidden="true" />,
  info: <Info className="h-4 w-4 text-sky-700 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />,
  error: <XCircle className="h-4 w-4 text-red-700 shrink-0" aria-hidden="true" />,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useAppContext();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-3 bottom-18 z-50 flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 lg:bottom-4 lg:right-4"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 shadow-md"
        >
          {TOAST_ICON[toast.type]}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 sm:text-sm">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-xs text-slate-600">{toast.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
