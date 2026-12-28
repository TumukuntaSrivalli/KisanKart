import React, { useState, useEffect } from 'react';
import { User, Phone, Globe, CheckCircle2, AlertCircle, ArrowLeft, Save } from 'lucide-react';
import { Link } from '../router/Router';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage, Language } from '../context/LanguageContext';

export const EditProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { setLang } = useLanguage();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [language, setLanguage] = useState<Language>((user?.language as Language) || 'en');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
      if (user.language === 'en' || user.language === 'te' || user.language === 'hi') {
        setLanguage(user.language);
      }
    }
  }, [user]);

  const dashboardPath =
    user?.role === 'FARMER'
      ? '/farmer'
      : user?.role === 'BUYER'
        ? '/buyer'
        : user?.role === 'DELIVERY_MANAGER'
          ? '/delivery'
          : '/admin';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      await api.patch('/auth/me', {
        fullName: fullName.trim(),
        phone: phone.trim(),
        language,
      });
      setLang(language);
      await refreshUser();
      setStatus({ type: 'success', message: 'Saved! Your profile details have been updated.' });
    } catch (err: any) {
      setStatus({
        type: 'error',
        message: err.response?.data?.error || 'Failed to save changes. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <Link
          to={dashboardPath}
          className="mb-5 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>

        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-100 text-forest-700">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">Edit Profile</h1>
              <p className="text-sm text-slate-500">{user?.email} • {user?.role?.replace(/_/g, ' ')}</p>
            </div>
          </div>

          {status && (
            <div
              className={`mt-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                status.type === 'success'
                  ? 'border border-forest-200 bg-forest-50 text-forest-800'
                  : 'border border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <User className="h-4 w-4 text-forest-600" /> Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="input min-h-[48px] text-base"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Phone className="h-4 w-4 text-forest-600" /> Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input min-h-[48px] text-base"
                placeholder="+91 98480 00000"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Globe className="h-4 w-4 text-forest-600" /> Preferred Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="input min-h-[48px] text-base"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary min-h-[50px] w-full text-base"
            >
              <Save className="h-5 w-5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  );
};
