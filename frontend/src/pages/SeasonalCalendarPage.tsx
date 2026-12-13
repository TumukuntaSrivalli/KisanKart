import React, { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { api } from '../api/client';
import { Product } from '../types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const SeasonalCalendarPage: React.FC = () => {
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    api
      .get('/products', { params: { seasonMonth: selectedMonth } })
      .then((r) => setProducts(r.data.products || []))
      .catch(() => setProducts([]));
  }, [selectedMonth]);

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">Seasonal Product Calendar</h1>
            <p className="text-sm text-slate-600">Plan bulk procurement around Telangana harvest cycles.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {MONTHS.map((m, idx) => {
            const monthNum = idx + 1;
            return (
              <button
                key={m}
                onClick={() => setSelectedMonth(monthNum)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  selectedMonth === monthNum
                    ? 'bg-forest-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
};
