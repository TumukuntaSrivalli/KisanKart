import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Handshake,
  ShieldCheck,
  Truck,
  TrendingUp,
  Sprout,
  Building2,
  MapPin,
  Star,
  ChevronDown,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ProductCard } from '../components/ProductCard';
import { api } from '../api/client';
import { Category, FarmerProfile, Product } from '../types';
import { useLanguage } from '../context/LanguageContext';

export const LandingPage: React.FC = () => {
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [stats, setStats] = useState({ farmers: 45, buyers: 120, products: 180, orders: 640 });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
    api.get('/products').then((r) => setProducts((r.data.products || []).slice(0, 4))).catch(() => {});
    api.get('/farmers?verified=true').then((r) => setFarmers((r.data.farmers || []).slice(0, 3))).catch(() => {});
    api.get('/admin/public-stats').then((r) => {
      if (r.data.stats) setStats(r.data.stats);
    }).catch(() => {});
  }, []);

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
      <section className="relative overflow-hidden bg-gradient-to-br from-forest-800 via-forest-700 to-forest-600 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-harvest-300 backdrop-blur">
              <MapPin className="h-3.5 w-3.5" />
              Telangana B2B Agri-Trade • Hyderabad & Surrounding Districts
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-forest-100 sm:text-lg">
              {t('heroSubtitle')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/marketplace" className="btn-harvest px-6 py-3 text-base">
                {t('exploreMarketplace')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=FARMER"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                {t('joinAsFarmer')}
              </Link>
              <Link
                to="/register?role=BUYER"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-transparent px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t('registerAsBuyer')}
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1595855759920-86582396756a?w=1000&q=80"
                alt="Fresh agricultural harvest in Telangana"
                className="h-80 w-full object-cover sm:h-96"
              />
            </div>
            <div className="absolute -bottom-5 left-6 right-6 rounded-2xl border border-forest-100 bg-white p-4 text-slate-900 shadow-xl sm:left-auto sm:right-6 sm:w-72">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                  <Handshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Direct Farm-to-Business</p>
                  <p className="font-display text-sm font-bold text-forest-700">
                    Zero Middlemen • Live Negotiation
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
            <div key={item.step} className="card p-6">
              <span className="inline-block rounded-lg bg-forest-50 px-3 py-1 font-display text-sm font-extrabold text-forest-700">
                Step {item.step}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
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
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-cream-50 p-4 transition hover:border-forest-400 hover:bg-white hover:shadow-md"
              >
                <img
                  src={cat.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&q=80'}
                  alt={cat.name}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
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

      {/* 4. Featured Agricultural Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">Featured Agricultural Products</h2>
            <p className="mt-1 text-slate-600">Freshly harvested batches ready for bulk B2B procurement.</p>
          </div>
          <Link to="/marketplace" className="btn-secondary py-2">
            Browse Marketplace
          </Link>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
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
              <Link key={f.id} to={`/farmers/${f.id}`} className="card p-6 transition hover:shadow-md">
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

      {/* 6, 7, 8. Why Choose AgriConnect + Benefits for Farmers & Businesses */}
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
