'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Database, KeyRound, Play, ShieldAlert, UserCheck } from 'lucide-react';
import { useAppContext } from '@/context/AppContext';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { AccountIcon, CheckCircleSvg } from '@/components/ui/Icons';
import type { UserRole } from '@/types/kisansetu';

const DISTRICTS = ['Jaipur', 'Sikar', 'Kota', 'Indore', 'Nashik', 'Agra', 'Alwar', 'Udaipur'];

export function AuthPortal() {
  const router = useRouter();
  const {
    language,
    supabaseConfigured,
    authMode,
    profile,
    enterDemoMode,
    signOut,
    refreshSession,
    pushToast,
  } = useAppContext();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [district, setDistrict] = useState('Jaipur');
  const [role, setRole] = useState<UserRole>('farmer');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const isHi = language === 'hi';

  const handleStartDemo = (demoRole: UserRole) => {
    enterDemoMode(demoRole);
    pushToast({
      type: 'info',
      title: isHi ? 'DEMO मोड सक्रिय' : 'Demo Mode Active',
      description: isHi
        ? 'यह सैंपल डेटा है (DEMO)। आप सभी डैशबोर्ड कार्ड देख सकते हैं।'
        : 'Loaded clearly labelled DEMO profile and sample dashboard snapshot.',
    });
    router.push('/');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setSubmitting(true);

    try {
      const valRes = await fetch('/api/auth/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: tab,
          email,
          password,
          fullName,
          district,
          role,
          preferredLanguage: language,
        }),
      });

      const valData = (await valRes.json()) as { valid: boolean; error?: string };
      if (!valRes.ok || !valData.valid) {
        setFormError(valData.error ?? 'Validation failed.');
        return;
      }

      if (!supabaseConfigured) {
        setFormError(
          isHi
            ? 'Supabase env keys (.env.local) सेट नहीं हैं। अभी टेस्ट करने के लिए दाईं ओर DEMO मोड उपयोग करें।'
            : 'Supabase environment variables are not configured in .env.local yet. Use Instant Demo Mode or add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY.'
        );
        return;
      }

      const client = createSupabaseBrowserClient();
      if (!client) {
        setFormError('Supabase client unavailable.');
        return;
      }

      if (tab === 'signup') {
        const { error } = await client.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              district: district.trim(),
              role,
              preferred_language: language,
            },
          },
        });
        if (error) {
          setFormError(error.message);
          return;
        }
        setFormSuccess(
          isHi
            ? 'अकाउंट बन गया! यदि ईमेल पुष्टि चालू है तो इनबॉक्स जांचें, या सीधे लॉगिन करें।'
            : 'Account created! Check your email for confirmation (if enabled) or sign in now.'
        );
        await refreshSession();
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) {
          setFormError(error.message);
          return;
        }
        await refreshSession();
        pushToast({
          type: 'success',
          title: isHi ? 'सफलतापूर्वक लॉगिन' : 'Signed In',
          description: isHi ? 'किसानसेतु डैशबोर्ड लोड हो गया।' : 'Connected to Supabase profile.',
        });
        router.push('/');
      }
    } catch {
      setFormError('Unexpected network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            {isHi ? 'किसानसेतु अकाउंट और डेमो मोड' : 'KisanSetu Account & Demo Access'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            {isHi
              ? supabaseConfigured
                ? 'Supabase सुरक्षित लॉगिन या तुरंत सैंपल देखने के लिए 1-क्लिक DEMO मोड चुनें।'
                : 'इस डेमो डिप्लॉयमेंट में Supabase कॉन्फ़िगर नहीं है (साइन-इन व RLS निष्क्रिय हैं)। तुरंत उपयोग के लिए 1-क्लिक DEMO मोड चुनें।'
              : supabaseConfigured
                ? 'Sign in with Supabase Auth (RLS-protected) or explore using DEMO mode.'
                : 'Supabase env vars are not configured in this deployment, so sign-in and PostgreSQL RLS are inactive here. Use Instant Demo Mode below.'}
          </p>
        </div>
        <Badge variant={supabaseConfigured ? 'success' : 'warning'}>
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {supabaseConfigured
              ? 'Supabase Configured'
              : 'Supabase Env Not Set (Demo Ready)'}
          </span>
        </Badge>
      </div>

      {authMode !== 'guest' && profile ? (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-green-700" aria-hidden="true" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{profile.fullName}</p>
                  {profile.isDemo ? <Badge variant="demo">DEMO</Badge> : null}
                  <Badge variant="neutral">{profile.role}</Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {profile.email} · {profile.district}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={() => router.push('/')}>
                {isHi ? 'डैशबोर्ड खोलें' : 'Go to Dashboard'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                {isHi ? 'लॉग आउट' : 'Sign Out'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4.5 w-4.5 text-green-700" aria-hidden="true" />
              <span>{isHi ? 'Supabase लॉगिन / रजिस्टर' : 'Supabase Authentication'}</span>
            </CardTitle>
            <CardDescription>
              {isHi
                ? supabaseConfigured
                  ? 'किसान, खरीदार/FPO या कोल्ड स्टोरेज मालिक के रूप में जुड़ें।'
                  : 'इस डिप्लॉयमेंट में निष्क्रिय — लाइव साइन-इन के लिए Supabase env keys आवश्यक हैं।'
                : supabaseConfigured
                  ? 'Role-based access protected by PostgreSQL Row Level Security.'
                  : 'Inactive in this demo deployment — requires NEXT_PUBLIC_SUPABASE_URL & ANON_KEY.'}
            </CardDescription>
            <div className="mt-3 flex gap-2">
              <Button
                size="sm"
                variant={tab === 'signin' ? 'primary' : 'outline'}
                onClick={() => {
                  setTab('signin');
                  setFormError(null);
                }}
              >
                <CheckCircleSvg active={tab === 'signin'} className="h-3.5 w-3.5" />
                <span>{isHi ? 'लॉगिन' : 'Sign In'}</span>
              </Button>
              <Button
                size="sm"
                variant={tab === 'signup' ? 'primary' : 'outline'}
                onClick={() => {
                  setTab('signup');
                  setFormError(null);
                }}
              >
                <AccountIcon active={tab === 'signup'} className="h-3.5 w-3.5" />
                <span>{isHi ? 'नया खाता' : 'Create Account'}</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3">
              {tab === 'signup' ? (
                <>
                  <div>
                    <label htmlFor="fullName" className="block text-xs font-semibold text-slate-800 sm:text-sm">
                      {isHi ? 'पूरा नाम' : 'Full Name'}
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ramesh Choudhary"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                    />
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="role" className="block text-xs font-semibold text-slate-800 sm:text-sm">
                        {isHi ? 'भूमिका (Role)' : 'Account Role'}
                      </label>
                      <select
                        id="role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                      >
                        <option value="farmer">{isHi ? 'किसान (Farmer)' : 'Farmer'}</option>
                        <option value="buyer">{isHi ? 'खरीदार / FPO' : 'Buyer / FPO'}</option>
                        <option value="storage_owner">
                          {isHi ? 'कोल्ड स्टोरेज मालिक' : 'Cold Storage Owner'}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="district" className="block text-xs font-semibold text-slate-800 sm:text-sm">
                        {isHi ? 'ज़िला' : 'District'}
                      </label>
                      <select
                        id="district"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
                      >
                        {DISTRICTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              ) : null}

              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-800 sm:text-sm">
                  {isHi ? 'ईमेल पता' : 'Email Address'}
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="farmer@example.com"
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-slate-800 sm:text-sm">
                  {isHi ? 'पासवर्ड' : 'Password'}
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tab === 'signup' ? 'Minimum 8 characters' : 'Enter password'}
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900"
                />
              </div>

              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800"
                >
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              ) : null}

              {formSuccess ? (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formSuccess}</span>
                </div>
              ) : null}

              <Button type="submit" fullWidth disabled={submitting}>
                {submitting
                  ? isHi
                    ? 'जांच हो रही है...'
                    : 'Validating...'
                  : tab === 'signin'
                    ? isHi
                      ? 'लॉगिन करें'
                      : 'Sign In'
                    : isHi
                      ? 'अकाउंट बनाएं'
                      : 'Create Account'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{isHi ? '1-क्लिक DEMO मोड' : 'Instant Hackathon Demo Mode'}</CardTitle>
              <Badge variant="demo">DEMO</Badge>
            </div>
            <CardDescription>
              {isHi
                ? 'बिना पासवर्ड बनाए किसान, खरीदार या कोल्ड स्टोरेज मालिक के रूप में सैंपल डैशबोर्ड देखें।'
                : 'Explore the Main Farmer Dashboard immediately with clearly labelled DEMO sample records.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-2.5">
            <Button variant="primary" fullWidth onClick={() => handleStartDemo('farmer')}>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'DEMO किसान के रूप में शुरू करें' : 'Enter as DEMO Farmer'}</span>
            </Button>

            <Button variant="secondary" fullWidth onClick={() => handleStartDemo('buyer')}>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'DEMO खरीदार / FPO देखें' : 'Enter as DEMO Buyer / FPO'}</span>
            </Button>

            <Button variant="outline" fullWidth onClick={() => handleStartDemo('storage_owner')}>
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>
                {isHi ? 'DEMO कोल्ड स्टोरेज मालिक देखें' : 'Enter as DEMO Storage Owner'}
              </span>
            </Button>

            <div className="border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
              <p className="font-semibold text-slate-800">
                {isHi ? 'डेटा ईमानदारी नोट:' : 'Honesty & RLS Notice:'}
              </p>
              <p className="mt-0.5">
                {isHi
                  ? 'DEMO मोड में हर सैंपल रिकॉर्ड पर DEMO लेबल दिखता है। वर्तमान डिप्लॉयमेंट में Supabase साइन-इन और RLS सक्रिय नहीं हैं (रेपो की supabase/schema.sql वैकल्पिक संदर्भ है)।'
                  : 'Every sample record in Demo Mode carries an explicit DEMO label. Live Supabase sign-in and RLS are not active in this deployment (supabase/schema.sql is optional setup reference).'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
