import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from '../router/Router';
import { Sprout, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { TELANGANA_DISTRICTS } from '../types';
import { useLanguage } from '../context/LanguageContext';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get('role') as 'FARMER' | 'BUYER' | 'DELIVERY_MANAGER') || 'BUYER';

  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [role, setRole] = useState<'FARMER' | 'BUYER' | 'DELIVERY_MANAGER'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Rangareddy');
  const [address, setAddress] = useState('');
  const [farmName, setFarmName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Supermarket');
  const [gstNumber, setGstNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register({
        role,
        fullName,
        email,
        phone,
        password,
        district,
        address,
        farmName,
        businessName,
        businessType,
        gstNumber,
      });
      if (user.role === 'FARMER') navigate('/farmer');
      else if (user.role === 'BUYER') navigate('/buyer');
      else navigate('/delivery');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="card grid overflow-hidden lg:grid-cols-5">
          <div className="relative hidden flex-col justify-between bg-forest-800 p-8 text-white lg:col-span-2 lg:flex">
            <img
              src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1000&q=80"
              alt="Organic vegetables and Telangana farm produce"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-900/50 to-forest-900/40" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-harvest-300 backdrop-blur">
                <Sprout className="h-4 w-4" /> {t('brand')}
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-snug">
                {t('heroTitle')}
              </h2>
              <p className="mt-3 text-sm text-forest-100">{t('createAccountSub')}</p>
            </div>

            <div className="relative z-10 space-y-2.5 text-xs text-forest-100">
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> {t('verifiedFarmersLink')}</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> {t('why1Title')}</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> {t('paymentsInvoices')}</p>
            </div>
          </div>

          <div className="p-6 sm:p-8 lg:col-span-3">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">{t('createAccountTitle')}</h1>
            <p className="mt-1 text-sm text-slate-500">{t('createAccountSub')}</p>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {(['BUYER', 'FARMER', 'DELIVERY_MANAGER'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    role === r
                      ? 'border-forest-600 bg-forest-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
                  }`}
                >
                  {r === 'BUYER' ? t('roleBuyer') : r === 'FARMER' ? t('roleFarmer') : t('roleDelivery')}
                </button>
              ))}
            </div>

            {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('fullName')}</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input min-h-[44px]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('phoneNumber')}</label>
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="input min-h-[44px]" placeholder="+91 98480 00000" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('emailAddress')}</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input min-h-[44px]" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('passwordLabel')}</label>
                  <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input min-h-[44px]" />
                </div>
              </div>

              {role === 'FARMER' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('farmName')}</label>
                  <input required value={farmName} onChange={(e) => setFarmName(e.target.value)} className="input min-h-[44px]" />
                </div>
              )}

              {role === 'BUYER' && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">{t('businessName')}</label>
                    <input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="input min-h-[44px]" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">{t('businessType')}</label>
                    <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="input min-h-[44px]">
                      <option>Supermarket</option>
                      <option>Restaurant</option>
                      <option>Retailer</option>
                      <option>Wholesaler</option>
                      <option>Grocery Store</option>
                      <option>Distributor</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">{t('gstNumber')}</label>
                    <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} className="input min-h-[44px]" />
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('districtTelangana')}</label>
                  <select value={district} onChange={(e) => setDistrict(e.target.value)} className="input min-h-[44px]">
                    {TELANGANA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('fullAddress')}</label>
                  <input required value={address} onChange={(e) => setAddress(e.target.value)} className="input min-h-[44px]" />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary min-h-[44px] w-full">
                {loading ? t('creatingAccount') : t('registerAccountBtn')}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              {t('alreadyRegistered')} <Link to="/login" className="font-semibold text-forest-600 hover:underline">{t('signInBtn')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
