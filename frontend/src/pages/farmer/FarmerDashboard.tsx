import React, { useEffect, useState } from 'react';
import { Routes, Route } from '../../router/Router';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Handshake,
  ShoppingBag,
  ClipboardList,
  UserCheck,
  TrendingUp,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { BuyerRequirement, Category, Offer, Order, Product, TELANGANA_DISTRICTS } from '../../types';
import { useAuth } from '../../context/AuthContext';

const sidebarItems: SidebarItem[] = [
  { label: 'Overview', to: '/farmer', icon: LayoutDashboard },
  { label: 'My Products', to: '/farmer/products', icon: Package },
  { label: 'Add Product', to: '/farmer/add-product', icon: PlusCircle },
  { label: 'Negotiations', to: '/farmer/negotiations', icon: Handshake },
  { label: 'Buyer Requirements', to: '/farmer/requirements', icon: ClipboardList },
  { label: 'Orders & Sales', to: '/farmer/orders', icon: ShoppingBag },
  { label: 'Profile & Verification', to: '/farmer/profile', icon: UserCheck },
];

export const FarmerDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [stats, setStats] = useState<any>({});
  const [revenueChart, setRevenueChart] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [counterInputs, setCounterInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  // Add Product Form
  const [newProd, setNewProd] = useState({
    name: '',
    categoryId: '',
    description: '',
    pricePerUnit: '',
    unit: 'KG',
    availableQty: '',
    minOrderQty: '25',
    qualityGrade: 'A',
    harvestDate: new Date().toISOString().split('T')[0],
    district: user?.farmerProfile?.district || 'Rangareddy',
    location: user?.farmerProfile?.district || 'Rangareddy',
    isOrganic: false,
    imageUrl: '',
  });

  const loadAll = async () => {
    const [dash, prods, cats, offs, ords, reqs] = await Promise.all([
      api.get('/farmers/dashboard/stats'),
      api.get('/products/my/listings'),
      api.get('/categories'),
      api.get('/offers'),
      api.get('/orders'),
      api.get('/requirements?status=OPEN'),
    ]);
    setStats(dash.data.stats || {});
    setRevenueChart(dash.data.revenueChart || []);
    setProducts(prods.data.products || []);
    setCategories(cats.data.categories || []);
    if (!newProd.categoryId && cats.data.categories?.[0]?.id) {
      setNewProd((p) => ({ ...p, categoryId: cats.data.categories[0].id }));
    }
    setOffers(offs.data.offers || []);
    setOrders(ords.data.orders || []);
    setRequirements(reqs.data.requirements || []);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const notifyToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/products', {
        ...newProd,
        imageUrls: newProd.imageUrl ? [newProd.imageUrl] : undefined,
      });
      notifyToast('Product listed successfully!');
      setNewProd({ ...newProd, name: '', description: '', pricePerUnit: '', availableQty: '', imageUrl: '' });
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not publish product.');
    }
  };

  const toggleProductStatus = async (p: Product) => {
    try {
      const next = p.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      await api.patch(`/products/${p.id}`, { status: next });
      notifyToast(`Product ${next.toLowerCase()}`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not update product status.');
    }
  };

  const respondOffer = async (offerId: string, action: 'ACCEPT' | 'REJECT' | 'COUNTER') => {
    try {
      const price = counterInputs[offerId] ? Number(counterInputs[offerId]) : undefined;
      await api.post(`/offers/${offerId}/respond`, { action, price });
      notifyToast(`Offer ${action.toLowerCase()}ed!`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not respond to offer.');
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      notifyToast(`Order marked as ${status.replace(/_/g, ' ')}`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Could not update order status.');
    }
  };

  const exportSalesCsv = () => {
    const rows = [
      ['Order Number', 'Buyer', 'Amount (INR)', 'Status', 'Date'],
      ...orders.map((o) => [o.orderNumber, o.buyer?.businessName || '', String(o.subtotal), o.status, o.createdAt]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kisankart-farmer-sales.csv';
    a.click();
  };

  return (
    <DashboardLayout
      title="Farmer Dashboard"
      subtitle={user?.farmerProfile?.farmName || user?.fullName}
      items={sidebarItems}
    >
      {toast && (
        <div className="mb-4 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-semibold text-forest-800">
          {toast}
        </div>
      )}

      <Routes basePath="/farmer">
        <Route
          index
          element={
            <div className="space-y-6">
              {user?.farmerProfile?.verificationStatus !== 'VERIFIED' && (
                <div className="rounded-2xl border border-harvest-200 bg-harvest-50 p-4 text-sm text-harvest-800">
                  <strong>Verification Status: {user?.farmerProfile?.verificationStatus}</strong> — Upload your farm passbook/FPO certificate in Profile & Verification to get the Verified Farmer badge.
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Revenue', value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}` },
                  { label: 'Active Products', value: stats.productsCount || 0 },
                  { label: 'Pending Negotiations', value: stats.pendingOffers || 0 },
                  { label: 'Active Orders', value: stats.activeOrdersCount || 0 },
                ].map((k) => (
                  <div key={k.label} className="card p-5">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                    <TrendingUp className="h-5 w-5 text-forest-600" /> Revenue Trend
                  </h2>
                </div>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueChart.length ? revenueChart : [{ month: 'Current', revenue: stats.totalRevenue || 0 }]}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Area type="monotone" dataKey="revenue" stroke="#1b4332" fill="#d8ebe1" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          }
        />

        <Route
          path="products"
          element={
            <div className="card p-4 sm:p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">My Product Listings & Inventory</h2>
              <div className="mt-4 space-y-3 md:hidden">
                {products.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">₹{p.pricePerUnit}/{p.unit} • Stock: {p.availableQty} {p.unit}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-slate-100 text-slate-600'}`}>
                        {p.status}
                      </span>
                    </div>
                    <button onClick={() => toggleProductStatus(p)} className="btn-secondary mt-3 w-full py-2 text-xs">
                      {p.status === 'ACTIVE' ? 'Pause Listing' : 'Activate Listing'}
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">Product</th>
                      <th className="py-3 pr-4">Price</th>
                      <th className="py-3 pr-4">Stock</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{p.name}</td>
                        <td className="py-3 pr-4">₹{p.pricePerUnit}/{p.unit}</td>
                        <td className="py-3 pr-4">{p.availableQty} {p.unit}</td>
                        <td className="py-3 pr-4">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-slate-100 text-slate-600'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 flex gap-2">
                          <button onClick={() => toggleProductStatus(p)} className="btn-secondary py-1 px-3 text-xs">
                            {p.status === 'ACTIVE' ? 'Pause' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          }
        />

        <Route
          path="add-product"
          element={
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">Add New Agricultural Product</h2>
              <form onSubmit={handleCreateProduct} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name</label>
                  <input required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="input" placeholder="e.g. Organic Red Tomatoes" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
                  <select required value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })} className="input">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Price (₹ per unit)</label>
                  <input type="number" required value={newProd.pricePerUnit} onChange={(e) => setNewProd({ ...newProd, pricePerUnit: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Unit</label>
                  <select value={newProd.unit} onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })} className="input">
                    <option value="KG">KG</option>
                    <option value="TONNE">TONNE</option>
                    <option value="QUINTAL">QUINTAL</option>
                    <option value="CRATE">CRATE</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Available Stock</label>
                  <input type="number" required value={newProd.availableQty} onChange={(e) => setNewProd({ ...newProd, availableQty: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Minimum Order Qty</label>
                  <input type="number" required value={newProd.minOrderQty} onChange={(e) => setNewProd({ ...newProd, minOrderQty: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Quality Grade</label>
                  <select value={newProd.qualityGrade} onChange={(e) => setNewProd({ ...newProd, qualityGrade: e.target.value })} className="input">
                    <option value="A_PLUS">Grade A+</option>
                    <option value="A">Grade A</option>
                    <option value="B">Grade B</option>
                    <option value="ORGANIC">Organic</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Harvest Date</label>
                  <input type="date" required value={newProd.harvestDate} onChange={(e) => setNewProd({ ...newProd, harvestDate: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">District</label>
                  <select value={newProd.district} onChange={(e) => setNewProd({ ...newProd, district: e.target.value, location: e.target.value })} className="input">
                    {TELANGANA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Product Image URL</label>
                  <input value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} className="input" placeholder="https://..." />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
                  <textarea required rows={3} value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="input" />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={newProd.isOrganic} onChange={(e) => setNewProd({ ...newProd, isOrganic: e.target.checked })} />
                    Certified Organic Produce
                  </label>
                  <button type="submit" className="btn-primary">Publish Product</button>
                </div>
              </form>
            </div>
          }
        />

        <Route
          path="negotiations"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Buyer Enquiries & Price Negotiations</h2>
              {offers.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">No active negotiations yet.</div>
              ) : (
                offers.map((offer) => (
                  <div key={offer.id} className="card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-base font-bold text-slate-900">
                          {offer.product?.name || offer.requirement?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          Buyer: {offer.buyer?.businessName} • Qty: {offer.quantity} {offer.unit} • Current: <strong className="text-forest-700">₹{offer.currentPrice}/{offer.unit}</strong>
                        </p>
                      </div>
                      <span className="rounded-full bg-harvest-100 px-3 py-1 text-xs font-bold text-harvest-800">
                        {offer.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl bg-cream-50 p-3 text-xs">
                      {offer.history.map((h) => (
                        <div key={h.id} className="flex justify-between">
                          <span><strong>{h.actorRole}:</strong> {h.action} at ₹{h.price}/{offer.unit} {h.note ? `— "${h.note}"` : ''}</span>
                          <span className="text-slate-400">{new Date(h.createdAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>

                    {['PENDING', 'COUNTERED'].includes(offer.status) && (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button onClick={() => respondOffer(offer.id, 'ACCEPT')} className="btn-primary py-1.5 text-xs">
                          Accept ₹{offer.currentPrice}
                        </button>
                        <input
                          type="number"
                          placeholder="Counter ₹"
                          value={counterInputs[offer.id] || ''}
                          onChange={(e) => setCounterInputs({ ...counterInputs, [offer.id]: e.target.value })}
                          className="input w-28 py-1.5 text-xs"
                        />
                        <button onClick={() => respondOffer(offer.id, 'COUNTER')} className="btn-harvest py-1.5 text-xs">
                          Counteroffer
                        </button>
                        <button onClick={() => respondOffer(offer.id, 'REJECT')} className="btn-secondary py-1.5 text-xs text-red-600">
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          }
        />

        <Route
          path="requirements"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Open Business Purchase Requirements</h2>
              {requirements.map((req) => (
                <div key={req.id} className="card p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">{req.title}</h3>
                      <p className="text-xs text-slate-500">
                        {req.buyer?.businessName} • {req.deliveryDistrict} • Needed: <strong>{req.quantityNeeded} {req.unit}</strong> • Max Budget: <strong>₹{req.preferredMaxPrice || 'Open'}/{req.unit}</strong>
                      </p>
                      <p className="mt-2 text-sm text-slate-600">{req.notes}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await api.post('/offers', {
                          requirementId: req.id,
                          proposedPrice: req.preferredMaxPrice || 25,
                          quantity: req.quantityNeeded,
                          unit: req.unit,
                          message: `Can supply ${req.quantityNeeded} ${req.unit} from ${user?.farmerProfile?.farmName}`,
                        });
                        notifyToast('Offer submitted to buyer requirement!');
                      }}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Submit Quote
                    </button>
                  </div>
                </div>
              ))}
            </div>
          }
        />

        <Route
          path="orders"
          element={
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900">Orders & Sales History</h2>
                <button onClick={exportSalesCsv} className="btn-secondary py-1.5 text-xs">
                  <Download className="h-4 w-4" /> Export CSV Report
                </button>
              </div>
              {orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        Buyer: {o.buyer?.businessName} • Subtotal: <strong className="text-forest-700">₹{o.subtotal.toLocaleString('en-IN')}</strong>
                      </p>
                    </div>
                    <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-bold text-forest-700">
                      {o.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {o.status === 'ORDER_PLACED' && (
                      <button onClick={() => updateOrderStatus(o.id, 'FARMER_ACCEPTED')} className="btn-primary py-1.5 text-xs">
                        Accept Order
                      </button>
                    )}
                    {o.status === 'FARMER_ACCEPTED' && (
                      <button onClick={() => updateOrderStatus(o.id, 'PREPARING_PRODUCTS')} className="btn-primary py-1.5 text-xs">
                        Mark Preparing
                      </button>
                    )}
                    {o.status === 'PREPARING_PRODUCTS' && (
                      <button onClick={() => updateOrderStatus(o.id, 'READY_FOR_PICKUP')} className="btn-harvest py-1.5 text-xs">
                        Ready for Pickup
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          }
        />

        <Route
          path="profile"
          element={
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">Farm Profile & Verification</h2>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-cream-50 p-4">
                <ShieldCheck className="h-6 w-6 text-forest-600" />
                <div>
                  <p className="text-sm font-bold">Verification Status: {user?.farmerProfile?.verificationStatus}</p>
                  <p className="text-xs text-slate-600">{user?.farmerProfile?.address}</p>
                </div>
              </div>
              <button
                onClick={async () => {
                  await api.post('/farmers/verification', { verificationDocUrl: 'https://kisankart.in/docs/land-passbook.pdf' });
                  await refreshUser();
                  notifyToast('Verification document submitted for Admin review!');
                }}
                className="btn-primary mt-4"
              >
                Submit / Resubmit Verification Document
              </button>
            </div>
          }
        />
      </Routes>
    </DashboardLayout>
  );
};
