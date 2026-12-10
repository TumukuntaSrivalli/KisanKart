import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sprout } from 'lucide-react';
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
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="card p-8">
          <div className="flex items-center gap-2 text-forest-700">
            <Sprout className="h-6 w-6" />
            <h1 className="font-display text-2xl font-extrabold">Sign in to KisanKart</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">Access your Farmer, Buyer, Delivery, or Admin dashboard.</p>

          {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs font-semibold text-slate-500">Quick Demo Accounts (Password@123):</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button type="button" onClick={() => quickFill('ramesh.farmer@kisankart.in')} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-forest-50">
                Farmer Demo
              </button>
              <button type="button" onClick={() => quickFill('buyer@freshmart.in')} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-forest-50">
                Buyer Demo
              </button>
              <button type="button" onClick={() => quickFill('delivery@kisankart.in')} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-forest-50">
                Delivery Demo
              </button>
              <button type="button" onClick={() => quickFill('admin@kisankart.in')} className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium hover:bg-forest-50">
                Admin Demo
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600">
            New to KisanKart? <Link to="/register" className="font-semibold text-forest-600 hover:underline">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
