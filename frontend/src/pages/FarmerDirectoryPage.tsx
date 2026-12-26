import React, { useEffect, useState } from 'react';
import { Link } from '../router/Router';
import { MapPin, ShieldCheck, Star, Search } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api } from '../api/client';
import { FarmerProfile, TELANGANA_DISTRICTS } from '../types';
import { useLanguage } from '../context/LanguageContext';

export const FarmerDirectoryPage: React.FC = () => {
  const { t } = useLanguage();
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [district, setDistrict] = useState('ALL');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [search, setSearch] = useState('');

  const loadFarmers = async () => {
    try {
      const params: Record<string, string> = {};
      if (district !== 'ALL') params.district = district;
      if (verifiedOnly) params.verified = 'true';
      if (search) params.search = search;
      const { data } = await api.get('/farmers', { params });
      setFarmers(data.farmers || []);
    } catch {
      setFarmers([]);
    }
  };

  useEffect(() => {
    loadFarmers();
  }, [district, verifiedOnly]);

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-extrabold text-slate-900">{t('farmerDirTitle')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('farmerDirSub')}</p>

        <div className="card mt-6 flex flex-wrap items-center gap-3 p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadFarmers()}
              placeholder={t('searchFarmerPlaceholder')}
              className="input pl-9"
            />
          </div>
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className="input w-48">
            <option value="ALL">{t('allDistricts')}</option>
            {TELANGANA_DISTRICTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded text-forest-600"
            />
            {t('verifiedOnly')}
          </label>
          <button onClick={loadFarmers} className="btn-primary">{t('filterBtn')}</button>
        </div>

        {farmers.length === 0 ? (
          <div className="card mt-8 p-12 text-center">
            <Search className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-900">No farmers found</h3>
            <p className="mt-1 text-sm text-slate-500">Try clearing your search or choosing another Telangana district.</p>
            <button
              type="button"
              onClick={() => {
                setDistrict('ALL');
                setVerifiedOnly(false);
                setSearch('');
              }}
              className="btn-secondary mt-4 py-2 px-4 text-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {farmers.map((f) => (
            <Link key={f.id} to={`/farmers/${f.id}`} className="card p-6 transition hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{f.farmName}</h3>
                  <p className="text-sm text-slate-600">{f.user?.fullName}</p>
                </div>
                {f.verificationStatus === 'VERIFIED' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-2.5 py-1 text-xs font-semibold text-forest-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> {t('verifiedBadge')}
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {t('pendingBadge')}
                  </span>
                )}
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">{f.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {f.primaryCrops?.map((crop) => (
                  <span key={crop} className="rounded-lg bg-cream-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {crop}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-forest-600" /> {f.district}
                </span>
                <span className="flex items-center gap-1 font-semibold text-harvest-600">
                  <Star className="h-3.5 w-3.5 fill-harvest-400" /> {f.ratingAvg.toFixed(1)} ({f.ratingCount})
                </span>
              </div>
            </Link>
          ))}
        </div>
        )}
      </div>
      <Footer />
    </div>
  );
};
