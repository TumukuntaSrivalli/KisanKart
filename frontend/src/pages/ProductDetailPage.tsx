import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from '../router/Router';
import {
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Handshake,
  Heart,
  Package,
  Calendar,
  Star,
  Users,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { api } from '../api/client';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, tCategory } = useLanguage();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [comparisons, setComparisons] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(50);
  const [feedback, setFeedback] = useState('');

  const [offerOpen, setOfferOpen] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerMsg, setOfferMsg] = useState('');
  const [groupQty, setGroupQty] = useState(100);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
      setComparisons(data.comparisons || []);
      setQty(data.product.minOrderQty || 25);
      setOfferPrice(String(Math.max(1, Math.round(data.product.pricePerUnit * 0.9))));
      setOfferQty(String(data.product.minOrderQty * 2));
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) return navigate('/login');
    if (user.role !== 'BUYER') return setFeedback('Please log in as a Buyer to add items to cart.');
    try {
      await api.post('/marketplace/cart', { productId: product!.id, quantity: qty });
      setFeedback('Added to your shopping cart!');
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Could not add item to cart.');
    }
  };

  const handleWishlist = async () => {
    if (!user) return navigate('/login');
    if (user.role !== 'BUYER') return setFeedback('Please log in as a Buyer to save items to wishlist.');
    try {
      const { data } = await api.post('/marketplace/wishlist', { productId: product!.id });
      setFeedback(data.wished ? 'Saved to wishlist!' : 'Removed from wishlist.');
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Could not update wishlist.');
    }
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    if (user.role !== 'BUYER') {
      setOfferOpen(false);
      return setFeedback('Please log in as a Buyer to submit a price offer.');
    }
    try {
      await api.post('/offers', {
        productId: product!.id,
        proposedPrice: Number(offerPrice),
        quantity: Number(offerQty),
        unit: product!.unit,
        message: offerMsg,
      });
      setOfferOpen(false);
      setFeedback('Price offer sent to farmer! Track it in My Offers.');
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Failed to send offer.');
    }
  };

  const handleJoinGroupBuy = async (poolId: string) => {
    if (!user) return navigate('/login');
    if (user.role !== 'BUYER') return setFeedback('Please log in as a Buyer to join a group buying pool.');
    try {
      await api.post(`/marketplace/group-buys/${poolId}/join`, { quantity: groupQty });
      setFeedback('Joined group buying pool!');
      loadProduct();
    } catch (err: any) {
      setFeedback(err.response?.data?.error || 'Failed to join group buying pool.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100">
        <Navbar />
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="card h-96 animate-pulse bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-cream-100">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-bold">{t('productNotFound')}</h1>
          <Link to="/marketplace" className="btn-primary mt-4">{t('backToMarketplace')}</Link>
        </div>
      </div>
    );
  }

  const primaryImg = product.images?.[0]?.url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80';

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back / Forward Navigation Bar */}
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
          <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> {t('backToMarketplace')}
          </Link>
        </div>

        {feedback && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-medium text-forest-800">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
            <div className="flex flex-wrap items-center gap-2">
              {feedback.toLowerCase().includes('cart') && (
                <>
                  <Link to="/marketplace" className="btn-secondary py-1.5 px-3 text-xs">
                    <ArrowLeft className="h-3.5 w-3.5" /> Go Back to Products
                  </Link>
                  <Link to="/buyer/cart" className="btn-primary py-1.5 px-3 text-xs">
                    <ShoppingCart className="h-3.5 w-3.5" /> View Cart
                  </Link>
                </>
              )}
              <button onClick={() => setFeedback('')} className="text-xs underline">OK</button>
            </div>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <img
              src={primaryImg}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = '/images/hero-farm.jpg';
              }}
              className="h-96 w-full object-cover"
            />
          </div>

          <div className="card flex flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-700">
                  {tCategory(product.category?.name)}
                </span>
                <span className="rounded-full bg-harvest-100 px-3 py-1 text-xs font-bold text-harvest-700">
                  {t('grade')} {product.qualityGrade.replace('_PLUS', '+')}
                </span>
                {product.isOrganic && (
                  <span className="rounded-full bg-forest-600 px-3 py-1 text-xs font-semibold text-white">
                    {t('organic')}
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900">{product.name}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.description}</p>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-display text-3xl font-extrabold text-forest-700">
                  ₹{product.pricePerUnit}
                </span>
                <span className="text-sm text-slate-500">/ {product.unit.toLowerCase()}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-cream-50 p-4 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <Package className="h-4 w-4 text-forest-600" />
                  <span>{t('availableLabel')}: <strong>{product.availableQty} {product.unit}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Handshake className="h-4 w-4 text-forest-600" />
                  <span>{t('minOrderLabel')}: <strong>{product.minOrderQty} {product.unit}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="h-4 w-4 text-forest-600" />
                  <span>{t('originLabel')}: <strong>{product.location}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Calendar className="h-4 w-4 text-forest-600" />
                  <span>{t('harvestedLabel')}: <strong>{new Date(product.harvestDate).toLocaleDateString('en-IN')}</strong></span>
                </div>
              </div>

              {product.farmer && (
                <Link
                  to={`/farmers/${product.farmer.id}`}
                  className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 p-3.5 transition hover:border-forest-400"
                >
                  <div>
                    <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                      {product.farmer.farmName}
                      {product.farmer.verificationStatus === 'VERIFIED' && (
                        <ShieldCheck className="h-4 w-4 text-forest-600" />
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{product.farmer.user?.fullName} • {product.farmer.district}</p>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-bold text-harvest-600">
                    <Star className="h-4 w-4 fill-harvest-400" />
                    {product.farmer.ratingAvg.toFixed(1)}
                  </div>
                </Link>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="w-full sm:w-28">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">{t('qtyLabel')} ({product.unit})</label>
                  <input
                    type="number"
                    min={product.minOrderQty}
                    max={product.availableQty}
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="input min-h-[44px] py-2"
                  />
                </div>
                <button onClick={handleAddToCart} className="btn-primary min-h-[44px] flex-1">
                  <ShoppingCart className="h-4 w-4" />
                  {t('addToCart')} (₹{(qty * product.pricePerUnit).toLocaleString('en-IN')})
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => (user ? setOfferOpen(true) : navigate('/login'))}
                    className="btn-harvest min-h-[44px] flex-1 sm:flex-none"
                  >
                    <Handshake className="h-4 w-4" />
                    {t('negotiatePrice')}
                  </button>
                  <button
                    onClick={handleWishlist}
                    className="btn-secondary min-h-[44px] px-3.5"
                    title={t('wishlist')}
                  >
                    <Heart className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {product.batches && product.batches.length > 0 && (
          <div className="card mt-8 p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('batchTitle')}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">{t('batchCode')}</th>
                    <th className="py-2 pr-4">{t('harvestDate')}</th>
                    <th className="py-2 pr-4">{t('batchQty')}</th>
                    <th className="py-2 pr-4">{t('grade')}</th>
                    <th className="py-2">{t('storageNotes')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {product.batches.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-forest-700">{b.batchCode}</td>
                      <td className="py-2.5 pr-4">{new Date(b.harvestDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-2.5 pr-4">{b.quantity} {b.unit}</td>
                      <td className="py-2.5 pr-4">{b.qualityGrade}</td>
                      <td className="py-2.5 text-slate-600">{b.storageNotes || 'Standard farm storage'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {product.groupBuys && product.groupBuys.length > 0 && (
          <div className="card mt-8 border-harvest-200 bg-harvest-50/40 p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-harvest-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">{t('groupBuyTitle')}</h2>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {product.groupBuys.map((pool) => (
                <div key={pool.id} className="rounded-xl border border-harvest-200 bg-white p-4">
                  <p className="font-display text-sm font-bold text-slate-900">{pool.title}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {t('poolPrice')}: <strong className="text-forest-700">₹{pool.unitPrice}/{product.unit}</strong> • {t('progress')}:{' '}
                    <strong>{pool.currentQty} / {pool.targetQty} {product.unit}</strong>
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-forest-600"
                      style={{ width: `${Math.min(100, (pool.currentQty / pool.targetQty) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      value={groupQty}
                      onChange={(e) => setGroupQty(Number(e.target.value))}
                      className="input w-24 py-1.5 text-xs"
                    />
                    <button onClick={() => handleJoinGroupBuy(pool.id)} className="btn-primary py-1.5 text-xs">
                      {t('joinPool')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {comparisons.length > 0 && (
          <div className="card mt-8 p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">{t('compareTitle')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {comparisons.map((c) => (
                <Link
                  key={c.id}
                  to={`/products/${c.id}`}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-forest-400"
                >
                  <p className="line-clamp-1 font-display text-sm font-bold text-slate-900">{c.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{c.farmer?.farmName} • {c.district}</p>
                  <p className="mt-2 font-display text-base font-extrabold text-forest-700">
                    ₹{c.pricePerUnit}/{c.unit.toLowerCase()}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {offerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="card w-full max-w-md p-6">
            <h3 className="font-display text-xl font-bold text-slate-900">{t('makeOfferTitle')}</h3>
            <p className="mt-1 text-xs text-slate-500">
              ₹{product.pricePerUnit}/{product.unit} • {product.farmer?.farmName}
            </p>
            <form onSubmit={handleOfferSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('yourOfferPrice')} (₹/{product.unit})</label>
                <input
                  type="number"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('quantityLabel')} ({product.unit})</label>
                <input
                  type="number"
                  required
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">{t('messageToFarmer')}</label>
                <textarea
                  rows={3}
                  value={offerMsg}
                  onChange={(e) => setOfferMsg(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOfferOpen(false)} className="btn-secondary">{t('cancel')}</button>
                <button type="submit" className="btn-primary">{t('sendOffer')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};
