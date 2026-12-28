import React, { useEffect, useRef, useState } from 'react';
import { Link } from '../router/Router';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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

gsap.registerPlugin(ScrollTrigger);

const CALCULATOR_CROPS = [
  { name: 'Desi Hybrid Tomatoes', directPrice: 25, mandiPrice: 31, farmerBonusPct: 18, slug: 'vegetables' },
  { name: 'Tandur Red Gram (Toor Dal)', directPrice: 138, mandiPrice: 162, farmerBonusPct: 15, slug: 'pulses' },
  { name: 'Aged Sona Masoori Rice', directPrice: 54, mandiPrice: 64, farmerBonusPct: 14, slug: 'grains' },
  { name: 'Salem Turmeric Fingers', directPrice: 165, mandiPrice: 195, farmerBonusPct: 20, slug: 'spices' },
  { name: 'Banganapalli Mangoes', directPrice: 85, mandiPrice: 105, farmerBonusPct: 19, slug: 'fruits' },
];

const AnimatedCounter: React.FC<{ target: number; active: boolean }> = ({ target, active }) => {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const totalFrames = 32;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(target * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [target, active]);

  return <>{val.toLocaleString('en-IN')}+</>;
};

export const LandingPage: React.FC = () => {
  const { t, tCategory } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [farmers, setFarmers] = useState<FarmerProfile[]>([]);
  const [stats, setStats] = useState({ farmers: 0, buyers: 0, products: 0, orders: 0 });
  const [isSampleData, setIsSampleData] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedDistrict, setSelectedDistrict] = useState('ALL');
  const [calcCropIdx, setCalcCropIdx] = useState(0);
  const [calcQty, setCalcQty] = useState(500);
  const [statsVisible, setStatsVisible] = useState(false);

  const pageRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
    api.get('/products').then((r) => setProducts(r.data.products || [])).catch(() => {});
    api.get('/farmers?verified=true').then((r) => setFarmers((r.data.farmers || []).slice(0, 3))).catch(() => {});
    api.get('/admin/public-stats').then((r) => {
      if (r.data.stats) setStats(r.data.stats);
      setIsSampleData(Boolean(r.data.isSampleData));
    }).catch(() => {});
  }, []);

  // Native Intersection Observer for Platform Statistics count-up
  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // GSAP + ScrollTrigger timelines for scroll-driven sections
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.hero-parallax-img', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.from('.how-step-card', {
        y: 36,
        opacity: 0,
        duration: 0.65,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'all',
        scrollTrigger: {
          trigger: '.how-steps-grid',
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.why-feature-card', {
        y: 30,
        opacity: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: 'power2.out',
        clearProps: 'all',
        scrollTrigger: {
          trigger: '.why-features-grid',
          start: 'top 82%',
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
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
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
  ];

  return (
    <div ref={pageRef} className="min-h-screen bg-cream-100">
      <Navbar />

      {/* 1. Hero Section (Framer Motion staggered reveal + GSAP scroll parallax) */}
      <section className="hero-section relative overflow-hidden bg-gradient-to-br from-forest-900 via-forest-800 to-forest-600 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_#fbbf24,_transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1, duration: 0.45 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-harvest-300 backdrop-blur"
            >
              <MapPin className="h-3.5 w-3.5" />
              {t('heroBadge')}
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.55 }}
              className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl"
            >
              {t('heroTitle')}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.55 }}
              className="mt-4 max-w-xl text-base leading-relaxed text-forest-100 sm:text-lg"
            >
              {t('heroSubtitle')}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.36, duration: 0.5 }}
              className="mt-7 flex flex-wrap gap-3"
            >
              <Link to="/marketplace" className="btn-harvest min-h-[46px] px-6 py-3 text-base transition-transform duration-200 hover:-translate-y-0.5">
                {t('exploreMarketplace')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=FARMER"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20"
              >
                {t('joinAsFarmer')}
              </Link>
              <Link
                to="/register?role=BUYER"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/30 bg-transparent px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10"
              >
                {t('registerAsBuyer')}
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.48, duration: 0.6 }}
              className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs sm:text-sm"
            >
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">0%</p>
                <p className="text-forest-200">{t('statMiddlemen')}</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">100%</p>
                <p className="text-forest-200">{t('statVerified')}</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-harvest-400 sm:text-xl">8-Stage</p>
                <p className="text-forest-200">{t('statTracking')}</p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative grid grid-cols-12 gap-3 sm:gap-4"
          >
            <div className="col-span-8 overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
              <img
                src="/images/hero-farm.jpg"
                alt="Smiling Telangana farmer holding a wooden crate of fresh tomatoes and farm vegetables at sunrise"
                className="hero-parallax-img h-64 w-full scale-105 object-cover transition-transform duration-500 sm:h-96"
              />
            </div>
            <div className="col-span-4 flex flex-col gap-3 sm:gap-4">
              <div className="overflow-hidden rounded-2xl border border-white/15 shadow-xl">
                <img
                  src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80"
                  alt="Green agricultural farmland"
                  className="h-28 w-full object-cover transition-transform duration-500 hover:scale-105 sm:h-44"
                />
              </div>
              <div className="flex flex-1 flex-col justify-center rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur transition hover:bg-white/15">
                <Leaf className="h-5 w-5 text-harvest-300" />
                <p className="mt-2 font-display text-xs font-bold text-white sm:text-sm">{t('dawnHarvest')}</p>
                <p className="mt-0.5 text-[11px] text-forest-100">{t('dawnHarvestSub')}</p>
              </div>
            </div>

            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="col-span-12 -mt-2 rounded-2xl border border-forest-100 bg-white p-4 text-slate-900 shadow-xl sm:absolute sm:-bottom-5 sm:left-6 sm:mt-0 sm:w-80"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                  <Handshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">{t('directF2B')}</p>
                  <p className="font-display text-sm font-bold text-forest-700">
                    {t('liveOfferEngine')}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 2. About AgriConnect Section */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8"
      >
        <div className="card grid items-center gap-8 overflow-hidden p-6 transition-shadow duration-300 hover:shadow-lg sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
              <Sprout className="h-4 w-4" /> {t('aboutSectionBadge')}
            </span>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {t('aboutSectionTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {t('aboutSectionDesc')}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-cream-50 p-4 transition-colors duration-200 hover:bg-forest-50/70">
                <h3 className="font-display text-sm font-bold text-forest-800">{t('aboutCard1Title')}</h3>
                <p className="mt-1 text-xs text-slate-600">{t('aboutCard1Desc')}</p>
              </div>
              <div className="rounded-2xl bg-cream-50 p-4 transition-colors duration-200 hover:bg-forest-50/70">
                <h3 className="font-display text-sm font-bold text-forest-800">{t('aboutCard2Title')}</h3>
                <p className="mt-1 text-xs text-slate-600">{t('aboutCard2Desc')}</p>
              </div>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl lg:col-span-5">
            <img
              src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1000&q=80"
              alt="Fresh vegetables harvested for business procurement"
              className="h-64 w-full rounded-2xl object-cover shadow-md transition-transform duration-500 hover:scale-105 sm:h-72"
            />
          </div>
        </div>
      </motion.section>

      {/* 3. How AgriConnect Works (GSAP ScrollTrigger staggered pipeline) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">{t('howWorksTitle')}</h2>
          <p className="mt-2 text-slate-600">{t('howWorksSub')}</p>
        </div>
        <div className="how-steps-grid mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '01', title: t('step01Title'), desc: t('step01Desc') },
            { step: '02', title: t('step02Title'), desc: t('step02Desc') },
            { step: '03', title: t('step03Title'), desc: t('step03Desc') },
            { step: '04', title: t('step04Title'), desc: t('step04Desc') },
          ].map((item) => (
            <div key={item.step} className="how-step-card card p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-forest-300 hover:shadow-lg">
              <span className="inline-block rounded-lg bg-forest-50 px-3 py-1 font-display text-sm font-extrabold text-forest-700">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Interactive Bulk Price & Savings Calculator */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="overflow-hidden rounded-3xl border border-forest-200 bg-gradient-to-br from-forest-50 via-white to-harvest-50 p-6 shadow-sm sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-600 px-3 py-1 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" /> {t('calcBadge')}
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {t('calcTitle')}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{t('calcSub')}</p>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    {t('calcSelectProduce')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CALCULATOR_CROPS.map((crop, idx) => (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        key={crop.name}
                        type="button"
                        onClick={() => setCalcCropIdx(idx)}
                        className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
                          calcCropIdx === idx
                            ? 'bg-forest-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-forest-400'
                        }`}
                      >
                        {crop.name}
                      </motion.button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600">
                    <span>{t('calcBulkQty')}</span>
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

            <div className="card border-forest-100 bg-white p-6 transition-shadow duration-300 hover:shadow-md sm:p-8">
              <div className="flex items-center gap-2 text-forest-700">
                <Calculator className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold">{t('calcBreakdown')}</h3>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-forest-50 p-4">
                  <p className="text-xs font-medium text-forest-700">{t('calcDirectTotal')}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-forest-800">
                    ₹{directTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-xs text-forest-600">₹{activeCrop.directPrice}/kg</p>
                </div>
                <div className="rounded-2xl bg-slate-100 p-4">
                  <p className="text-xs font-medium text-slate-500">{t('calcMandiTotal')}</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-slate-500 line-through">
                    ₹{mandiTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">₹{activeCrop.mandiPrice}/kg</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 rounded-2xl bg-harvest-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-harvest-700">{t('calcBusinessSaves')}</p>
                  <p className="font-display text-xl font-extrabold text-harvest-700">
                    ₹{buyerSavings.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-forest-700">{t('calcFarmerEarns')}</p>
                  <p className="font-display text-xl font-extrabold text-forest-700">
                    +₹{farmerExtra.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <Link to={`/marketplace?category=${activeCrop.slug}`} className="btn-primary mt-5 w-full transition-transform duration-200 hover:-translate-y-0.5">
                {t('calcBrowsePrefix')} {activeCrop.name} {t('calcBrowseSuffix')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 5. Explore Product Categories */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-slate-900">{t('exploreCatTitle')}</h2>
              <p className="mt-1 text-slate-600">{t('exploreCatSub')}</p>
            </div>
            <Link to="/marketplace" className="text-sm font-semibold text-forest-600 hover:underline">
              {t('viewAll')}
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                whileHover={{ y: -4 }}
              >
                <Link
                  to={`/marketplace?category=${cat.slug}`}
                  className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-cream-50 p-4 transition-all duration-300 hover:border-forest-400 hover:bg-white hover:shadow-md"
                >
                  <img
                    src={cat.imageUrl || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&q=80'}
                    alt={cat.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-forest-700">
                      {tCategory(cat.name)}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
                    <span className="mt-2 inline-block text-xs font-semibold text-forest-600">
                      {cat._count?.products || 0} {t('listingsCount')}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Featured Agricultural Products */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">{t('featuredTitle')}</h2>
            <p className="mt-1 text-slate-600">{t('featuredSub')}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'Rangareddy', 'Sangareddy', 'Nalgonda'].map((d) => (
              <motion.button
                whileTap={{ scale: 0.95 }}
                key={d}
                onClick={() => setSelectedDistrict(d)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${
                  selectedDistrict === d
                    ? 'bg-forest-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
                }`}
              >
                {d === 'ALL' ? t('allDistricts') : d}
              </motion.button>
            ))}
          </div>
        </div>
        <motion.div
          layout
          className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {filteredProducts.map((p, idx) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
            >
              <ProductCard product={p} />
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* 7. Meet Verified Farmers */}
      <section className="bg-forest-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-3xl font-extrabold text-slate-900">{t('meetFarmersTitle')}</h2>
              <p className="mt-1 text-slate-600">{t('meetFarmersSub')}</p>
            </div>
            <Link to="/farmers" className="text-sm font-semibold text-forest-700 hover:underline">
              {t('farmerDirectoryLink')}
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {farmers.map((f, idx) => (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
              >
                <Link to={`/farmers/${f.id}`} className="card block p-6 transition-shadow duration-300 hover:shadow-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">{f.farmName}</h3>
                      <p className="text-sm text-slate-600">{f.user?.fullName}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-2.5 py-1 text-xs font-semibold text-forest-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> {t('verifiedBadge')}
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
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Why Choose AgriConnect + Benefits (GSAP ScrollTrigger cards) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold text-slate-900">{t('whyTitle')}</h2>
          <p className="mt-2 text-slate-600">{t('whySub')}</p>
        </div>

        <div className="why-features-grid mt-10 grid gap-6 md:grid-cols-3">
          {[
            { icon: Handshake, title: t('why1Title'), desc: t('why1Desc') },
            { icon: ShieldCheck, title: t('why2Title'), desc: t('why2Desc') },
            { icon: Truck, title: t('why3Title'), desc: t('why3Desc') },
          ].map((feat) => (
            <div key={feat.title} className="why-feature-card card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-100 text-forest-700">
                <feat.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{feat.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{feat.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="card border-forest-200 bg-forest-50/40 p-8"
          >
            <div className="flex items-center gap-3">
              <Sprout className="h-7 w-7 text-forest-600" />
              <h3 className="font-display text-2xl font-bold text-forest-800">{t('farmerBenefitsTitle')}</h3>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[t('fb1'), t('fb2'), t('fb3'), t('fb4')].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="card border-harvest-200 bg-harvest-50/40 p-8"
          >
            <div className="flex items-center gap-3">
              <Building2 className="h-7 w-7 text-harvest-600" />
              <h3 className="font-display text-2xl font-bold text-slate-900">{t('buyerBenefitsTitle')}</h3>
            </div>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              {[t('bb1'), t('bb2'), t('bb3'), t('bb4')].map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-harvest-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* 9. Platform Statistics (Intersection Observer count-up) */}
      <section ref={statsRef} className="bg-forest-700 py-14 text-white">
        {isSampleData && (
          <p className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-harvest-300">
            Sample data shown (demo mode)
          </p>
        )}
        <div className="mx-auto grid max-w-7xl gap-8 px-4 text-center sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
          {[
            { label: t('statFarmers'), value: stats.farmers },
            { label: t('statBuyers'), value: stats.buyers },
            { label: t('statProducts'), value: stats.products },
            { label: t('statOrders'), value: stats.orders },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-display text-4xl font-extrabold text-harvest-400">
                <AnimatedCounter target={s.value} active={statsVisible} />
              </p>
              <p className="mt-1 text-sm text-forest-100">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-3xl font-extrabold text-slate-900">{t('trustedTitle')}</h2>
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
          ].map((item, idx) => (
            <motion.div
              key={item.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              whileHover={{ y: -4 }}
              className="card p-6 transition-shadow duration-300 hover:shadow-md"
            >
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
            </motion.div>
          ))}
        </div>
      </section>

      {/* 11. Frequently Asked Questions (Framer Motion AnimatePresence) */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-3xl font-extrabold text-slate-900">
            {t('faqTitle')}
          </h2>
          <div className="mt-8 space-y-3">
            {faqs.map((faq, idx) => (
              <div key={faq.q} className="overflow-hidden rounded-2xl border border-slate-200 bg-cream-50 transition-colors duration-200 hover:border-forest-300">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left font-display text-sm font-bold text-slate-900"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-500 transition-transform duration-300 ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {openFaq === idx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-slate-200/70 px-5 py-4 text-sm text-slate-600">{faq.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
