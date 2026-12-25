import React, { useEffect, useState } from 'react';
import { useParams, Link } from '../router/Router';
import { MapPin, ShieldCheck, Star, ArrowLeft, ArrowRight } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { api } from '../api/client';
import { FarmerProfile, Product } from '../types';
import { useLanguage } from '../context/LanguageContext';

export const FarmerDetailPage: React.FC = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const [farmer, setFarmer] = useState<(FarmerProfile & { products?: Product[]; reviews?: any[] }) | null>(null);

  useEffect(() => {
    api.get(`/farmers/${id}`).then((r) => setFarmer(r.data.farmer)).catch(() => {});
  }, [id]);

  if (!farmer) {
    return (
      <div className="min-h-screen bg-cream-100">
        <Navbar />
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => window.history.forward()}
              className="btn-secondary min-h-[38px] px-3 py-1.5 text-xs"
            >
              Forward <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <Link to="/farmers" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> {t('farmerDirTitle')}
          </Link>
        </div>
        <div className="card p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-3xl font-extrabold text-slate-900">{farmer.farmName}</h1>
                {farmer.verificationStatus === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-3 py-1 text-xs font-semibold text-forest-700">
                    <ShieldCheck className="h-4 w-4" /> {t('verifiedBadge')}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">{t('managedBy')} {farmer.user?.fullName}</p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                <MapPin className="h-4 w-4 text-forest-600" /> {farmer.address}
              </p>
            </div>
            <div className="rounded-2xl bg-harvest-50 px-5 py-3 text-center">
              <div className="flex items-center justify-center gap-1 font-display text-2xl font-extrabold text-harvest-600">
                <Star className="h-5 w-5 fill-harvest-400" /> {farmer.ratingAvg.toFixed(1)}
              </div>
              <p className="text-xs text-slate-600">{farmer.ratingCount} {t('buyerReviews')}</p>
            </div>
          </div>
          {farmer.description && <p className="mt-4 text-sm text-slate-700">{farmer.description}</p>}
        </div>

        <h2 className="mt-10 font-display text-2xl font-bold text-slate-900">{t('availableFromFarm')}</h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {farmer.products?.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
};
