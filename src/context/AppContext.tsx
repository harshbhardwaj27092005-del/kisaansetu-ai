'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthMode, Language, ToastMessage, UserProfile, UserRole } from '@/types/kisansetu';
import { DEMO_PROFILES } from '@/lib/demo/demoData';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { sanitizeText } from '@/lib/validation/auth';

import { ServiceWorkerRegistrar } from '@/components/pwa/ServiceWorkerRegistrar';

export interface ProfileEdits {
  district: string;
  primaryCrop: string;
  locationDetail: string;
}

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  isOnline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  authMode: AuthMode;
  authLoading: boolean;
  supabaseConfigured: boolean;
  profile: UserProfile | null;
  enterDemoMode: (role?: UserRole) => void;
  switchDemoRole: (role: UserRole) => void;
  updateProfileDetails: (edits: ProfileEdits) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = 'kisansetu_lang';
const DEMO_ROLE_STORAGE_KEY = 'kisansetu_demo_role';
const DEMO_EDITS_STORAGE_KEY = 'kisansetu_demo_profile_edits';

function loadDemoWithEdits(role: UserRole): UserProfile {
  const base = DEMO_PROFILES[role];
  try {
    const raw = window.localStorage.getItem(DEMO_EDITS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<ProfileEdits>;
    return {
      ...base,
      district: sanitizeText(parsed.district, 80) || base.district,
      primaryCrop: sanitizeText(parsed.primaryCrop, 60) || base.primaryCrop,
      locationDetail: sanitizeText(parsed.locationDetail, 120) || base.locationDetail,
    };
  } catch {
    return base;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');
  const [rawOnline, setRawOnline] = useState<boolean>(true);
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const isOnline = rawOnline && !simulatedOffline;
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [authMode, setAuthMode] = useState<AuthMode>('guest');
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const supabaseConfigured = isSupabaseConfigured();

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const client = createSupabaseBrowserClient();
      if (client) {
        const {
          data: { user },
        } = await client.auth.getUser();

        if (user) {
          const { data: row } = await client
            .from('profiles')
            .select(
              'full_name, role, district, primary_crop, location_detail, preferred_language, buyer_verified'
            )
            .eq('id', user.id)
            .maybeSingle();

          const role = (row?.role as UserRole) || (user.user_metadata?.role as UserRole) || 'farmer';
          const prefLang =
            (row?.preferred_language as Language) ||
            (user.user_metadata?.preferred_language as Language) ||
            'en';

          setProfile({
            id: user.id,
            email: user.email ?? '',
            fullName: row?.full_name || (user.user_metadata?.full_name as string) || 'KisanSetu User',
            role,
            district: row?.district || (user.user_metadata?.district as string) || 'Jaipur',
            primaryCrop:
              row?.primary_crop || (user.user_metadata?.primary_crop as string) || 'Tomato',
            locationDetail:
              row?.location_detail ||
              (user.user_metadata?.location_detail as string) ||
              'Local Village Block',
            preferredLanguage: prefLang,
            buyerVerified: Boolean(row?.buyer_verified),
            isDemo: false,
          });
          setAuthMode('supabase');
          setAuthLoading(false);
          return;
        }
      }

      const savedDemoRole = window.localStorage.getItem(DEMO_ROLE_STORAGE_KEY) as UserRole | null;
      if (savedDemoRole && DEMO_PROFILES[savedDemoRole]) {
        setProfile(loadDemoWithEdits(savedDemoRole));
        setAuthMode('demo');
      } else {
        setProfile(null);
        setAuthMode('guest');
      }
    } catch {
      setProfile(null);
      setAuthMode('guest');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'hi') {
        setLanguageState(savedLang);
      }
    } catch {
      // Ignore storage errors
    }

    setRawOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    const handleOnline = () => setRawOnline(true);
    const handleOffline = () => setRawOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    void refreshSession();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshSession]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'en' ? 'hi' : 'en';
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const enterDemoMode = useCallback((role: UserRole = 'farmer') => {
    try {
      window.localStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore
    }
    setProfile(loadDemoWithEdits(role));
    setAuthMode('demo');
  }, []);

  const switchDemoRole = useCallback((role: UserRole) => {
    try {
      window.localStorage.setItem(DEMO_ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore
    }
    setProfile(loadDemoWithEdits(role));
    setAuthMode('demo');
  }, []);

  const updateProfileDetails = useCallback(
    async (edits: ProfileEdits): Promise<{ ok: boolean; error?: string }> => {
      const district = sanitizeText(edits.district, 80);
      const primaryCrop = sanitizeText(edits.primaryCrop, 60);
      const locationDetail = sanitizeText(edits.locationDetail, 120);

      if (district.length < 2 || primaryCrop.length < 2 || locationDetail.length < 2) {
        return {
          ok: false,
          error: 'District, primary crop, and location must each be at least 2 characters.',
        };
      }

      if (authMode === 'demo' && profile) {
        const nextEdits: ProfileEdits = { district, primaryCrop, locationDetail };
        try {
          window.localStorage.setItem(DEMO_EDITS_STORAGE_KEY, JSON.stringify(nextEdits));
        } catch {
          // Ignore
        }
        setProfile({ ...profile, ...nextEdits });
        return { ok: true };
      }

      if (authMode === 'supabase' && profile) {
        const client = createSupabaseBrowserClient();
        if (!client) {
          return { ok: false, error: 'Supabase client unavailable.' };
        }
        const { error: dbErr } = await client
          .from('profiles')
          .update({
            district,
            primary_crop: primaryCrop,
            location_detail: locationDetail,
            updated_at: new Date().toISOString(),
          })
          .eq('id', profile.id);

        if (dbErr) {
          return { ok: false, error: dbErr.message };
        }

        await client.auth.updateUser({
          data: {
            district,
            primary_crop: primaryCrop,
            location_detail: locationDetail,
          },
        });

        setProfile({ ...profile, district, primaryCrop, locationDetail });
        return { ok: true };
      }

      return { ok: false, error: 'Please sign in or enter DEMO mode first.' };
    },
    [authMode, profile]
  );

  const signOut = useCallback(async () => {
    try {
      window.localStorage.removeItem(DEMO_ROLE_STORAGE_KEY);
      window.localStorage.removeItem(DEMO_EDITS_STORAGE_KEY);
    } catch {
      // Ignore
    }
    const client = createSupabaseBrowserClient();
    if (client) {
      await client.auth.signOut();
    }
    setProfile(null);
    setAuthMode('guest');
  }, []);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        isOnline,
        simulatedOffline,
        setSimulatedOffline,
        toasts,
        pushToast,
        dismissToast,
        authMode,
        authLoading,
        supabaseConfigured,
        profile,
        enterDemoMode,
        switchDemoRole,
        updateProfileDetails,
        signOut,
        refreshSession,
      }}
    >
      <ServiceWorkerRegistrar />
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
