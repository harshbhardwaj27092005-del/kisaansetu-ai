'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Clock } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { COPY, MODULES_META } from '@/lib/i18n/translations';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { CheckCircleSvg } from '@/components/ui/Icons';
import { EmptyState, LoadingSkeleton } from '@/components/ui/StateFeedback';

interface ScheduledModuleShellProps {
  moduleId: string;
}

export function ScheduledModuleShell({ moduleId }: ScheduledModuleShellProps) {
  const { language } = useAppContext();
  const t = COPY[language];
  const [showSkeleton, setShowSkeleton] = useState(false);

  const meta = MODULES_META.find((m) => m.id === moduleId) ?? MODULES_META[0];
  const title = language === 'hi' ? meta.titleHi : meta.titleEn;
  const summary = language === 'hi' ? meta.summaryHi : meta.summaryEn;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToDashboard}</span>
        </Link>

        <Badge variant="info">
          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {t.scheduledLabel} · Phase {meta.phase}
          </span>
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{summary}</CardDescription>
            </div>
            <Button
              variant={showSkeleton ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowSkeleton((prev) => !prev)}
            >
              {showSkeleton ? (
                <CheckCircleSvg active className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{showSkeleton ? t.stateReady : t.stateLoading}</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {showSkeleton ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <EmptyState
              title={`${title} — ${t.phaseNoticeTitle}`}
              description={t.phaseNoticeBody}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
