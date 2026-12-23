import React from 'react';
import { Link } from '../router/Router';
import { Sprout, Mail, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const Footer: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-forest-100 bg-forest-900 text-forest-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-harvest-500 text-slate-950">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold text-white">{t('brand')}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-forest-200">
            {t('footerDesc')}
          </p>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">{t('footerMarketplace')}</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li><Link to="/marketplace" className="hover:text-white">{t('exploreProducts')}</Link></li>
            <li><Link to="/farmers" className="hover:text-white">{t('verifiedFarmersLink')}</Link></li>
            <li><Link to="/seasonal-calendar" className="hover:text-white">{t('navCalendar')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">{t('footerCompany')}</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li><Link to="/about" className="hover:text-white">{t('aboutAgriConnect')}</Link></li>
            <li><Link to="/register?role=FARMER" className="hover:text-white">{t('joinAsFarmer')}</Link></li>
            <li><Link to="/register?role=BUYER" className="hover:text-white">{t('registerAsBuyer')}</Link></li>
            <li><Link to="/contact" className="hover:text-white">{t('contactSupport')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">{t('footerHub')}</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-harvest-400" />
              <span>T-Hub Phase 2, Madhapur, Hyderabad, Telangana 500081</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-harvest-400" />
              <span>+91 40 2345 6789</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-harvest-400" />
              <span>support@kisankart.in</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-forest-800 py-5 text-center text-xs text-forest-300">
        © {new Date().getFullYear()} {t('brand')} (AgriConnect). {t('footerCopy')}
      </div>
    </footer>
  );
};
