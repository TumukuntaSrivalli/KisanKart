import React, { useState } from 'react';
import { Link, useNavigate } from '../router/Router';
import { Sprout, Building2, Truck, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const navigateByRole = (role: string) => {
    if (role === 'FARMER') navigate('/farmer');
    else if (role === 'BUYER') navigate('/buyer');
    else if (role === 'DELIVERY_MANAGER') navigate('/delivery');
    else navigate('/admin');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigateByRole(user.role);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string) => {
    setError('');
    setEmail(demoEmail);
    setPassword('Password@123');
    setDemoLoading(demoEmail);
    try {
      const user = await login(demoEmail, 'Password@123');
      navigateByRole(user.role);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Demo login failed');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="card grid overflow-hidden lg:grid-cols-2">
          <div className="relative hidden flex-col justify-between bg-forest-800 p-10 text-white lg:flex">
            <img
              src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=1000&q=80"
              alt="Fresh harvest from Indian farms"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-900/50 to-forest-900/40" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-harvest-300 backdrop-blur">
                <Sprout className="h-4 w-4" /> {t('brand')} • {t('brandSub')}
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-snug">
                {t('heroTitle')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-forest-100">
                {t('heroSubtitle')}
              </p>
            </div>

            <div className="relative z-10 space-y-2.5 text-sm text-forest-100">
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> {t('verifiedFarmersLink')}</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> {t('liveOfferEngine')}</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> English • తెలుగు • हिन्दी</p>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            <div className="flex items-center gap-2 text-forest-700">
              <Sprout className="h-6 w-6" />
              <h1 className="font-display text-2xl font-extrabold">{t('signInTitle')}</h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">{t('signInSub')}</p>

            {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('emailAddress')}</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input min-h-[44px]" placeholder="you@kisankart.in" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('passwordLabel')}</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input min-h-[44px]" placeholder="••••••••" />
              </div>
              <button type="submit" disabled={loading} className="btn-primary min-h-[44px] w-full">
                {loading ? t('signingIn') : t('signInBtn')}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-2.5 text-xs font-semibold text-slate-500">{t('quickDemo')}</p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  disabled={Boolean(demoLoading) || loading}
                  onClick={() => quickDemoLogin('ramesh.farmer@kisankart.in')}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50 disabled:opacity-60"
                >
                  <Sprout className="h-4 w-4 text-forest-600" />
                  {demoLoading === 'ramesh.farmer@kisankart.in' ? t('signingIn') : t('farmerDemo')}
                </button>
                <button
                  type="button"
                  disabled={Boolean(demoLoading) || loading}
                  onClick={() => quickDemoLogin('buyer@freshmart.in')}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50 disabled:opacity-60"
                >
                  <Building2 className="h-4 w-4 text-harvest-600" />
                  {demoLoading === 'buyer@freshmart.in' ? t('signingIn') : t('buyerDemo')}
                </button>
                <button
                  type="button"
                  disabled={Boolean(demoLoading) || loading}
                  onClick={() => quickDemoLogin('delivery@kisankart.in')}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50 disabled:opacity-60"
                >
                  <Truck className="h-4 w-4 text-forest-600" />
                  {demoLoading === 'delivery@kisankart.in' ? t('signingIn') : t('deliveryDemo')}
                </button>
                <button
                  type="button"
                  disabled={Boolean(demoLoading) || loading}
                  onClick={() => quickDemoLogin('admin@kisankart.in')}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50 disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4 text-forest-700" />
                  {demoLoading === 'admin@kisankart.in' ? t('signingIn') : t('adminDemo')}
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-600">
              {t('newToKisanKart')} <Link to="/register" className="font-semibold text-forest-600 hover:underline">{t('createAccountLink')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
