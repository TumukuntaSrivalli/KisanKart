import React, { useEffect, useState } from 'react';
import { useSearchParams } from '../router/Router';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { api } from '../api/client';
import { Category, Product, TELANGANA_DISTRICTS } from '../types';
import { useLanguage } from '../context/LanguageContext';

export const MarketplacePage: React.FC = () => {
  const { t, tCategory } = useLanguage();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [district, setDistrict] = useState('ALL');
  const [grade, setGrade] = useState('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [organic, setOrganic] = useState(false);
  const [sort, setSort] = useState('newest');

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { sort };
      if (search) params.search = search;
      if (category !== 'ALL') params.category = category;
      if (district !== 'ALL') params.district = district;
      if (grade !== 'ALL') params.grade = grade;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (organic) params.organic = 'true';

      const { data } = await api.get('/products', { params });
      setProducts(data.products || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Unable to load products.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [category, district, grade, organic, sort]);

  const resetFilters = () => {
    setSearch('');
    setCategory('ALL');
    setDistrict('ALL');
    setGrade('ALL');
    setMinPrice('');
    setMaxPrice('');
    setOrganic(false);
    setSort('newest');
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900">{t('marketTitle')}</h1>
            <p className="mt-1 text-sm text-slate-600">{t('marketSub')}</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchProducts();
            }}
            className="flex w-full gap-2 md:w-96"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="input pl-9"
              />
            </div>
            <button type="submit" className="btn-primary">
              {t('searchBtn')}
            </button>
          </form>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={() => setCategory('ALL')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === 'ALL'
                ? 'bg-forest-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
            }`}
          >
            {t('allProduce')}
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                category === c.slug
                  ? 'bg-forest-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
              }`}
            >
              {tCategory(c.name)}
            </button>
          ))}
        </div>

        <div className="card mt-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('categoryLabel')}</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="input py-2">
              <option value="ALL">{t('allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{tCategory(c.name)}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('districtLabel')}</label>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="input py-2">
              <option value="ALL">{t('allDistricts')}</option>
              {TELANGANA_DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('gradeLabel')}</label>
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className="input py-2">
              <option value="ALL">{t('allGrades')}</option>
              <option value="A_PLUS">{t('grade')} A+</option>
              <option value="A">{t('grade')} A</option>
              <option value="B">{t('grade')} B</option>
              <option value="ORGANIC">{t('organic')}</option>
            </select>
          </div>

          <div className="flex gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">{t('minPrice')}</label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                onBlur={fetchProducts}
                placeholder="0"
                className="input py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">{t('maxPrice')}</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                onBlur={fetchProducts}
                placeholder="500"
                className="input py-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">{t('sortBy')}</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="input py-2">
              <option value="newest">{t('sortNewest')}</option>
              <option value="price_asc">{t('sortPriceAsc')}</option>
              <option value="price_desc">{t('sortPriceDesc')}</option>
              <option value="qty_desc">{t('sortQtyDesc')}</option>
            </select>
          </div>

          <div className="flex items-end justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={organic}
                onChange={(e) => setOrganic(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-forest-600"
              />
              {t('organicOnly')}
            </label>
            <button onClick={resetFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600">
              <X className="h-3.5 w-3.5" /> {t('reset')}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {error}
          </div>
        )}
        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-80 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card mt-10 p-12 text-center">
            <SlidersHorizontal className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-800">{t('noMatchingProducts')}</h3>
            <p className="mt-1 text-sm text-slate-500">{t('noMatchingSub')}</p>
            <button onClick={resetFilters} className="btn-secondary mt-4">{t('resetFilters')}</button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};
