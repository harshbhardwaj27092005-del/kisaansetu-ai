'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Languages, LogOut, Menu, Sprout, Wifi, WifiOff, X } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';
import { COPY, MODULES_META } from '@/lib/i18n/translations';
import { Badge } from '@/components/ui/Badge';
import {
  AccountIcon,
  DashboardIcon,
  MandiIcon,
  MarketIcon,
  MicIcon,
  OfflineIcon,
  StorageIcon,
  WeatherIcon,
} from '@/components/ui/Icons';
import { ToastContainer } from '@/components/ui/StateFeedback';
import type { IconProps } from '@/components/ui/Icons';
import type { Language, UserRole } from '@/types/kisansetu';

const ICON_MAP: Record<string, React.ComponentType<IconProps>> = {
  dashboard: DashboardIcon,
  weather: WeatherIcon,
  mandi: MandiIcon,
  storage: StorageIcon,
  marketplace: MarketIcon,
  assistant: MicIcon,
  offline: OfflineIcon,
};

const MOBILE_SHORT_LABELS: Record<string, { en: string; hi: string }> = {
  dashboard: { en: 'Home', hi: 'किसान' },
  weather: { en: 'Weather', hi: 'मौसम' },
  mandi: { en: 'Mandi', hi: 'मंडी' },
  storage: { en: 'Storage', hi: 'कोल्ड' },
  marketplace: { en: 'Market', hi: 'बाज़ार' },
};

const MOBILE_BOTTOM_IDS = new Set(['dashboard', 'weather', 'mandi', 'storage', 'marketplace']);

