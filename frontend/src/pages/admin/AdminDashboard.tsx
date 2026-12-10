import React, { useEffect, useState } from 'react';
import { Routes, Route } from '../../router/Router';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Tags,
  AlertTriangle,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout, SidebarItem } from '../../components/DashboardLayout';
import { api } from '../../api/client';
import { Category } from '../../types';
import { useAuth } from '../../context/AuthContext';

const sidebarItems: SidebarItem[] = [
  { label: 'Platform Overview', to: '/admin', icon: LayoutDashboard },
  { label: 'Users & Verification', to: '/admin/users', icon: Users },
  { label: 'Categories', to: '/admin/categories', icon: Tags },
  { label: 'Disputes & Complaints', to: '/admin/complaints', icon: AlertTriangle },
];

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({});
  const [districtChart, setDistrictChart] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [catName, setCatName] = useState('');
  const [toast, setToast] = useState('');

  const loadAll = async () => {
    const [dash, usr, cat, comp] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/users'),
      api.get('/categories'),
      api.get('/engagement/complaints'),
    ]);
    setStats(dash.data.stats || {});
    setDistrictChart(dash.data.districtChart || []);
    setUsers(usr.data.users || []);
    setCategories(cat.data.categories || []);
    setComplaints(comp.data.complaints || []);
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const notifyToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  return (
    <DashboardLayout title="Admin Control Center" subtitle={user?.fullName} items={sidebarItems}>
      {toast && (
        <div className="mb-4 rounded-xl border border-forest-200 bg-forest-50 px-4 py-3 text-sm font-semibold text-forest-800">
          {toast}
        </div>
      )}

      <Routes basePath="/admin">
        <Route
          index
          element={
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total GMV', value: `₹${(stats.gmv || 0).toLocaleString('en-IN')}` },
                  { label: 'Farmers / Buyers', value: `${stats.totalFarmers || 0} / ${stats.totalBuyers || 0}` },
                  { label: 'Pending Verifications', value: stats.pendingVerifications || 0 },
                  { label: 'Open Disputes', value: stats.openComplaints || 0 },
                ].map((k) => (
                  <div key={k.label} className="card p-5">
                    <p className="text-xs font-medium text-slate-500">{k.label}</p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-forest-700">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="card p-6">
                <h2 className="font-display text-lg font-bold text-slate-900">Trade Volume by Telangana District</h2>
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
          path="users"
          element={
            <div className="card p-4 sm:p-6">
              <h2 className="font-display text-xl font-bold text-slate-900">Account Management & Farmer Verification</h2>
              <div className="mt-4 space-y-3 md:hidden">
                {users.map((u) => (
                  <div key={u.id} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{u.fullName}</p>
                        <p className="truncate text-xs text-slate-500">{u.email} • {u.role}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.status === 'ACTIVE' ? 'bg-forest-100 text-forest-700' : 'bg-red-100 text-red-700'}`}>
                        {u.status}
                      </span>
                    </div>
                    {u.farmerProfile && (
                      <p className="mt-1 text-xs text-slate-600">Farm Verification: {u.farmerProfile.verificationStatus}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {u.farmerProfile && u.farmerProfile.verificationStatus !== 'VERIFIED' && (
                        <button
                          onClick={async () => {
                            await api.patch(`/admin/farmers/${u.farmerProfile.id}/verification`, { verificationStatus: 'VERIFIED' });
                            notifyToast(`Verified ${u.farmerProfile.farmName}!`);
                            loadAll();
                          }}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" /> Verify Farm
                        </button>
                      )}
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={async () => {
                            const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                            await api.patch(`/admin/users/${u.id}/status`, { status: next });
                            notifyToast(`User ${next.toLowerCase()}`);
                            loadAll();
                          }}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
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
                      <th className="py-3 pr-4">Account</th>
                      <th className="py-3 pr-4">Verification</th>
                      <th className="py-3">Actions</th>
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
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {u.farmerProfile ? u.farmerProfile.verificationStatus : 'N/A'}
                        </td>
                        <td className="py-3 flex flex-wrap gap-2">
                          {u.farmerProfile && u.farmerProfile.verificationStatus !== 'VERIFIED' && (
                            <button
                              onClick={async () => {
                                await api.patch(`/admin/farmers/${u.farmerProfile.id}/verification`, { verificationStatus: 'VERIFIED' });
                                notifyToast(`Verified ${u.farmerProfile.farmName}!`);
                                loadAll();
                              }}
                              className="btn-primary py-1 px-2.5 text-xs"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> Verify Farm
                            </button>
                          )}
                          {u.role !== 'ADMIN' && (
                            <button
                              onClick={async () => {
                                const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                                await api.patch(`/admin/users/${u.id}/status`, { status: next });
                                notifyToast(`User ${next.toLowerCase()}`);
                                loadAll();
                              }}
                              className="btn-secondary py-1 px-2.5 text-xs"
                            >
                              {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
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
              <h2 className="font-display text-xl font-bold text-slate-900">Product Category Management</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await api.post('/categories', {
                    name: catName,
                    slug: catName.toLowerCase().replace(/\s+/g, '-'),
                    seasonMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                  });
                  setCatName('');
                  notifyToast('Category added!');
                  loadAll();
                }}
                className="mt-4 flex gap-2"
              >
                <input required value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="New category name" className="input max-w-xs" />
                <button type="submit" className="btn-primary">Add Category</button>
              </form>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
                    <div>
                      <p className="font-display font-bold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c._count?.products || 0} products</p>
                    </div>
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
              <h2 className="font-display text-xl font-bold text-slate-900">Complaints & Dispute Resolution</h2>
              {complaints.length === 0 ? (
                <div className="card p-8 text-center text-sm text-slate-500">No complaints filed.</div>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="card p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-display font-bold text-slate-900">{c.subject}</p>
                        <p className="text-xs text-slate-500">
                          Filed by: {c.filedBy?.fullName} ({c.filedBy?.role}) • Type: {c.type}
                        </p>
                        <p className="mt-2 text-sm text-slate-700">{c.description}</p>
                      </div>
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{c.status}</span>
                    </div>
                    {c.status !== 'RESOLVED' && (
                      <button
                        onClick={async () => {
                          await api.patch(`/engagement/complaints/${c.id}`, {
                            status: 'RESOLVED',
                            resolution: 'Resolved by AgriConnect Dispute Desk',
                          });
                          notifyToast('Dispute resolved!');
                          loadAll();
                        }}
                        className="btn-primary mt-3 py-1.5 text-xs"
                      >
                        Mark Resolved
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
