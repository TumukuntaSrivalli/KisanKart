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
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { BuyerRequirement, Offer, Order, TELANGANA_DISTRICTS } from '../../types';
import { useAuth } from '../../context/AuthContext';

const sidebarItems: SidebarItem[] = [
  { label: 'Overview', to: '/buyer', icon: LayoutDashboard },
  { label: 'Shopping Cart', to: '/buyer/cart', icon: ShoppingCart },
  { label: 'Wishlist', to: '/buyer/wishlist', icon: Heart },
  { label: 'Purchase Requirements', to: '/buyer/requirements', icon: ClipboardList },
  { label: 'My Offers', to: '/buyer/offers', icon: Handshake },
  { label: 'My Orders & Tracking', to: '/buyer/orders', icon: PackageCheck },
  { label: 'Payments & Invoices', to: '/buyer/invoices', icon: FileText },
];

export const BuyerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({});
  const [spendingChart, setSpendingChart] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [toast, setToast] = useState('');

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
    const [dash, cartRes, wishRes, offRes, ordRes, reqRes, invRes] = await Promise.all([
      api.get('/orders/buyer/stats'),
      api.get('/marketplace/cart'),
      api.get('/marketplace/wishlist'),
      api.get('/offers'),
      api.get('/orders'),
      api.get('/requirements'),
      api.get('/payments/invoices'),
    ]);
    setStats(dash.data.stats || {});
    setSpendingChart(dash.data.spendingChart || []);
    setCart(cartRes.data.items || []);
    setWishlist(wishRes.data.items || []);
    setOffers(offRes.data.offers || []);
    setOrders(ordRes.data.orders || []);
    setRequirements(reqRes.data.requirements || []);
    setInvoices(invRes.data.invoices || []);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const notifyToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleCheckout = async () => {
    await api.post('/orders/checkout', { paymentMethod });
    notifyToast('Multi-farmer order placed successfully!');
    loadAll();
  };

  const handleConvertOffer = async (offerId: string) => {
    await api.post(`/offers/${offerId}/convert-to-order`, { paymentMethod });
    notifyToast('Negotiated offer converted to order!');
    loadAll();
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/requirements', newReq);
    notifyToast('Bulk purchase requirement published!');
    setNewReq({ ...newReq, title: '', productName: '', quantityNeeded: '', preferredMaxPrice: '', notes: '' });
    loadAll();
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.product.pricePerUnit * item.quantity, 0);

  return (
    <DashboardLayout
      title="Buyer Dashboard"
      subtitle={user?.buyerProfile?.businessName || user?.fullName}
      items={sidebarItems}
    >
      {toast && (
        <div className="mb-4 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-semibold text-forest-800">
          {toast}
        </div>
      )}

      <Routes basePath="/buyer">
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Spend', value: `₹${(stats.totalSpent || 0).toLocaleString('en-IN')}` },
                  { label: 'Total Orders', value: stats.totalOrders || 0 },
                  { label: 'Active Negotiations', value: stats.activeOffers || 0 },
                  { label: 'Saved Wishlist', value: stats.wishlistCount || 0 },
                ].map((k) => (
                  <div key={k.label} className="card p-5">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="card p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">Procurement Spending Summary</h2>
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
              <h2 className="font-display text-xl font-bold text-slate-900">Bulk Shopping Cart</h2>
              {cart.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Your cart is empty. <Link to="/marketplace" className="font-semibold text-forest-600 underline">Explore products</Link>
                </div>
              ) : (
                <>
                  <div className="mt-4 divide-y divide-slate-100">
                    {cart.map((item) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                        <div>
                          <p className="font-display font-bold text-slate-900">{item.product.name}</p>
                          <p className="text-xs text-slate-500">
                            Farm: {item.product.farmer?.farmName} • ₹{item.product.pricePerUnit}/{item.product.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-semibold">
                            {item.quantity} {item.product.unit} = ₹{(item.quantity * item.product.pricePerUnit).toLocaleString('en-IN')}
                          </span>
                          <button
                            onClick={async () => {
                              await api.delete(`/marketplace/cart/${item.productId}`);
                              loadAll();
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4">
                    <div>
                      <p className="text-xs text-slate-500">Estimated Subtotal (Multi-farmer split applied automatically)</p>
                      <p className="font-display text-2xl font-extrabold text-forest-700">₹{cartTotal.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="input w-44 py-2">
                        <option value="UPI">UPI Instant</option>
                        <option value="BANK_TRANSFER">NEFT / RTGS</option>
                        <option value="CREDIT_CARD">Corporate Card</option>
                        <option value="CASH_ON_DELIVERY">Pay on Delivery</option>
                      </select>
                      <button onClick={handleCheckout} className="btn-primary">Confirm Bulk Order</button>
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
              <h2 className="font-display text-xl font-bold text-slate-900">Saved Wishlist</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {wishlist.map((w) => (
                  <Link key={w.id} to={`/products/${w.productId}`} className="rounded-xl border border-slate-200 p-4 hover:border-forest-400">
                    <p className="font-display font-bold text-slate-900">{w.product.name}</p>
                    <p className="text-xs text-slate-500">{w.product.farmer?.farmName} • ₹{w.product.pricePerUnit}/{w.product.unit}</p>
                  </Link>
                ))}
              </div>
            </div>
          }
        />

        <Route
          path="requirements"
          element={
            <div className="space-y-6">
              <div className="card p-6">
                <h2 className="font-display text-xl font-bold text-slate-900">Post Bulk Purchase Requirement</h2>
                <form onSubmit={handleCreateRequirement} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <input required placeholder="Requirement Title (e.g. 500 kg Tomatoes)" value={newReq.title} onChange={(e) => setNewReq({ ...newReq, title: e.target.value })} className="input" />
                  <input required placeholder="Product Name" value={newReq.productName} onChange={(e) => setNewReq({ ...newReq, productName: e.target.value })} className="input" />
                  <input required type="number" placeholder="Quantity Needed" value={newReq.quantityNeeded} onChange={(e) => setNewReq({ ...newReq, quantityNeeded: e.target.value })} className="input" />
                  <input type="number" placeholder="Preferred Max Price (₹/unit)" value={newReq.preferredMaxPrice} onChange={(e) => setNewReq({ ...newReq, preferredMaxPrice: e.target.value })} className="input" />
                  <select value={newReq.deliveryDistrict} onChange={(e) => setNewReq({ ...newReq, deliveryDistrict: e.target.value })} className="input">
                    {TELANGANA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="date" value={newReq.requiredByDate} onChange={(e) => setNewReq({ ...newReq, requiredByDate: e.target.value })} className="input" />
                  <textarea rows={2} placeholder="Packaging / quality notes..." value={newReq.notes} onChange={(e) => setNewReq({ ...newReq, notes: e.target.value })} className="input sm:col-span-2" />
                  <button type="submit" className="btn-primary sm:col-span-2">Publish Requirement Board Post</button>
                </form>
              </div>

              <div className="space-y-3">
                {requirements.map((r) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex justify-between">
                      <h3 className="font-display font-bold text-slate-900">{r.title}</h3>
                      <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-xs font-bold text-forest-700">{r.status}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {r.quantityNeeded} {r.unit} • {r.deliveryDistrict} • {r.offers?.length || 0} Farmer Quotes
                    </p>
                  </div>
                ))}
              </div>
            </div>
          }
        />

        <Route
          path="offers"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">My Price Negotiations</h2>
              {offers.map((offer) => (
                <div key={offer.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-slate-900">{offer.product?.name || offer.requirement?.title}</p>
                      <p className="text-xs text-slate-500">
                        Farmer: {offer.farmer?.farmName} • Current Price: <strong className="text-forest-700">₹{offer.currentPrice}/{offer.unit}</strong> ({offer.quantity} {offer.unit})
                      </p>
                    </div>
                    <span className="rounded-full bg-harvest-100 px-3 py-1 text-xs font-bold text-harvest-800">{offer.status}</span>
                  </div>

                  <div className="mt-3 space-y-1 rounded-xl bg-cream-50 p-3 text-xs">
                    {offer.history.map((h) => (
                      <div key={h.id} className="flex justify-between">
                        <span><strong>{h.actorRole}:</strong> {h.action} at ₹{h.price}/{offer.unit}</span>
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
                        Accept ₹{offer.currentPrice}
                      </button>
                      <button
                        onClick={async () => {
                          await api.post(`/offers/${offer.id}/respond`, { action: 'REJECT' });
                          loadAll();
                        }}
                        className="btn-secondary py-1.5 text-xs text-red-600"
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {offer.status === 'ACCEPTED' && (
                    <button onClick={() => handleConvertOffer(offer.id)} className="btn-harvest mt-3 py-1.5 text-xs">
                      Convert Accepted Offer to Order
                    </button>
                  )}
                </div>
              ))}
            </div>
          }
        />

        <Route
          path="orders"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">My Orders & Delivery Tracking</h2>
              {orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        Farm: {o.farmer?.farmName} • Total: <strong>₹{o.totalAmount.toLocaleString('en-IN')}</strong> • Payment: {o.payment?.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-700">
                        {o.status.replace(/_/g, ' ')}
                      </span>
                      <button
                        onClick={async () => {
                          await api.post(`/orders/${o.id}/reorder`);
                          notifyToast('Items added to cart for reorder!');
                        }}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reorder
                      </button>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {o.statusTimeline?.map((step, i) => (
                      <span key={i} className="rounded-lg bg-cream-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                        ✓ {step.status.replace(/_/g, ' ')}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {o.payment?.status === 'PENDING' && (
                      <button
                        onClick={async () => {
                          await api.post(`/payments/${o.id}/pay`, { method: 'UPI' });
                          notifyToast('Payment completed!');
                          loadAll();
                        }}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Pay Now (UPI)
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        await api.post('/engagement/complaints', {
                          orderId: o.id,
                          type: 'QUALITY_MISMATCH',
                          subject: `Issue with ${o.orderNumber}`,
                          description: 'Reported via buyer order history for admin review.',
                        });
                        notifyToast('Dispute/complaint submitted to Admin!');
                      }}
                      className="btn-secondary py-1.5 text-xs text-amber-700"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" /> Report Issue
                    </button>
                  </div>
                </div>
              ))}
            </div>
          }
        />

        <Route
          path="invoices"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Payment History & Digital Invoices</h2>
              {invoices.map((inv) => (
                <div key={inv.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-display text-base font-bold text-slate-900">{inv.invoiceNumber}</p>
                    <p className="text-xs text-slate-500">
                      Order: {inv.order?.orderNumber} • Farm: {inv.farmerName} • Total: <strong>₹{inv.totalAmount.toLocaleString('en-IN')}</strong>
                    </p>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <Printer className="h-4 w-4" /> Print / Save PDF
                  </button>
                </div>
              ))}
            </div>
          }
        />
      </Routes>
    </DashboardLayout>
  );
};