function formatRoleLabel(role: UserRole, lang: Language): string {
  if (lang === 'hi') {
    if (role === 'farmer') return 'किसान';
    if (role === 'buyer') return 'खरीदार';
    return 'कोल्ड स्टोरेज';
  }
  if (role === 'farmer') return 'Farmer';
  if (role === 'buyer') return 'Buyer / FPO';
  return 'Storage Owner';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language, toggleLanguage, isOnline, authMode, profile, signOut, pushToast } =
    useAppContext();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerScrollRef = useRef<HTMLDivElement | null>(null);
  const restoreScrollRef = useRef<boolean>(true);

  const openMobileMenu = () => {
    restoreScrollRef.current = true;
    setMobileMenuOpen(true);
  };

  const closeMobileMenu = (restoreScroll = true) => {
    restoreScrollRef.current = restoreScroll;
    setMobileMenuOpen(false);
  };

  useBodyScrollLock(mobileMenuOpen, {
    scrollableRef: drawerScrollRef,
    restoreScrollRef,
  });

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMobileMenu(true);
      }
    };

    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        closeMobileMenu(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    mq.addEventListener('change', handleViewportChange);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      mq.removeEventListener('change', handleViewportChange);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    restoreScrollRef.current = false;
    setMobileMenuOpen(false);
  }, [pathname]);

  const t = COPY[language];
  const isHi = language === 'hi';

  const handleLanguageSwitch = () => {
    const nextLang = language === 'en' ? 'hi' : 'en';
    toggleLanguage();
    pushToast({
      type: 'info',
      title: nextLang === 'hi' ? 'भाषा हिंदी में बदली गई' : 'Language switched to English',
      description:
        nextLang === 'hi'
          ? 'सभी मुख्य लेबल और नेविगेशन हिंदी में उपलब्ध हैं।'
          : 'Interface labels and navigation updated to English.',
    });
  };

  const handleSignOut = async () => {
    await signOut();
    closeMobileMenu(true);
    pushToast({
      type: 'info',
      title: isHi ? 'सत्र समाप्त किया गया' : 'Signed out',
      description: isHi ? 'आप गेस्ट व्यू पर आ गए हैं।' : 'Returned to guest mode.',
    });
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label={t.navLabel} className="space-y-1">
      {MODULES_META.map((mod) => {
        const Icon = ICON_MAP[mod.id] ?? DashboardIcon;
        const isActive = pathname === mod.href;
        const label = isHi ? mod.titleHi : mod.titleEn;

        return (
          <Link
            key={mod.id}
            href={mod.href}
            onClick={onNavigate}
            className={`flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? 'bg-green-700 text-white'
                : 'text-slate-700 hover:bg-emerald-50 hover:text-green-900'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon active={isActive} className="h-4.5 w-4.5 shrink-0" />
              <span>{label}</span>
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                isActive ? 'bg-green-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              P{mod.phase}
            </span>
          </Link>
        );
      })}

      <Link
        href="/auth"
        onClick={onNavigate}
        className={`flex min-h-[40px] items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
          pathname === '/auth'
            ? 'bg-green-700 text-white'
            : 'text-slate-700 hover:bg-emerald-50 hover:text-green-900'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <AccountIcon active={pathname === '/auth'} className="h-4.5 w-4.5 shrink-0" />
          <span>{isHi ? 'लॉगिन / DEMO' : 'Account & Demo'}</span>
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
            pathname === '/auth' ? 'bg-green-900 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          P2
        </span>
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f8faf9] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-100 px-4 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-700 text-white">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-slate-900">{t.brandName}</p>
              <p className="text-[11px] font-medium text-green-700">{t.brandSub}</p>
            </div>
          </Link>
          <p className="mt-2 text-xs text-slate-600">{t.tagline}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">{renderNavLinks()}</div>

        <div className="space-y-2.5 border-t border-slate-100 px-3.5 py-3">
          {profile ? (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-slate-900">{profile.fullName}</p>
                  {profile.isDemo ? <Badge variant="demo">DEMO</Badge> : null}
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                  {formatRoleLabel(profile.role, language)} · {profile.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-bold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isHi ? 'लॉग आउट' : 'Sign Out'}</span>
              </button>
            </div>
          ) : null}

          <Badge
            variant="softGreen"
            className="w-full justify-center px-2 py-1.5 text-center text-[11px] leading-tight whitespace-normal"
          >
            {t.phaseBadge}
          </Badge>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.navLabel}
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => closeMobileMenu(true)}
          />
          <div className="relative z-10 flex h-full w-68 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-700 text-white">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{t.brandName}</p>
                  <p className="text-[11px] font-medium text-green-700">{t.brandSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeMobileMenu(true)}
                aria-label={t.closeMenu}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div ref={drawerScrollRef} className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
              {renderNavLinks(() => closeMobileMenu(false))}
            </div>
            {profile ? (
              <div className="border-t border-slate-100 p-3">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-800 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>{isHi ? 'लॉग आउट' : 'Sign Out'}</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col pb-16 lg:pb-0 lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-5 sm:py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={openMobileMenu}
                aria-label={t.openMenu}
                aria-expanded={mobileMenuOpen}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex min-w-0 items-center gap-1.5 lg:hidden">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-green-700 text-white">
                  <Sprout className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                  {t.brandName}
                </span>
              </div>
              <div className="hidden lg:flex lg:items-center lg:gap-2">
                <Badge variant="softGreen">{t.phaseBadge}</Badge>
                {authMode === 'demo' ? <Badge variant="demo">DEMO</Badge> : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <span className="hidden sm:inline-flex">
                <Badge variant={isOnline ? 'success' : 'warning'}>
                  {isOnline ? (
                    <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isOnline ? t.online : t.offline}</span>
                </Badge>
              </span>

              <Link
                href="/auth"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:bg-slate-50 sm:text-sm"
              >
                <AccountIcon
                  active={pathname === '/auth'}
                  className="h-3.5 w-3.5 text-green-700 sm:h-4 sm:w-4"
                />
                <span>
                  {profile
                    ? profile.isDemo
                      ? 'DEMO'
                      : formatRoleLabel(profile.role, language)
                    : isHi
                      ? 'लॉगिन'
                      : 'Sign In'}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLanguageSwitch}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-green-700 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-950 hover:bg-emerald-100 cursor-pointer sm:text-sm"
              >
                <Languages className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span>{t.langToggleLabel}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-5 sm:py-5">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white lg:hidden"
      >
        <div className="grid grid-cols-5">
          {MODULES_META.filter((m) => MOBILE_BOTTOM_IDS.has(m.id)).map((mod) => {
            const Icon = ICON_MAP[mod.id] ?? DashboardIcon;
            const isActive = pathname === mod.href;
            const shortLabel =
              MOBILE_SHORT_LABELS[mod.id]?.[language] ??
              (isHi ? mod.titleHi.split(' ')[0] : mod.titleEn.split(' ')[0]);

            return (
              <Link
                key={mod.id}
                href={mod.href}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1 text-[11px] font-semibold ${
                  isActive ? 'text-green-700' : 'text-slate-600 hover:text-green-800'
                }`}
              >
                <Icon active={isActive} className="h-5 w-5" />
                <span className="max-w-[64px] truncate">{shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <ToastContainer />
    </div>
  );
}
