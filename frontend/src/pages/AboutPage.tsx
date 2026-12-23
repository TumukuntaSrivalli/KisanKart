import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Sprout, ShieldCheck, MapPin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="card p-8 sm:p-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
            <Sprout className="h-4 w-4" /> {t('aboutSectionBadge')}
          </span>
          <h1 className="mt-4 font-display text-4xl font-extrabold text-slate-900">
            {t('aboutPageTitle')}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {t('aboutSectionDesc')}
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl bg-cream-50 p-5">
              <MapPin className="h-6 w-6 text-forest-600" />
              <h3 className="mt-3 font-display text-lg font-bold">{t('aboutCard1Title')}</h3>
              <p className="mt-1 text-sm text-slate-600">{t('aboutCard1Desc')}</p>
            </div>
            <div className="rounded-2xl bg-cream-50 p-5">
              <ShieldCheck className="h-6 w-6 text-forest-600" />
              <h3 className="mt-3 font-display text-lg font-bold">{t('aboutCard2Title')}</h3>
              <p className="mt-1 text-sm text-slate-600">{t('aboutCard2Desc')}</p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};
