import React, { useState } from 'react';
import { Link, useNavigate } from '../router/Router';
import { Sprout, Building2, Truck, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'FARMER') navigate('/farmer');
      else if (user.role === 'BUYER') navigate('/buyer');
      else if (user.role === 'DELIVERY_MANAGER') navigate('/delivery');
      else navigate('/admin');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password@123');
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="card grid overflow-hidden lg:grid-cols-2">
          {/* Left Agricultural Visual Panel */}
          <div className="relative hidden flex-col justify-between bg-forest-800 p-10 text-white lg:flex">
            <img
              src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=1000&q=80"
              alt="Fresh harvest from Indian farms"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-900/50 to-forest-900/40" />
            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-harvest-300 backdrop-blur">
                <Sprout className="h-4 w-4" /> KisanKart • AgriConnect
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-snug">
                Direct Farm-to-Business Trade Across Telangana
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-forest-100">
                Sign in to manage crop listings, negotiate bulk prices directly, track 8-stage deliveries, and download GST-ready invoices.
              </p>
            </div>

            <div className="relative z-10 space-y-2.5 text-sm text-forest-100">
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> Verified Farmers & FPO Collectives</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> Live Offer & Counter-Offer Negotiation</p>
              <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-harvest-400" /> English, తెలుగు & हिन्दी Support</p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10">
            <div className="flex items-center gap-2 text-forest-700">
              <Sprout className="h-6 w-6" />
              <h1 className="font-display text-2xl font-extrabold">Sign in to KisanKart</h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">Access your Farmer, Buyer, Delivery, or Admin dashboard.</p>

            {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input min-h-[44px]" placeholder="you@kisankart.in" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input min-h-[44px]" placeholder="••••••••" />
              </div>
              <button type="submit" disabled={loading} className="btn-primary min-h-[44px] w-full">
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-2.5 text-xs font-semibold text-slate-500">1-Click Demo Accounts (Password@123):</p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button type="button" onClick={() => quickFill('ramesh.farmer@kisankart.in')} className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50">
                  <Sprout className="h-4 w-4 text-forest-600" /> Farmer Demo
                </button>
                <button type="button" onClick={() => quickFill('buyer@freshmart.in')} className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50">
                  <Building2 className="h-4 w-4 text-harvest-600" /> Buyer Demo
                </button>
                <button type="button" onClick={() => quickFill('delivery@kisankart.in')} className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50">
                  <Truck className="h-4 w-4 text-forest-600" /> Delivery Demo
                </button>
                <button type="button" onClick={() => quickFill('admin@kisankart.in')} className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-700 transition hover:border-forest-500 hover:bg-forest-50">
                  <ShieldCheck className="h-4 w-4 text-forest-700" /> Admin Demo
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-slate-600">
              New to KisanKart? <Link to="/register" className="font-semibold text-forest-600 hover:underline">Create an account</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
