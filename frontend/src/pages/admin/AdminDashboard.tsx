import React, { useEffect, useState } from 'react';
import { Routes, Route, Link } from '../../router/Router';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Tags,
  AlertTriangle,
  Truck,
  Navigation,
  CheckCircle2,
  Trash2,
  User,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { Category } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { t, tCategory, tStatus } = useLanguage();
  const [stats, setStats] = useState<any>({});
  const [districtChart, setDistrictChart] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [catName, setCatName] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' | 'loading' } | null>(null);

  const sidebarItems: SidebarItem[] = [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard },
    { label: 'Complaints', to: '/admin/complaints', icon: AlertTriangle },
    { label: 'Users & Verify', to: '/admin/users', icon: Users },
    { label: 'Orders & Delivery', to: '/admin/orders', icon: Truck },
    { label: 'Categories', to: '/admin/categories', icon: Tags },
    { label: 'Edit Profile', to: '/profile', icon: User },
  ];

  const loadAll = async () => {
    const [dash, usr, cat, comp, ord] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/users'),
      api.get('/categories'),
      api.get('/engagement/complaints'),
      api.get('/orders'),
    ]);
    setStats(dash.data.stats || {});
    setDistrictChart(dash.data.districtChart || []);
    setUsers(usr.data.users || []);
    setCategories(cat.data.categories || []);
    setComplaints(comp.data.complaints || []);
    setOrders(ord.data.orders || []);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const notifyToast = (msg: string, type: 'ok' | 'err' | 'loading' = 'ok') => {
    setToast({ msg, type });
    if (type !== 'loading') setTimeout(() => setToast(null), 4000);
  };

  const pendingFarmers = users.filter((u) => u.farmerProfile && u.farmerProfile.verificationStatus === 'PENDING');
  const openComplaintsList = complaints.filter((c) => c.status !== 'RESOLVED');

  return (
    <DashboardLayout title={t('adminDashTitle')} subtitle={user?.fullName} items={sidebarItems} showBackButton={false}>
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

      <Routes basePath="/admin">
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: t('pendingVerifications'), value: stats.pendingVerifications || 0, to: '/admin/users' },
                  { label: t('openDisputes'), value: stats.openComplaints || 0, to: '/admin/complaints' },
                  { label: t('totalGmv'), value: `₹${(stats.gmv || 0).toLocaleString('en-IN')}`, to: '/admin/orders' },
                  { label: t('farmersBuyers'), value: `${stats.totalFarmers || 0} / ${stats.totalBuyers || 0}`, to: '/admin/users' },
                ].map((k) => (
                  <Link key={k.label} to={k.to} className="card p-5 transition hover:border-forest-400 hover:shadow-sm">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">{k.value}</p>
                  </Link>
                ))}
              </div>

              {/* Action Needed First: Pending Verifications & Open Complaints */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="card p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">Pending Farmer Verifications</h2>
                    <Link to="/admin/users" className="text-xs font-semibold text-forest-700 hover:underline">View all</Link>
                  </div>
                  {pendingFarmers.length === 0 ? (
                    <p className="mt-3 text-xs text-slate-500">All farmers are verified.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {pendingFarmers.slice(0, 4).map((u) => (
                        <div key={u.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/70 p-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{u.farmerProfile.farmName}</p>
                            <p className="truncate text-xs text-slate-500">{u.fullName}</p>
                          </div>
                          <button
                            onClick={async () => {
                              notifyToast('Saving...', 'loading');
                              try {
                                await api.patch(`/admin/farmers/${u.farmerProfile.id}/verification`, { verificationStatus: 'VERIFIED' });
                                notifyToast(`Saved! Verified ${u.farmerProfile.farmName}.`);
                                loadAll();
                              } catch (err: any) {
                                notifyToast(err.response?.data?.error || 'Failed to verify farm.', 'err');
                              }
                            }}
                            className="btn-primary min-h-[38px] shrink-0 px-3 py-1.5 text-xs"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Verify
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">Open Complaints</h2>
                    <Link to="/admin/complaints" className="text-xs font-semibold text-forest-700 hover:underline">View all</Link>
                  </div>
                  {openComplaintsList.length === 0 ? (
                    <p className="mt-3 text-xs text-slate-500">No open complaints right now.</p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {openComplaintsList.slice(0, 4).map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-red-50/60 p-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">{c.subject}</p>
                            <p className="truncate text-xs text-slate-500">{c.filedBy?.fullName}</p>
                          </div>
                          <Link to="/admin/complaints" className="btn-secondary min-h-[36px] shrink-0 px-3 py-1 text-xs">
                            Review
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">{t('tradeByDistrict')}</h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={districtChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="district" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#1b4332" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          }
        />

        <Route
          path="orders"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Orders & Delivery Monitoring</h2>
              {orders.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">No orders on the platform yet.</div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-base font-bold text-slate-900">{o.orderNumber}</p>
                        <p className="text-xs text-slate-500">
                          {o.farmer?.farmName} → {o.buyer?.businessName} • <strong>₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}</strong> • Payment: {tStatus(o.payment?.status)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {o.receivedConfirmed && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-forest-600 px-3 py-1 text-xs font-bold text-white">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Buyer Confirmed Receipt
                          </span>
                        )}
                        <span className="rounded-full bg-forest-100 px-3 py-1 text-xs font-bold text-forest-700">
                          {tStatus(o.status)}
                        </span>
                      </div>
                    </div>
                    {o.items && o.items.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {o.items.map((it: any) => (
                          <span key={it.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700">
                            {it.productName} × {it.quantity} {it.unit}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-cream-50 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1 font-semibold text-forest-800">
                        <Truck className="h-3.5 w-3.5" />
                        {o.delivery?.partnerName
                          ? `Partner: ${o.delivery.partnerName}${o.delivery.vehicleNumber ? ` (${o.delivery.vehicleNumber})` : ''}${o.delivery.partnerPhone ? ` • ${o.delivery.partnerPhone}` : ''}`
                          : 'Awaiting delivery partner assignment'}
                      </span>
                      {o.delivery?.currentLocation && (
                        <span className="inline-flex items-center gap-1 font-semibold text-harvest-800">
                          <Navigation className="h-3.5 w-3.5" />
                          {o.delivery.currentLocation}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          }
        />

        <Route
          path="users"
          element={
            <div className="card p-4 sm:p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('accountMgmtTitle')}</h2>
              <div className="mt-4 space-y-3 md:hidden">
                {users.map((u) => (
                  <div key={u.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{u.fullName}</p>
                        <p className="truncate text-xs text-slate-500">{u.email} • {u.role}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-red-100 text-red-700'}`}>
                        {tStatus(u.status)}
                      </span>
                    </div>
                    {u.farmerProfile && (
                      <p className="mt-1 text-xs text-slate-600">{tStatus(u.farmerProfile.verificationStatus)}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {u.farmerProfile && u.farmerProfile.verificationStatus !== 'VERIFIED' && (
                        <button
                          onClick={async () => {
                            try {
                              await api.patch(`/admin/farmers/${u.farmerProfile.id}/verification`, { verificationStatus: 'VERIFIED' });
                              notifyToast(`Verified ${u.farmerProfile.farmName}!`);
                              loadAll();
                            } catch (err: any) {
                              notifyToast(err.response?.data?.error || 'Could not verify farm.');
                            }
                          }}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" /> {t('verifyFarm')}
                        </button>
                      )}
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={async () => {
                            const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                            if (next === 'SUSPENDED' && !window.confirm(`Suspend account for ${u.fullName}?`)) return;
                            notifyToast('Saving...', 'loading');
                            try {
                              await api.patch(`/admin/users/${u.id}/status`, { status: next });
                              notifyToast(`Saved! User ${next.toLowerCase()}.`);
                              loadAll();
                            } catch (err: any) {
                              notifyToast(err.response?.data?.error || 'Failed to update user status.', 'err');
                            }
                          }}
                          className="btn-secondary min-h-[38px] py-1.5 px-3 text-xs"
                        >
                          {u.status === 'ACTIVE' ? t('suspend') : t('activate')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">User</th>
                      <th className="py-3 pr-4">Role</th>
                      <th className="py-3 pr-4">{t('statusLabel')}</th>
                      <th className="py-3 pr-4">{t('verifiedBadge')}</th>
                      <th className="py-3">{t('actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-slate-900">{u.fullName}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 pr-4 text-xs font-bold">{u.role}</td>
                        <td className="py-3 pr-4">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-red-100 text-red-700'}`}>
                            {tStatus(u.status)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {u.farmerProfile ? tStatus(u.farmerProfile.verificationStatus) : '—'}
                        </td>
                        <td className="py-3 flex flex-wrap gap-2">
                          {u.farmerProfile && u.farmerProfile.verificationStatus !== 'VERIFIED' && (
                            <button
                              onClick={async () => {
                                try {
                                  await api.patch(`/admin/farmers/${u.farmerProfile.id}/verification`, { verificationStatus: 'VERIFIED' });
                                  notifyToast(`Verified ${u.farmerProfile.farmName}!`);
                                  loadAll();
                                } catch (err: any) {
                                  notifyToast(err.response?.data?.error || 'Could not verify farm.');
                                }
                              }}
                              className="btn-primary py-1 px-2.5 text-xs"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> {t('verifyFarm')}
                            </button>
                          )}
                          {u.role !== 'ADMIN' && (
                            <button
                              onClick={async () => {
                                const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                                if (next === 'SUSPENDED' && !window.confirm(`Suspend account for ${u.fullName}?`)) return;
                                notifyToast('Saving...', 'loading');
                                try {
                                  await api.patch(`/admin/users/${u.id}/status`, { status: next });
                                  notifyToast(`Saved! User ${next.toLowerCase()}.`);
                                  loadAll();
                                } catch (err: any) {
                                  notifyToast(err.response?.data?.error || 'Failed to update user status.', 'err');
                                }
                              }}
                              className="btn-secondary min-h-[36px] py-1 px-2.5 text-xs"
                            >
                              {u.status === 'ACTIVE' ? t('suspend') : t('activate')}
                            </button>
                          )}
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
          path="categories"
          element={
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('categoryMgmtTitle')}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await api.post('/categories', {
                      name: catName,
                      slug: catName.toLowerCase().replace(/\s+/g, '-'),
                      seasonMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                    });
                    setCatName('');
                    notifyToast('Category added!');
                    loadAll();
                  } catch (err: any) {
                    notifyToast(err.response?.data?.error || 'Could not add category.');
                  }
                }}
                className="mt-4 flex gap-2"
              >
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder={t('categoryLabel')} className="input max-w-xs" />
                <button type="submit" className="btn-primary">{t('addCategory')}</button>
              </form>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-display font-bold text-slate-900">{tCategory(c.name)}</p>
                      <p className="text-xs text-slate-500">{c._count?.products || 0} {t('listingsCount')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete category "${c.name}"? This cannot be undone.`)) return;
                        notifyToast('Deleting...', 'loading');
                        try {
                          await api.delete(`/categories/${c.id}`);
                          notifyToast(`Saved! Category "${c.name}" deleted.`);
                          loadAll();
                        } catch (err: any) {
                          notifyToast(err.response?.data?.error || 'Failed to delete category.', 'err');
                        }
                      }}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                      title="Delete category"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          }
        />

        <Route
          path="complaints"
          element={
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{t('complaintsTitle')}</h2>
              {complaints.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">{t('noComplaints')}</div>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="card p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-display font-bold text-slate-900">{c.subject}</p>
                        <p className="text-xs text-slate-500">
                          {c.filedBy?.fullName} ({c.filedBy?.role}) • {c.type}
                        </p>
                        <p className="mt-2 text-sm text-slate-700">{c.description}</p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{tStatus(c.status)}</span>
                    </div>
                    {c.status !== 'RESOLVED' && (
                      <button
                        onClick={async () => {
                          try {
                            await api.patch(`/engagement/complaints/${c.id}`, {
                              status: 'RESOLVED',
                              resolution: 'Resolved by AgriConnect Dispute Desk',
                            });
                            notifyToast('Dispute resolved!');
                            loadAll();
                          } catch (err: any) {
                            notifyToast(err.response?.data?.error || 'Could not resolve dispute.');
                          }
                        }}
                        className="btn-primary mt-3 py-1.5 text-xs"
                      >
                        {t('markResolved')}
                      </button>
                    )}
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
