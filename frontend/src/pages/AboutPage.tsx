import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Sprout, ShieldCheck, MapPin } from 'lucide-react';

export const AboutPage: React.FC = () => (
  <div className="min-h-screen bg-cream-100">
    <Navbar />
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="card p-8 sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
          <Sprout className="h-4 w-4" /> About KisanKart (AgriConnect)
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold text-slate-900">
          Building Direct, Transparent Agricultural Trade
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          KisanKart (AgriConnect) eliminates unnecessary intermediaries between Telangana farmers and business buyers—including supermarkets, restaurants, grocery stores, wholesalers, and distributors.
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-2xl bg-cream-50 p-5">
            <MapPin className="h-6 w-6 text-forest-600" />
            <h3 className="mt-3 font-display text-lg font-bold">Telangana-First, India-Ready</h3>
            <p className="mt-1 text-sm text-slate-600">
              Focused initially on Hyderabad, Rangareddy, Medchal–Malkajgiri, Sangareddy, Vikarabad, Nalgonda, and Mahabubnagar.
            </p>
          </div>
          <div className="rounded-2xl bg-cream-50 p-5">
            <ShieldCheck className="h-6 w-6 text-forest-600" />
            <h3 className="mt-3 font-display text-lg font-bold">Verified & Traceable</h3>
            <p className="mt-1 text-sm text-slate-600">
              Every farm goes through admin verification and every harvest carries batch-level origin & grade data.
            </p>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
);
