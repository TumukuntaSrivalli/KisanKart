import React, { useEffect, useState } from 'react';
import { Link } from '../router/Router';
import {
  ArrowRight,
  CheckCircle2,
  Handshake,
  ShieldCheck,
  Truck,
  Sprout,
  Building2,
  MapPin,
  Star,
  ChevronDown,
  Calculator,
  Sparkles,
  Leaf,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { api } from '../api/client';
import { Category, FarmerProfile, Product } from '../types';
import { useLanguage } from '../context/LanguageContext';

const CALCULATOR_CROPS = [
  { name: 'Desi Hybrid Tomatoes', directPrice: 25, mandiPrice: 31, farmerBonusPct: 18, slug: 'vegetables' },
  { name: 'Tandur Red Gram (Toor Dal)', directPrice: 138, mandiPrice: 162, farmerBonusPct: 15, slug: 'pulses' },
  { name: 'Aged Sona Masoori Rice', directPrice: 54, mandiPrice: 64, farmerBonusPct: 14, slug: 'grains' },
  { name: 'Salem Turmeric Fingers', directPrice: 165, mandiPrice: 195, farmerBonusPct: 20, slug: 'spices' },
  { name: 'Banganapalli Mangoes', directPrice: 85, mandiPrice: 105, farmerBonusPct: 19, slug: 'fruits' },
];

export const LandingPage: React.FC = () => {
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [stats, setStats] = useState({ farmers: 45, buyers: 120, products: 180, orders: 640 });
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');

  // Interactive Bulk Savings Calculator state
  const [calcCropIdx, setCalcCropIdx] = useState(0);
  const [calcQty, setCalcQty] = useState(500);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
    api.get('/products').then((r) => setProducts(r.data.products || [])).catch(() => {});
    api.get('/farmers?verified=true').then((r) => setFarmers((r.data.farmers || []).slice(0, 3))).catch(() => {});
    api.get('/admin/public-stats').then((r) => {
      if (r.data.stats) setStats(r.data.stats);
    }).catch(() => {});
  }, []);

  const activeCrop = CALCULATOR_CROPS[calcCropIdx];
  const directTotal = activeCrop.directPrice * calcQty;
  const mandiTotal = activeCrop.mandiPrice * calcQty;
  const buyerSavings = mandiTotal - directTotal;
  const farmerExtra = Math.round(directTotal * (activeCrop.farmerBonusPct / 100));

  const filteredProducts = (
    selectedDistrict === 'ALL' ? products : products.filter((p) => p.district === selectedDistrict)
  ).slice(0, 4);

  const faqs = [
    {
      q: 'How does direct price negotiation work on KisanKart?',
      a: 'Buyers can submit an offer below or at the listed price for bulk quantities. Farmers can accept, reject, or send a counter-offer. Once agreed, the negotiated price converts directly into a confirmed order.',
    },
    {
      q: 'Which districts in Telangana are currently supported?',
      a: 'We actively serve Hyderabad, Rangareddy, Medchal–Malkajgiri, Sangareddy, Vikarabad, Nalgonda, and Mahabubnagar, with a scalable architecture ready for pan-India expansion.',
    },
    {
      q: 'How are farmers verified on AgriConnect?',
      a: 'Farmers submit farm details, crop records, and supporting land/FPO documents. Our admin team reviews and approves profiles before awarding the Verified Farmer badge.',
    },
    {
      q: 'Can businesses order from multiple farmers in one checkout?',
      a: 'Yes! Add products from any number of farmers to your cart. At checkout, KisanKart automatically creates separate per-farmer fulfillment orders with independent tracking and invoices.',
    },
  ];

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-900 via-forest-800 to-forest-600 text-white">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(circle_at_top_right,_#fbbf24,_transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-harvest-300 backdrop-blur">
              <MapPin className="h-3.5 w-3.5" />
              Telangana B2B Agri-Trade • Hyderabad & 6+ Districts
            </span>
            <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-forest-100 sm:text-lg">
              {t('heroSubtitle')}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/marketplace" className="btn-harvest min-h-[46px] px-6 py-3 text-base">
                {t('exploreMarketplace')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=FARMER"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                {t('joinAsFarmer')}
              </Link>
              <Link
                to="/register?role=BUYER"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-transparent px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('registerAsBuyer')}
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs sm:text-sm">
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">0%</p>
                <p className="text-forest-200">Mandi Middlemen</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">100%</p>
                <p className="text-forest-200">Verified Farms</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">8-Stage</p>
                <p className="text-forest-200">Live Tracking</p>
              </div>
            </div>
          </div>

          <div className="relative grid grid-cols-12 gap-3 sm:gap-4">
            <div className="col-span-8 overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1595855759920-86582396756a?w=1000&q=80"
                alt="Fresh agricultural harvest crates from Telangana farms"
                className="h-64 w-full object-cover sm:h-96"
              />
            </div>
            <div className="col-span-4 flex flex-col gap-3 sm:gap-4">
              <div className="overflow-hidden rounded-2xl border border-white/15 shadow-xl">
                <img
                  src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80"
                  alt="Green agricultural farmland"
                  className="h-28 w-full object-cover sm:h-44"
                />
              </div>
              <div className="flex flex-1 flex-col justify-center rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur">
                <Leaf className="h-5 w-5 text-harvest-300" />
                <p className="mt-2 font-display text-xs font-bold text-white sm:text-sm">Dawn Harvest</p>
                <p className="mt-0.5 text-[11px] text-forest-100">Farm-gate pickup to store doorstep</p>
              </div>
            </div>

            <div className="col-span-12 -mt-2 rounded-2xl border border-forest-100 bg-white p-4 text-slate-900 shadow-xl sm:absolute sm:-bottom-5 sm:left-6 sm:mt-0 sm:w-80">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                  <Handshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Direct Farm-to-Business</p>
                  <p className="font-display text-sm font-bold text-forest-700">
                    Live Offer & Counter-Offer Engine
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. How AgriConnect Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">How AgriConnect Works</h2>
          <p className="mt-2 text-slate-600">Four transparent steps from farm harvest to business doorstep.</p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '01', title: 'List Harvest & Batches', desc: 'Verified farmers publish produce with grade, harvest date, MOQ, and farm location.' },
            { step: '02', title: 'Compare & Negotiate', desc: 'Businesses compare prices across farms, post bulk requirements, or negotiate directly.' },
            { step: '03', title: 'Confirm Bulk Orders', desc: 'Multi-farmer cart splits orders cleanly per farm with instant digital invoices.' },
            { step: '04', title: 'Tracked Farm Delivery', desc: 'Delivery managers assign fleet partners and update live 8-stage order milestones.' },
          ].map((item) => (
            <div key={item.step} className="card p-6 transition hover:-translate-y-1 hover:shadow-md">
              <span className="inline-block rounded-lg bg-forest-50 px-3 py-1 font-display text-sm font-extrabold text-forest-700">
                Step {item.step}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Feature: Live Bulk Price & Savings Calculator */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-forest-200 bg-gradient-to-br from-forest-50 via-white to-harvest-50 p-6 shadow-sm sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-600 px-3 py-1 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" /> Interactive Trade Estimator
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Bulk Price & Direct Savings Calculator
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                See how much your business saves—and how much more farmers earn—when you trade directly without mandi intermediaries.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    1. Select Produce
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CALCULATOR_CROPS.map((crop, idx) => (
                      <button
                        key={crop.name}
                        type="button"
                        onClick={() => setCalcCropIdx(idx)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                          calcCropIdx === idx
                            ? 'bg-forest-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-forest-400'
                        }`}
                      >
                        {crop.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600">
                    <span>2. Bulk Order Quantity</span>
                    <span className="rounded-lg bg-forest-100 px-2.5 py-1 text-sm text-forest-800">
                      {calcQty.toLocaleString('en-IN')} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={5000}
                    step={50}
                    value={calcQty}
                    onChange={(e) => setCalcQty(Number(e.target.value))}
                    className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-forest-200 accent-forest-600"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                    <span>50 kg</span>
                    <span>2,500 kg</span>
                    <span>5,000 kg</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-forest-100 bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2 text-forest-700">
                <Calculator className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">Estimated Order Breakdown</h3>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-forest-50 p-4">
                  <p className="text-xs font-medium text-forest-700">KisanKart Direct Total</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-forest-800">
                    ₹{directTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-xs text-forest-600">₹{activeCrop.directPrice}/kg</p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-4">
                  <p className="text-xs font-medium text-slate-500">Traditional Mandi Total</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-500 line-through">
                    ₹{mandiTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">₹{activeCrop.mandiPrice}/kg</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 rounded-2xl bg-harvest-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-harvest-700">Your Business Saves</p>
                  <p className="font-display text-xl font-extrabold text-harvest-700">
                    ₹{buyerSavings.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-forest-700">Extra Farmer Earnings</p>
                  <p className="font-display text-xl font-extrabold text-forest-700">
                    +₹{farmerExtra.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <Link to={`/marketplace?category=${activeCrop.slug}`} className="btn-primary mt-5 w-full">
                Browse {activeCrop.name} Listings <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Explore Product Categories */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-slate-900">Explore Product Categories</h2>
              <p className="mt-1 text-slate-600">Sourced directly from Telangana farms and FPO collectives.</p>
            </div>
            <Link to="/marketplace" className="text-sm font-semibold text-forest-600 hover:underline">
              View all →
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/marketplace?category=${cat.slug}`}
                className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-cream-50 p-4 transition hover:-translate-y-0.5 hover:border-forest-400 hover:bg-white hover:shadow-md"
              >
                <img
                  src={cat.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&q=80'}
                  alt={cat.name}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover transition duration-300 group-hover:scale-105"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-forest-700">
                    {cat.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
                  <span className="mt-2 inline-block text-xs font-semibold text-forest-600">
                    {cat._count?.products || 0} listings →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Agricultural Products with Interactive District Filter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">Featured Agricultural Products</h2>
            <p className="mt-1 text-slate-600">Freshly harvested batches ready for bulk B2B procurement.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'Rangareddy', 'Sangareddy', 'Nalgonda'].map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDistrict(d)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedDistrict === d
                    ? 'bg-forest-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
                }`}
              >
                {d === 'ALL' ? 'All Districts' : d}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* 5. Meet Verified Farmers */}
      <section className="bg-forest-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-slate-900">Meet Verified Farmers</h2>
              <p className="mt-1 text-slate-600">Trusted growers across Rangareddy, Sangareddy, Nalgonda & more.</p>
            </div>
            <Link to="/farmers" className="text-sm font-semibold text-forest-700 hover:underline">
              Farmer Directory →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {farmers.map((f) => (
              <Link key={f.id} to={`/farmers/${f.id}`} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">{f.farmName}</h3>
                    <p className="text-sm text-slate-600">{f.user?.fullName}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-2.5 py-1 text-xs font-semibold text-forest-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-slate-600">{f.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-forest-600" /> {f.district}, {f.state}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-harvest-600">
                    <Star className="h-3.5 w-3.5 fill-harvest-400" /> {f.ratingAvg.toFixed(1)} ({f.ratingCount})
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6, 7, 8. Why Choose AgriConnect + Benefits */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">Why Choose AgriConnect?</h2>
          <p className="mt-2 text-slate-600">Built specifically for transparent B2B agricultural trade.</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { icon: Handshake, title: 'Direct Price Negotiation', desc: 'Structured offer and counter-offer threads replace opaque mandi commissions.' },
            { icon: ShieldCheck, title: 'Batch & Farm Traceability', desc: 'Every listing includes harvest date, batch code, quality grade, and farm origin.' },
            { icon: Truck, title: 'End-to-End Logistics', desc: 'Dedicated delivery managers coordinate farm pickup to store doorstep.' },
          ].map((feat) => (
            <div key={feat.title} className="card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                <feat.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{feat.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{feat.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <div className="card border-forest-200 bg-forest-50/40 p-8">
            <div className="flex items-center gap-3">
              <Sprout className="h-7 w-7 text-forest-600" />
              <h3 className="font-display text-2xl font-bold text-forest-800">Benefits for Farmers</h3>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[
                'Sell directly to supermarkets, restaurants, and wholesalers at fair margins',
                'Set your own minimum order quantities and negotiate bulk deals',
                'Track revenue, best-selling crops, and downloadable sales reports',
                'Instant real-time alerts for enquiries, offers, and confirmed orders',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card border-harvest-200 bg-harvest-50/40 p-8">
            <div className="flex items-center gap-3">
              <Building2 className="h-7 w-7 text-harvest-600" />
              <h3 className="font-display text-2xl font-bold text-slate-900">Benefits for Businesses</h3>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[
                'Compare prices across multiple verified farmers in Telangana',
                'Post bulk Purchase Requirements and receive competitive farmer bids',
                'Join Group Buying pools to unlock wholesale pricing on smaller volumes',
                '1-click Reorder, GST-ready digital invoices, and live delivery tracking',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-harvest-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 9. Platform Statistics */}
      <section className="bg-forest-700 py-14 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 text-center sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
          {[
            { label: 'Registered Farmers & FPOs', value: `${stats.farmers}+` },
            { label: 'Business Buyers', value: `${stats.buyers}+` },
            { label: 'Active Produce Listings', value: `${stats.products}+` },
            { label: 'Bulk Orders Fulfilled', value: `${stats.orders}+` },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-display text-4xl font-extrabold text-harvest-400">{s.value}</p>
              <p className="mt-1 text-sm text-forest-100">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-3xl font-extrabold text-slate-900">Trusted Across Telangana</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              quote: 'Earlier I lost 18% to mandi agents. On KisanKart, FreshMart buys my Chevella tomatoes directly every week with transparent counter-offers.',
              author: 'Ramesh Reddy',
              role: 'Sri Sai Ram Organic Farms, Rangareddy',
            },
            {
              quote: 'Comparing Tandur toor dal and Nizamabad turmeric across verified farms saved our restaurant kitchens 14% on monthly procurement.',
              author: 'Meera Deshmukh',
              role: 'SpiceRoute Hospitality, Medchal–Malkajgiri',
            },
            {
              quote: 'Batch codes and 8-stage delivery tracking give our 12 Hyderabad supermarket stores complete confidence in produce freshness.',
              author: 'Karthikeya Varma',
              role: 'FreshMart Supermarkets, Hyderabad',
            },
          ].map((item) => (
            <div key={item.author} className="card p-6">
              <div className="flex gap-1 text-harvest-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-harvest-400" />
                ))}
              </div>
              <p className="mt-4 text-sm italic leading-relaxed text-slate-700">“{item.quote}”</p>
              <div className="mt-4 border-t border-slate-100 pt-3">
                <p className="font-display text-sm font-bold text-slate-900">{item.author}</p>
                <p className="text-xs text-slate-500">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 11. Frequently Asked Questions */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-3xl font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {faqs.map((faq, idx) => (
              <div key={faq.q} className="rounded-2xl border border-slate-200 bg-cream-50">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left font-display text-sm font-bold text-slate-900"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <p className="border-t border-slate-200/70 px-5 py-4 text-sm text-slate-600">{faq.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
