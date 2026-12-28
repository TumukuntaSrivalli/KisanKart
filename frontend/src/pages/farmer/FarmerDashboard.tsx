import React, { useEffect, useRef, useState } from 'react';
import { Routes, Route, Link } from '../../router/Router';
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
  Camera,
  ImagePlus,
  X,
  Truck,
  Navigation,
  CheckCircle2,
  Trash2,
  User,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { BuyerRequirement, Category, Offer, Order, Product, TELANGANA_DISTRICTS } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const FarmerDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { t, tCategory, tStatus } = useLanguage();
  const [stats, setStats] = useState<any>({});
  const [revenueChart, setRevenueChart] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requirements, setRequirements] = useState<BuyerRequirement[]>([]);
  const [counterInputs, setCounterInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' | 'loading' } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const sidebarItems: SidebarItem[] = [
    { label: 'My Crops', to: '/farmer/products', icon: Package },
    { label: 'Orders', to: '/farmer/orders', icon: ShoppingBag },
    { label: 'Offers', to: '/farmer/negotiations', icon: Handshake },
  ];

  const moreSidebarItems: SidebarItem[] = [
    { label: 'Summary', to: '/farmer', icon: LayoutDashboard },
    { label: 'Add Crop', to: '/farmer/add-product', icon: PlusCircle },
    { label: 'Buyer Requests', to: '/farmer/requirements', icon: ClipboardList },
    { label: 'Verify Farm', to: '/farmer/profile', icon: UserCheck },
    { label: 'Edit Profile', to: '/profile', icon: User },
  ];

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

  const notifyToast = (msg: string, type: 'ok' | 'err' | 'loading' = 'ok') => {
    setToast({ msg, type });
    if (type !== 'loading') {
      setTimeout(() => setToast(null), 4000);
    }
  };

  const closeLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openLiveCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      notifyToast('Live camera is not supported on this browser. Please use Upload from Gallery.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Camera permission denied or no camera found. Please allow camera access or use Upload from Gallery.');
      notifyToast('Could not access camera. Please allow permission in your browser.');
    }
  };

  const captureLivePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxDim = 900;
    let width = video.videoWidth;
    let height = video.videoHeight;
    if (width > maxDim || height > maxDim) {
      if (width > height) {
        height = Math.round((height * maxDim) / width);
        width = maxDim;
      } else {
        width = Math.round((width * maxDim) / height);
        height = maxDim;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(video, 0, 0, width, height);
    const compressed = canvas.toDataURL('image/jpeg', 0.8);
    setNewProd((prev) => ({ ...prev, imageUrl: compressed }));
    closeLiveCamera();
    notifyToast('Live photo captured!');
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleImageFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setNewProd((prev) => ({ ...prev, imageUrl: compressed }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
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
    notifyToast('Saving...', 'loading');
    try {
      const next = p.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
      await api.patch(`/products/${p.id}`, { status: next });
      notifyToast(`Saved! Crop ${next === 'ACTIVE' ? 'shown' : 'paused'}.`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to update crop.', 'err');
    }
  };

  const deleteProduct = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    notifyToast('Deleting...', 'loading');
    try {
      await api.delete(`/products/${p.id}`);
      notifyToast(`Saved! "${p.name}" deleted.`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to delete crop.', 'err');
    }
  };

  const respondOffer = async (offerId: string, action: 'ACCEPT' | 'REJECT' | 'COUNTER') => {
    if (action === 'REJECT' && !window.confirm('Reject this buyer offer?')) return;
    notifyToast('Saving...', 'loading');
    try {
      const price = counterInputs[offerId] ? Number(counterInputs[offerId]) : undefined;
      await api.post(`/offers/${offerId}/respond`, { action, price });
      notifyToast(`Saved! Offer ${action.toLowerCase()}ed.`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to respond to offer.', 'err');
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    notifyToast('Saving...', 'loading');
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      notifyToast(`Saved! Order updated to ${status.replace(/_/g, ' ')}.`);
      loadAll();
    } catch (err: any) {
      notifyToast(err.response?.data?.error || 'Failed to update order status.', 'err');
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
      title={t('farmerDashTitle')}
      subtitle={user?.farmerProfile?.farmName || user?.fullName}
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

      <Routes basePath="/farmer">
        <Route
          index
          element={
            <div className="space-y-6">
              {user?.farmerProfile?.verificationStatus !== 'VERIFIED' && (
                <div className="rounded-2xl border border-harvest-200 bg-harvest-50 p-4 text-sm text-harvest-800">
                  <strong>{tStatus(user?.farmerProfile?.verificationStatus)}</strong> — {t('profileVerificationTitle')}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: t('totalRevenue'), value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}` },
                  { label: t('activeProducts'), value: stats.productsCount || 0 },
                  { label: t('pendingNegotiations'), value: stats.pendingOffers || 0 },
                  { label: t('activeOrders'), value: stats.activeOrdersCount || 0 },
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
                  <Link to="/farmer/add-product" className="btn-primary py-2 px-4 text-xs">
                    <PlusCircle className="h-4 w-4" /> + Add New Crop / Product
                  </Link>
                  <Link to="/farmer/orders" className="btn-secondary py-2 px-4 text-xs">
                    <ShoppingBag className="h-4 w-4" /> Check Orders & Delivery
                  </Link>
                  <Link to="/farmer/negotiations" className="btn-secondary py-2 px-4 text-xs">
                    <Handshake className="h-4 w-4" /> Check Buyer Offers
                  </Link>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
                  <TrendingUp className="h-5 w-5 text-forest-600" /> {t('revenueTrend')}
                </h2>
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">My Crops</h2>
                <Link to="/farmer/add-product" className="btn-primary min-h-[44px] px-4 py-2 text-sm">
                  <PlusCircle className="h-4 w-4" /> + Add Crop
                </Link>
              </div>
              {products.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  No crops listed yet. Tap <strong>+ Add Crop</strong> to add your first harvest.
                </div>
              ) : (
              <>
              <div className="mt-4 space-y-3 md:hidden">
                {products.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">₹{p.pricePerUnit}/{p.unit} • {t('stockLabel')}: {p.availableQty} {p.unit}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-slate-100 text-slate-600'}`}>
                        {tStatus(p.status)}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => toggleProductStatus(p)} className="btn-secondary min-h-[44px] flex-1 py-2 text-xs">
                        {p.status === 'ACTIVE' ? t('pause') : t('activate')}
                      </button>
                      <button
                        onClick={() => deleteProduct(p)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">{t('productLabel')}</th>
                      <th className="py-3 pr-4">{t('priceLabel')}</th>
                      <th className="py-3 pr-4">{t('stockLabel')}</th>
                      <th className="py-3 pr-4">{t('statusLabel')}</th>
                      <th className="py-3">{t('actions')}</th>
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
                            {tStatus(p.status)}
                          </span>
                        </td>
                        <td className="py-3 flex gap-2">
                          <button onClick={() => toggleProductStatus(p)} className="btn-secondary min-h-[38px] py-1 px-3 text-xs">
                            {p.status === 'ACTIVE' ? t('pause') : t('activate')}
                          </button>
                          <button
                            onClick={() => deleteProduct(p)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
              )}
            </div>
          }
        />

        <Route
          path="add-product"
          element={
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('addNewProductTitle')}</h2>
              <form onSubmit={handleCreateProduct} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('productLabel')}</label>
                  <input required value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('categoryLabel')}</label>
                  <select required value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })} className="input">
                    {categories.map((c) => <option key={c.id} value={c.id}>{tCategory(c.name)}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('priceLabel')} (₹)</label>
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
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('availableLabel')}</label>
                  <input type="number" required value={newProd.availableQty} onChange={(e) => setNewProd({ ...newProd, availableQty: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('minOrderLabel')}</label>
                  <input type="number" required value={newProd.minOrderQty} onChange={(e) => setNewProd({ ...newProd, minOrderQty: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('gradeLabel')}</label>
                  <select value={newProd.qualityGrade} onChange={(e) => setNewProd({ ...newProd, qualityGrade: e.target.value })} className="input">
                    <option value="A_PLUS">{t('grade')} A+</option>
                    <option value="A">{t('grade')} A</option>
                    <option value="B">{t('grade')} B</option>
                    <option value="ORGANIC">{t('organic')}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('harvestDate')}</label>
                  <input type="date" required value={newProd.harvestDate} onChange={(e) => setNewProd({ ...newProd, harvestDate: e.target.value })} className="input" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">{t('districtLabel')}</label>
                  <select value={newProd.district} onChange={(e) => setNewProd({ ...newProd, district: e.target.value, location: e.target.value })} className="input">
                    {TELANGANA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t('productPhoto')}</label>
                  <div className="rounded-2xl border-2 border-dashed border-forest-200 bg-cream-50 p-4">
                    {newProd.imageUrl ? (
                      <div className="flex flex-col items-center gap-3 sm:flex-row">
                        <img
                          src={newProd.imageUrl}
                          alt="Harvest preview"
                          className="h-32 w-40 rounded-xl object-cover shadow-sm"
                        />
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => setNewProd({ ...newProd, imageUrl: '' })}
                            className="btn-secondary py-1.5 px-3 text-xs text-red-600"
                          >
                            <X className="h-4 w-4" /> {t('removePhoto')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                        <p className="text-xs text-slate-600">{t('photoHint')}</p>
                        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                          <button
                            type="button"
                            onClick={openLiveCamera}
                            className="btn-primary min-h-[44px] flex-1 py-2 px-4 text-xs sm:flex-none"
                          >
                            <Camera className="h-4 w-4" />
                            <span>{t('takePhoto')}</span>
                          </button>
                          <label className="btn-secondary min-h-[44px] flex-1 cursor-pointer py-2 px-4 text-xs sm:flex-none">
                            <ImagePlus className="h-4 w-4" />
                            <span>{t('uploadGallery')}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleImageFile(e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Short Details about your crop</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Example: Fresh red tomatoes picked this morning, packed in 25 kg clean crates."
                    value={newProd.description}
                    onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                    className="input"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={newProd.isOrganic} onChange={(e) => setNewProd({ ...newProd, isOrganic: e.target.checked })} />
                    {t('organic')}
                  </label>
                  <button type="submit" className="btn-primary">{t('publishProductBtn')}</button>
                </div>
              </form>
            </div>
          }
        />

        <Route
          path="negotiations"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('farmerNegotiationsTitle')}</h2>
              {offers.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">{t('noNegotiations')}</div>
              ) : (
                offers.map((offer) => (
                  <div key={offer.id} className="card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-base font-bold text-slate-900">
                          {offer.product?.name || offer.requirement?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {offer.buyer?.businessName} • {offer.quantity} {offer.unit} • <strong className="text-forest-700">₹{offer.currentPrice}/{offer.unit}</strong>
                        </p>
                      </div>
                      <span className="rounded-full bg-harvest-100 px-3 py-1 text-xs font-bold text-harvest-800">
                        {tStatus(offer.status)}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 rounded-xl bg-cream-50 p-3 text-xs">
                      {offer.history.map((h) => (
                        <div key={h.id} className="flex justify-between">
                          <span><strong>{h.actorRole}:</strong> {h.action} @ ₹{h.price}/{offer.unit} {h.note ? `— "${h.note}"` : ''}</span>
                          <span className="text-slate-400">{new Date(h.createdAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>

                    {['PENDING', 'COUNTERED'].includes(offer.status) && (
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button onClick={() => respondOffer(offer.id, 'ACCEPT')} className="btn-primary py-1.5 text-xs">
                          {t('acceptPrice')} ₹{offer.currentPrice}
                        </button>
                        <input
                          type="number"
                          placeholder="₹"
                          value={counterInputs[offer.id] || ''}
                          onChange={(e) => setCounterInputs({ ...counterInputs, [offer.id]: e.target.value })}
                          className="input w-24 py-1.5 text-xs"
                        />
                        <button onClick={() => respondOffer(offer.id, 'COUNTER')} className="btn-harvest py-1.5 text-xs">
                          {t('counterofferBtn')}
                        </button>
                        <button onClick={() => respondOffer(offer.id, 'REJECT')} className="btn-secondary py-1.5 text-xs text-red-600">
                          {t('reject')}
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
              <h2 className="font-display text-xl font-bold text-slate-900">{t('openRequirementsTitle')}</h2>
              {requirements.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No open buyer requirements right now. Check back soon for new bulk orders.
                </div>
              ) : (
              requirements.map((req) => (
                <div key={req.id} className="card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900">{req.title}</h3>
                      <p className="text-xs text-slate-500">
                        {req.buyer?.businessName} • {req.deliveryDistrict} • <strong>{req.quantityNeeded} {req.unit}</strong> • Max: <strong>₹{req.preferredMaxPrice || 'Open'}/{req.unit}</strong>
                      </p>
                      <p className="mt-2 text-sm text-slate-600">{req.notes}</p>
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          await api.post('/offers', {
                            requirementId: req.id,
                            proposedPrice: req.preferredMaxPrice || 25,
                            quantity: req.quantityNeeded,
                            unit: req.unit,
                            message: `Can supply ${req.quantityNeeded} ${req.unit} from ${user?.farmerProfile?.farmName}`,
                          });
                          notifyToast('Offer submitted to buyer requirement!');
                        } catch (err: any) {
                          notifyToast(err.response?.data?.error || 'Could not submit quote.');
                        }
                      }}
                      className="btn-primary py-1.5 text-xs"
                    >
                      {t('submitQuoteBtn')}
                    </button>
                  </div>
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
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900">{t('ordersSalesTitle')}</h2>
                <button onClick={exportSalesCsv} className="btn-secondary py-1.5 text-xs">
                  <Download className="h-4 w-4" /> {t('exportCsv')}
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">
                  No orders yet. Orders from buyers will appear here automatically.
                </div>
              ) : (
              orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        {o.buyer?.businessName} • <strong className="text-forest-700">₹{o.subtotal.toLocaleString('en-IN')}</strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {o.receivedConfirmed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-forest-600 px-3 py-1 text-xs font-bold text-white">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Order Received by Buyer
                        </span>
                      )}
                      <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-bold text-forest-700">
                        {tStatus(o.status)}
                      </span>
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
                  {o.delivery && (
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-cream-50 px-3.5 py-2 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold text-forest-800">
                        <Truck className="h-3.5 w-3.5" />
                        Allocated: {o.delivery.partnerName || 'Assigned'}
                        {o.delivery.partnerPhone ? ` (${o.delivery.partnerPhone})` : ''}
                      </span>
                      {o.delivery.currentLocation && (
                        <span className="inline-flex items-center gap-1 font-semibold text-harvest-800">
                          <Navigation className="h-3.5 w-3.5" />
                          Live Location: {o.delivery.currentLocation}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Simple Visual Delivery Progress & Confirmation Box for Farmers */}
                  {(() => {
                    const steps = [
                      { key: 'ORDER_PLACED', label: 'Ordered' },
                      { key: 'FARMER_ACCEPTED', label: 'Accepted' },
                      { key: 'PREPARING_PRODUCTS', label: 'Packing' },
                      { key: 'READY_FOR_PICKUP', label: 'Ready' },
                      { key: 'PICKED_UP', label: 'Picked Up' },
                      { key: 'OUT_FOR_DELIVERY', label: 'On Way' },
                      { key: 'DELIVERED', label: 'Delivered' },
                    ];
                    const currentIdx = o.status === 'PAYMENT_COMPLETED'
                      ? steps.length - 1
                      : Math.max(0, steps.findIndex((s) => s.key === o.status));
                    const receiptEntry = o.statusTimeline?.find((st) => st.status === 'ORDER_RECEIVED');
                    const isDone = o.receivedConfirmed || o.status === 'PAYMENT_COMPLETED';
                    const isDeliveredWaiting = o.status === 'DELIVERED' && !o.receivedConfirmed;

                    return (
                      <div className="mt-3 space-y-2.5">
                        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                          {steps.map((st, idx) => (
                            <div
                              key={st.key}
                              className={`rounded-lg px-1.5 py-1 text-center text-[10px] font-bold ${
                                idx <= currentIdx
                                  ? 'bg-forest-600 text-white'
                                  : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {idx < currentIdx || isDone ? '✓ ' : ''}
                              {st.label}
                            </div>
                          ))}
                        </div>

                        {isDone ? (
                          <div className="rounded-xl border border-forest-200 bg-forest-50 px-3.5 py-2.5 text-xs text-forest-900">
                            <p className="flex items-center gap-1.5 font-bold">
                              <CheckCircle2 className="h-4 w-4 text-forest-600" />
                              Delivered Properly — Confirmed by {o.buyer?.businessName || 'Buyer'}
                            </p>
                            {receiptEntry?.note && (
                              <p className="mt-1 text-forest-800">{receiptEntry.note}</p>
                            )}
                          </div>
                        ) : isDeliveredWaiting ? (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                            Parcel delivered by driver. Waiting for buyer to tap <strong>Confirm Order Received</strong>.
                          </div>
                        ) : o.status === 'ORDER_PLACED' ? (
                          <p className="text-xs font-medium text-forest-700">
                            Next step: Tap <strong>Accept Order</strong> below so the buyer knows you will supply it.
                          </p>
                        ) : o.status === 'FARMER_ACCEPTED' ? (
                          <p className="text-xs font-medium text-forest-700">
                            Next step: Start packing your crop and tap <strong>Mark Preparing</strong>.
                          </p>
                        ) : o.status === 'PREPARING_PRODUCTS' ? (
                          <p className="text-xs font-medium text-forest-700">
                            Next step: When packed and ready at your farm gate, tap <strong>Ready for Pickup</strong> to alert the delivery truck.
                          </p>
                        ) : o.status === 'READY_FOR_PICKUP' ? (
                          <p className="text-xs font-medium text-amber-800">
                            {o.delivery?.partnerName
                              ? `Pickup truck assigned: ${o.delivery.partnerName}. Keep produce ready at the gate.`
                              : 'Waiting for Delivery Manager to assign a pickup truck.'}
                          </p>
                        ) : null}
                      </div>
                    );
                  })()}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {o.status === 'ORDER_PLACED' && (
                      <button onClick={() => updateOrderStatus(o.id, 'FARMER_ACCEPTED')} className="btn-primary py-1.5 text-xs">
                        {t('acceptOrder')}
                      </button>
                    )}
                    {o.status === 'FARMER_ACCEPTED' && (
                      <button onClick={() => updateOrderStatus(o.id, 'PREPARING_PRODUCTS')} className="btn-primary py-1.5 text-xs">
                        {t('markPreparing')}
                      </button>
                    )}
                    {o.status === 'PREPARING_PRODUCTS' && (
                      <button onClick={() => updateOrderStatus(o.id, 'READY_FOR_PICKUP')} className="btn-harvest py-1.5 text-xs">
                        {t('readyForPickup')}
                      </button>
                    )}
                  </div>
                </div>
              ))
              )}
            </div>
          }
        />

        <Route
          path="profile"
          element={
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('profileVerificationTitle')}</h2>
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-cream-50 p-4">
                <ShieldCheck className="h-6 w-6 text-forest-600" />
                <div>
                  <p className="text-sm font-bold">{t('statusLabel')}: {tStatus(user?.farmerProfile?.verificationStatus)}</p>
                  <p className="text-xs text-slate-600">{user?.farmerProfile?.address}</p>
                </div>
              </div>
              <button
                onClick={async () => {
                  try {
                    await api.post('/farmers/verification', { verificationDocUrl: 'https://kisankart.in/docs/land-passbook.pdf' });
                    await refreshUser();
                    notifyToast('Verification document submitted for Admin review!');
                  } catch (err: any) {
                    notifyToast(err.response?.data?.error || 'Could not submit verification.');
                  }
                }}
                className="btn-primary mt-4"
              >
                {t('submitVerificationBtn')}
              </button>
            </div>
          }
        />
      </Routes>

      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="card w-full max-w-lg overflow-hidden bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <Camera className="h-5 w-5 text-forest-600" /> {t('takePhoto')}
              </h3>
              <button
                type="button"
                onClick={closeLiveCamera}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close camera"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl bg-slate-950">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="aspect-[4/3] w-full object-cover object-center"
              />
            </div>
            {cameraError && <p className="mt-2 text-xs text-red-600">{cameraError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={closeLiveCamera} className="btn-secondary py-2 px-4 text-xs">
                {t('cancel')}
              </button>
              <button type="button" onClick={captureLivePhoto} className="btn-primary py-2 px-5 text-xs">
                <Camera className="h-4 w-4" /> Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
