import React, { useEffect, useState } from 'react';
import { Routes, Route, Link } from '../../router/Router';
import {
  LayoutDashboard,
  ShoppingCart,
  Heart,
  ClipboardList,
  Handshake,
  PackageCheck,
  CreditCard,
  FileText,
  RefreshCw,
  Trash2,
  Printer,
  AlertTriangle,
  Star,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Navigation,
  Truck,
  Minus,
  Plus,
  Store,
  User,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { BuyerRequirement, Offer, Order, TELANGANA_DISTRICTS } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const BuyerDashboard: React.FC = () => {
  const { user, toggleWishlist, refreshCartCount } = useAuth();
  const { t, tStatus } = useLanguage();
  const [stats, setStats] = useState<any>({});
  const [spendingChart, setSpendingChart] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' | 'loading' } | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ orderId: string; productId: string; name: string } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [issueTarget, setIssueTarget] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [issueType, setIssueType] = useState('QUALITY_MISMATCH');
  const [issueSubject, setIssueSubject] = useState('');
  const [issueDesc, setIssueDesc] = useState('');
  const [reorderSuccess, setReorderSuccess] = useState<{ orderNumber: string; itemCount: number } | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<{ orderId: string; orderNumber: string; farmerName: string } | null>(null);
  const [receiveLocation, setReceiveLocation] = useState('');
  const [receiveNote, setReceiveNote] = useState('');

  const sidebarItems: SidebarItem[] = [
    { label: 'Browse', to: '/marketplace', icon: Store },
    { label: 'Cart', to: '/buyer/cart', icon: ShoppingCart },
    { label: 'My Orders', to: '/buyer/orders', icon: PackageCheck },
  ];

  const moreSidebarItems: SidebarItem[] = [
    { label: 'Overview', to: '/buyer', icon: LayoutDashboard },
    { label: 'Offers', to: '/buyer/offers', icon: Handshake },
    { label: 'Requirements', to: '/buyer/requirements', icon: ClipboardList },
    { label: 'Wishlist', to: '/buyer/wishlist', icon: Heart },
    { label: 'Invoices', to: '/buyer/invoices', icon: FileText },
    { label: 'Complaints', to: '/buyer/complaints', icon: AlertTriangle },
    { label: 'Edit Profile', to: '/profile', icon: User },
  ];

  const [newReq, setNewReq] = useState({
    title: '',
    productName: '',
    quantityNeeded: '',
    unit: 'KG',
    preferredMaxPrice: '',
    requiredByDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    deliveryDistrict: user?.buyerProfile?.district || 'Hyderabad',
    deliveryAddress: user?.buyerProfile?.address || 'Hyderabad, Telangana',
    notes: '',
  });

  const loadAll = async () => {
    const [dash, cartRes, wishRes, offRes, ordRes, reqRes, invRes, compRes] = await Promise.all([
      api.get('/orders/buyer/stats'),
      api.get('/marketplace/cart'),
      api.get('/marketplace/wishlist'),
      api.get('/offers'),
      api.get('/orders'),
      api.get('/requirements'),
      api.get('/payments/invoices'),
      api.get('/engagement/complaints'),
    ]);
    setStats(dash.data.stats || {});
    setSpendingChart(dash.data.spendingChart || []);
    setCart(cartRes.data.items || []);
    setWishlist(wishRes.data.items || []);
    setOffers(offRes.data.offers || []);
    setOrders(ordRes.data.orders || []);
    setRequirements(reqRes.data.requirements || []);
    setInvoices(invRes.data.invoices || []);
    setComplaints(compRes.data.complaints || []);
    await refreshCartCount('BUYER');
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const notifyToast = (msg: string, type: 'ok' | 'err' | 'loading' = 'ok') => {
    setToast({ msg, type });
    if (type !== 'loading') setTimeout(() => setToast(null), 4000);
  };

  const handleCheckout = async () => {
    notifyToast('Placing demo order...', 'loading');
    try {
      await api.post('/orders/checkout', { paymentMethod });
      await refreshCartCount('BUYER');
      notifyToast('Saved! Demo order placed successfully.');
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to place order.', 'err');
    }
  };

  const handleUpdateCartQty = async (productId: string, nextQty: number, minQty = 1) => {
    if (nextQty < minQty) {
      notifyToast(`Minimum order quantity is ${minQty}. Use the trash icon to remove.`);
      return;
    }
    try {
      await api.post('/marketplace/cart', { productId, quantity: nextQty });
      await loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not update quantity.');
    }
  };

  const handleConvertOffer = async (offerId: string) => {
    try {
      await api.post(`/offers/${offerId}/convert-to-order`, { paymentMethod });
      notifyToast('Negotiated offer converted to order!');
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not convert offer.');
    }
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/requirements', newReq);
      notifyToast('Bulk purchase requirement published!');
      setNewReq({ ...newReq, title: '', productName: '', quantityNeeded: '', preferredMaxPrice: '', notes: '' });
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to publish requirement.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    try {
      await api.post('/engagement/reviews', {
        orderId: reviewTarget.orderId,
        productId: reviewTarget.productId,
        rating: reviewRating,
        comment: reviewComment,
      });
      notifyToast('Thank you! Your review has been published.');
      setReviewTarget(null);
      setReviewComment('');
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not submit review.');
    }
  };

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTarget) return;
    try {
      await api.post('/engagement/complaints', {
        orderId: issueTarget.orderId,
        type: issueType,
        subject: issueSubject.trim() || `Issue with ${issueTarget.orderNumber}`,
        description: issueDesc.trim(),
      });
      notifyToast('Your issue has been reported to Admin!');
      setIssueTarget(null);
      setIssueType('QUALITY_MISMATCH');
      setIssueSubject('');
      setIssueDesc('');
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not submit complaint.');
    }
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.product.pricePerUnit * item.quantity, 0);

  return (
    <DashboardLayout
      title={t('buyerDashTitle')}
      subtitle={user?.buyerProfile?.businessName || user?.fullName}
      items={sidebarItems}
      moreItems={moreSidebarItems}
      showBackButton={false}
    >
      {toast && (
        <div
          className={`mb-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
            toast.type === 'err'
              ? 'border-red-200 bg-red-50 text-red-700'
              : toast.type === 'loading'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-forest-200 bg-forest-50 text-forest-800'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <Routes basePath="/buyer">
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: t('totalSpend'), value: `₹${(stats.totalSpent || 0).toLocaleString('en-IN')}` },
                  { label: t('totalOrders'), value: stats.totalOrders || 0 },
                  { label: t('activeNegotiations'), value: stats.activeOffers || 0 },
                  { label: t('savedWishlist'), value: stats.wishlistCount || 0 },
                ].map((k) => (
                  <div key={k.label} className="card p-5">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="card p-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Quick Actions</p>
                <div className="flex flex-wrap gap-2.5">
                  <Link to="/marketplace" className="btn-primary py-2 px-4 text-xs">
                    Browse Fresh Produce
                  </Link>
                  <Link to="/buyer/cart" className="btn-secondary py-2 px-4 text-xs">
                    <ShoppingCart className="h-4 w-4" /> Open Cart
                  </Link>
                  <Link to="/buyer/orders" className="btn-secondary py-2 px-4 text-xs">
                    <PackageCheck className="h-4 w-4" /> Track Orders
                  </Link>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">{t('spendingSummary')}</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={spendingChart.length ? spendingChart : [{ month: 'Current', spent: stats.totalSpent || 0 }]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="spent" fill="#2d6a4f" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          }
        />

        <Route
          path="cart"
          element={
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900">{t('bulkCartTitle')}</h2>
                <Link to="/marketplace" className="btn-secondary py-1.5 px-3 text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" /> Go Back to Products
                </Link>
              </div>
              {cart.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  {t('cartEmpty')} <Link to="/marketplace" className="font-semibold text-forest-600 underline">{t('exploreProducts')}</Link>
                </div>
              ) : (
                <>
                  <div className="mt-4 divide-y divide-slate-100">
                    {cart.map((item) => {
                      const img = item.product?.images?.[0]?.url || '/images/hero-farm.jpg';
                      return (
                        <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                              <img
                                src={img}
                                alt={item.product.name}
                                onError={(e) => {
                                  e.currentTarget.src = '/images/hero-farm.jpg';
                                }}
                                className="h-full w-full object-cover object-center"
                              />
                            </div>
                            <div>
                              <p className="font-display font-bold text-slate-900">{item.product.name}</p>
                              <p className="text-xs text-slate-500">
                                {item.product.farmer?.farmName} • ₹{item.product.pricePerUnit}/{item.product.unit}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.productId, item.quantity - (item.product.minOrderQty || 1), item.product.minOrderQty || 1)}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[64px] px-2 text-center text-xs font-bold text-slate-800">
                                {item.quantity} {item.product.unit}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateCartQty(item.productId, item.quantity + (item.product.minOrderQty || 1), item.product.minOrderQty || 1)}
                                className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <span className="min-w-[84px] text-right text-sm font-bold text-forest-700">
                              ₹{(item.quantity * item.product.pricePerUnit).toLocaleString('en-IN')}
                            </span>
                            <button
                              onClick={async () => {
                                if (!window.confirm(`Remove "${item.product.name}" from your cart?`)) return;
                                notifyToast('Removing...', 'loading');
                                try {
                                  await api.delete(`/marketplace/cart/${item.productId}`);
                                  notifyToast('Saved! Item removed from cart.');
                                  loadAll();
                                } catch (err: any) {
                                  notifyToast(err.response?.data?.error || 'Failed to remove item.', 'err');
                                }
                              }}
                              aria-label="Remove item"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                      Demo Payment: No real money is charged. Orders here are for demonstration and testing.
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500">{t('estimatedSubtotal')}</p>
                        <p className="font-display text-2xl font-extrabold text-forest-700">₹{cartTotal.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input min-h-[44px] w-48 py-2">
                          <option value="UPI">UPI (Demo)</option>
                          <option value="BANK_TRANSFER">NEFT / RTGS (Demo)</option>
                          <option value="CREDIT_CARD">Corporate Card (Demo)</option>
                          <option value="CASH_ON_DELIVERY">Pay on Delivery (Demo)</option>
                        </select>
                        <button onClick={handleCheckout} className="btn-primary min-h-[46px]">
                          Place Order (Demo Pay)
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          }
        />

        <Route
          path="wishlist"
          element={
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-slate-900">{t('savedWishlistTitle')}</h2>
                <Link to="/marketplace" className="btn-secondary py-1.5 px-3 text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" /> Go Back to Products
                </Link>
              </div>
              {wishlist.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No saved items yet. Tap the heart icon on any product to save it here.
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {wishlist.map((w) => {
                    const img = w.product?.images?.[0]?.url || '/images/hero-farm.jpg';
                    return (
                      <div key={w.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-forest-400 hover:shadow-sm">
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                          <Link to={`/products/${w.productId}`}>
                            <img
                              src={img}
                              alt={w.product.name}
                              onError={(e) => {
                                e.currentTarget.src = '/images/hero-farm.jpg';
                              }}
                              className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleWishlist(w.productId);
                              setWishlist((prev) => prev.filter((item) => item.productId !== w.productId));
                            }}
                            aria-label="Remove from wishlist"
                            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-110"
                          >
                            <Heart className="h-4 w-4 fill-red-500 text-red-500" />
                          </button>
                        </div>
                        <Link to={`/products/${w.productId}`} className="block p-4">
                          <p className="line-clamp-1 font-display font-bold text-slate-900">{w.product.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{w.product.farmer?.farmName}</p>
                          <p className="mt-1.5 font-display text-sm font-extrabold text-forest-700">
                            ₹{w.product.pricePerUnit}/{w.product.unit}
                          </p>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          }
        />

        <Route
          path="requirements"
          element={
            <div className="space-y-6">
              <div className="card p-6">
                <h2 className="font-display text-xl font-bold text-slate-900">{t('postRequirementTitle')}</h2>
                <form onSubmit={handleCreateRequirement} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <input required placeholder="Requirement Title (e.g. 500 kg Tomatoes)" value={newReq.title} onChange={(e) => setNewReq({ ...newReq, title: e.target.value })} className="input" />
                  <input required placeholder={t('productLabel')} value={newReq.productName} onChange={(e) => setNewReq({ ...newReq, productName: e.target.value })} className="input" />
                  <input required type="number" placeholder={t('quantityLabel')} value={newReq.quantityNeeded} onChange={(e) => setNewReq({ ...newReq, quantityNeeded: e.target.value })} className="input" />
                  <input type="number" placeholder="Max ₹/unit" value={newReq.preferredMaxPrice} onChange={(e) => setNewReq({ ...newReq, preferredMaxPrice: e.target.value })} className="input" />
                  <select value={newReq.deliveryDistrict} onChange={(e) => setNewReq({ ...newReq, deliveryDistrict: e.target.value })} className="input">
                    {TELANGANA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="date" value={newReq.requiredByDate} onChange={(e) => setNewReq({ ...newReq, requiredByDate: e.target.value })} className="input" />
                  <textarea rows={2} placeholder="Extra details (e.g. packaging, delivery timing, quality preference)" value={newReq.notes} onChange={(e) => setNewReq({ ...newReq, notes: e.target.value })} className="input sm:col-span-2" />
                  <button type="submit" className="btn-primary sm:col-span-2">{t('publishRequirementBtn')}</button>
                </form>
              </div>

              <div className="space-y-3">
                {requirements.length === 0 ? (
                  <div className="card p-8 text-center text-sm text-slate-500">
                    No bulk requirements posted yet. Use the form above to invite quotes from verified farmers.
                  </div>
                ) : (
                requirements.map((r) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex justify-between">
                      <h3 className="font-display font-bold text-slate-900">{r.title}</h3>
                      <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-bold text-forest-700">{tStatus(r.status)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {r.quantityNeeded} {r.unit} • {r.deliveryDistrict} • {r.offers?.length || 0} Quotes
                    </p>
                  </div>
                ))
                )}
              </div>
            </div>
          }
        />

        <Route
          path="offers"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('myNegotiationsTitle')}</h2>
              {offers.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No price offers yet. Open any product in the <Link to="/marketplace" className="font-semibold text-forest-600 underline">Marketplace</Link> to start negotiating directly.
                </div>
              ) : (
              offers.map((offer) => (
                <div key={offer.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-slate-900">{offer.product?.name || offer.requirement?.title}</p>
                      <p className="text-xs text-slate-500">
                        {offer.farmer?.farmName} • <strong className="text-forest-700">₹{offer.currentPrice}/{offer.unit}</strong> ({offer.quantity} {offer.unit})
                      </p>
                    </div>
                    <span className="rounded-full bg-harvest-100 px-3 py-1 text-xs font-bold text-harvest-800">{tStatus(offer.status)}</span>
                  </div>

                  <div className="mt-3 space-y-1 rounded-xl bg-cream-50 p-3 text-xs">
                    {offer.history.map((h) => (
                      <div key={h.id} className="flex justify-between">
                        <span><strong>{h.actorRole}:</strong> {h.action} @ ₹{h.price}/{offer.unit}</span>
                        <span className="text-slate-400">{new Date(h.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>

                  {offer.status === 'COUNTERED' && (
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={async () => {
                          await api.post(`/offers/${offer.id}/respond`, { action: 'ACCEPT' });
                          notifyToast('Counteroffer accepted!');
                          loadAll();
                        }}
                        className="btn-primary py-1.5 text-xs"
                      >
                        {t('acceptPrice')} ₹{offer.currentPrice}
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.confirm('Reject this farmer counteroffer?')) return;
                          notifyToast('Saving...', 'loading');
                          try {
                            await api.post(`/offers/${offer.id}/respond`, { action: 'REJECT' });
                            notifyToast('Saved! Counteroffer rejected.');
                            loadAll();
                          } catch (err: any) {
                            notifyToast(err.response?.data?.error || 'Failed to reject offer.', 'err');
                          }
                        }}
                        className="btn-secondary min-h-[40px] py-1.5 text-xs text-red-600"
                      >
                        {t('reject')}
                      </button>
                    </div>
                  )}

                  {offer.status === 'ACCEPTED' && (
                    <button onClick={() => handleConvertOffer(offer.id)} className="btn-harvest mt-3 py-1.5 text-xs">
                      {t('convertOfferBtn')}
                    </button>
                  )}
                </div>
              ))
              )}
            </div>
          }
        />

        <Route
          path="orders"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('myOrdersTitle')}</h2>
              {orders.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No orders placed yet. Browse the <Link to="/marketplace" className="font-semibold text-forest-600 underline">Marketplace</Link> to place your first bulk order.
                </div>
              ) : (
              orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        {o.farmer?.farmName} • <strong>₹{o.totalAmount.toLocaleString('en-IN')}</strong> • {tStatus(o.payment?.status)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-700">
                        {tStatus(o.status)}
                      </span>
                      <button
                        onClick={async () => {
                          try {
                            await api.post(`/orders/${o.id}/reorder`);
                            await loadAll();
                            setReorderSuccess({
                              orderNumber: o.orderNumber,
                              itemCount: o.items?.length || 1,
                            });
                          } catch (err: any) {
                            notifyToast(err.response?.data?.error || 'Could not reorder.');
                          }
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> {t('reorder')}
                      </button>
                    </div>
                  </div>

                  {o.items && o.items.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.items.map((it) => (
                        <span key={it.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                          {it.productName} × {it.quantity} {it.unit}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.statusTimeline?.map((step, i) => (
                      <span key={i} className="rounded-lg bg-cream-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        ✓ {tStatus(step.status)}
                      </span>
                    ))}
                  </div>

                  {o.delivery && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-forest-50/70 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold text-forest-800">
                        <Truck className="h-3.5 w-3.5" />
                        Partner: {o.delivery.partnerName || 'Assigned'}
                        {o.delivery.partnerPhone ? ` (${o.delivery.partnerPhone})` : ''}
                      </span>
                      {o.delivery.currentLocation && (
                        <span className="inline-flex items-center gap-1 font-semibold text-harvest-800">
                          <Navigation className="h-3.5 w-3.5" />
                          Location: {o.delivery.currentLocation}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {!o.receivedConfirmed && ['OUT_FOR_DELIVERY', 'DELIVERED', 'PAYMENT_COMPLETED'].includes(o.status) && (
                      <button
                        onClick={() => {
                          setReceiveTarget({
                            orderId: o.id,
                            orderNumber: o.orderNumber,
                            farmerName: o.farmer?.farmName || 'Farmer',
                          });
                          setReceiveLocation(o.delivery?.currentLocation || o.deliveryAddress || '');
                          setReceiveNote('');
                        }}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Order Received
                      </button>
                    )}
                    {o.receivedConfirmed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-800">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Received • Statement Sent to Farmer
                      </span>
                    )}
                    {o.payment?.status === 'PENDING' && (
                      <button
                        onClick={async () => {
                          notifyToast('Processing demo payment...', 'loading');
                          try {
                            await api.post(`/payments/${o.id}/pay`, { method: 'UPI' });
                            notifyToast('Saved! Demo payment completed.');
                            loadAll();
                          } catch (err: any) {
                            notifyToast(err.response?.data?.error || 'Failed to complete demo payment.', 'err');
                          }
                        }}
                        className="btn-primary min-h-[40px] py-1.5 text-xs"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Pay Now (Demo)
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setIssueTarget({ orderId: o.id, orderNumber: o.orderNumber });
                        setIssueType('QUALITY_MISMATCH');
                        setIssueSubject(`Issue with ${o.orderNumber}`);
                        setIssueDesc('');
                      }}
                      className="btn-secondary py-1.5 text-xs text-amber-700"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> {t('reportIssue')}
                    </button>
                    {o.items?.[0] && (
                      <button
                        onClick={() =>
                          setReviewTarget({
                            orderId: o.id,
                            productId: o.items[0].productId,
                            name: o.items[0].productName,
                          })
                        }
                        className="btn-secondary py-1.5 text-xs text-forest-700"
                      >
                        <Star className="h-3.5 w-3.5" /> {t('rateOrder')}
                      </button>
                    )}
                  </div>
                </div>
              ))
              )}
              {reviewTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                  <div className="card w-full max-w-md p-6">
                    <h3 className="font-display text-lg font-bold text-slate-900">{reviewTarget.name}</h3>
                    <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Your Rating (1 to 5 stars)</label>
                        <select
                          value={reviewRating}
                          onChange={(e) => setReviewRating(Number(e.target.value))}
                          className="input"
                        >
                          <option value={5}>5 ★★★★★</option>
                          <option value={4}>4 ★★★★</option>
                          <option value={3}>3 ★★★</option>
                          <option value={2}>2 ★★</option>
                          <option value={1}>1 ★</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Your Feedback</label>
                        <textarea
                          rows={3}
                          placeholder="Share feedback on freshness, packing, and delivery..."
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          className="input"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setReviewTarget(null)} className="btn-secondary">{t('cancel')}</button>
                        <button type="submit" className="btn-primary">{t('submitReview')}</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
              {issueTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                  <div className="card w-full max-w-md p-6">
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      {t('reportIssue')} — {issueTarget.orderNumber}
                    </h3>
                    <form onSubmit={handleSubmitIssue} className="mt-4 space-y-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Issue Type</label>
                        <select
                          value={issueType}
                          onChange={(e) => setIssueType(e.target.value)}
                          className="input"
                        >
                          <option value="DAMAGED_GOODS">Damaged Goods</option>
                          <option value="INCORRECT_QUANTITY">Incorrect Quantity</option>
                          <option value="LATE_DELIVERY">Late Delivery</option>
                          <option value="QUALITY_MISMATCH">Quality Mismatch</option>
                          <option value="PAYMENT_ISSUE">Payment Issue</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Subject</label>
                        <input
                          required
                          value={issueSubject}
                          onChange={(e) => setIssueSubject(e.target.value)}
                          placeholder="Brief summary of the issue"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Describe what happened</label>
                        <textarea
                          required
                          minLength={5}
                          rows={4}
                          value={issueDesc}
                          onChange={(e) => setIssueDesc(e.target.value)}
                          placeholder="Explain the exact issue you faced with this order..."
                          className="input"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setIssueTarget(null)} className="btn-secondary">
                          {t('cancel')}
                        </button>
                        <button type="submit" className="btn-primary">
                          Submit Issue
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
              {reorderSuccess && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                  <div className="card w-full max-w-sm p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest-100 text-forest-700">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                      Items Added to Cart!
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600">
                      {reorderSuccess.itemCount} item{reorderSuccess.itemCount > 1 ? 's' : ''} from{' '}
                      <strong>{reorderSuccess.orderNumber}</strong> added to your Shopping Cart for reorder.
                    </p>
                    <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => setReorderSuccess(null)}
                        className="btn-secondary flex-1 py-2 text-xs"
                      >
                        Stay on Orders
                      </button>
                      <Link
                        to="/buyer/cart"
                        onClick={() => setReorderSuccess(null)}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        <ShoppingCart className="h-4 w-4" /> Go to Cart
                      </Link>
                    </div>
                  </div>
                </div>
              )}
              {receiveTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
                  <div className="card w-full max-w-md p-6">
                    <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                      <CheckCircle2 className="h-5 w-5 text-forest-600" />
                      Confirm Parcel Received
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      This sends an official <strong>Order Received statement</strong> for{' '}
                      <strong>{receiveTarget.orderNumber}</strong> directly to{' '}
                      <strong>{receiveTarget.farmerName}</strong>.
                    </p>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await api.post(`/orders/${receiveTarget.orderId}/confirm-received`, {
                            receivedLocation: receiveLocation,
                            note: receiveNote,
                          });
                          notifyToast(`Order received statement sent to ${receiveTarget.farmerName}!`);
                          setReceiveTarget(null);
                          loadAll();
                        } catch (err: any) {
                          notifyToast(err.response?.data?.error || 'Could not confirm receipt.');
                        }
                      }}
                      className="mt-4 space-y-4"
                    >
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          <MapPin className="mr-1 inline h-3.5 w-3.5 text-forest-600" /> Delivery / Received Location
                        </label>
                        <input
                          required
                          value={receiveLocation}
                          onChange={(e) => setReceiveLocation(e.target.value)}
                          placeholder="e.g. Jubilee Hills Store, Hyderabad"
                          className="input"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">Note for Farmer (Optional)</label>
                        <textarea
                          rows={3}
                          value={receiveNote}
                          onChange={(e) => setReceiveNote(e.target.value)}
                          placeholder="E.g., All crates received in fresh condition."
                          className="input"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setReceiveTarget(null)} className="btn-secondary">
                          {t('cancel')}
                        </button>
                        <button type="submit" className="btn-primary">
                          Send Statement to Farmer
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          }
        />

        <Route
          path="invoices"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('invoicesTitle')}</h2>
              {invoices.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No invoices generated yet. Invoices appear here automatically once you place an order.
                </div>
              ) : (
              invoices.map((inv) => (
                <div key={inv.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">{inv.invoiceNumber}</p>
                    <p className="text-xs text-slate-500">
                      {inv.order?.orderNumber} • {inv.farmerName} • <strong>₹{inv.totalAmount.toLocaleString('en-IN')}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Printer className="h-4 w-4" /> {t('printInvoice')}
                  </button>
                </div>
              ))
              )}
            </div>
          }
        />
        <Route
          path="complaints"
          element={
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">My Complaints</h2>
                <Link to="/buyer/orders" className="btn-secondary py-2 px-3 text-xs">
                  Report issue from My Orders
                </Link>
              </div>
              {complaints.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No complaints reported yet. If you face an issue with any order, open <strong>My Orders</strong> and tap <strong>Report Issue</strong>.
                </div>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-slate-900">{c.subject}</p>
                        <p className="text-xs text-slate-500">{c.order?.orderNumber} • {c.type?.replace(/_/g, ' ')}</p>
                        <p className="mt-2 text-sm text-slate-700">{c.description}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${c.status === 'RESOLVED' ? 'bg-forest-100 text-forest-700' : 'bg-amber-100 text-amber-800'}`}>
                        {tStatus(c.status)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          }
        />
      </Routes>
    </DashboardLayout>
  );
};
