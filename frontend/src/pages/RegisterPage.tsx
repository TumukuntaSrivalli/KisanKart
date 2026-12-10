import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { TELANGANA_DISTRICTS } from '../types';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = (searchParams.get('role') as 'FARMER' | 'BUYER' | 'DELIVERY_MANAGER') || 'BUYER';

  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'FARMER' | 'BUYER' | 'DELIVERY_MANAGER'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Rangareddy');
  const [address, setAddress] = useState('');
  const [farmName, setFarmName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Supermarket');
  const [gstNumber, setGstNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register({
        role,
        fullName,
        email,
        phone,
        password,
        district,
        address,
        farmName,
        businessName,
        businessType,
        gstNumber,
      });
      if (user.role === 'FARMER') navigate('/farmer');
      else if (user.role === 'BUYER') navigate('/buyer');
      else navigate('/delivery');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="card p-8">
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Create Your KisanKart Account</h1>
          <p className="mt-1 text-sm text-slate-500">Join Telangana's direct farm-to-business marketplace.</p>

          <div className="mt-5 grid grid-cols-3 gap-2">
            {(['BUYER', 'FARMER', 'DELIVERY_MANAGER'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  role === r
                    ? 'border-forest-600 bg-forest-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-forest-50'
                }`}
              >
                {r === 'BUYER' ? 'Business Buyer' : r === 'FARMER' ? 'Farmer / FPO' : 'Delivery Partner'}
              </button>
            ))}
          </div>

          {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="+91 98480 00000" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
              </div>
            </div>

            {role === 'FARMER' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Farm / FPO Name</label>
                <input required value={farmName} onChange={(e) => setFarmName(e.target.value)} className="input" placeholder="e.g. Sri Sai Ram Farms" />
              </div>
            )}

            {role === 'BUYER' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Business Name</label>
                  <input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="input" placeholder="e.g. FreshMart Stores" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Business Type</label>
                  <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="input">
                    <option>Supermarket</option>
                    <option>Restaurant</option>
                    <option>Retailer</option>
                    <option>Wholesaler</option>
                    <option>Grocery Store</option>
                    <option>Distributor</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">GST Number (Optional)</label>
                  <input value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} className="input" placeholder="36AABCF1234D1Z5" />
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">District (Telangana)</label>
                <select value={district} onChange={(e) => setDistrict(e.target.value)} className="input">
                  {TELANGANA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Address</label>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} className="input" placeholder="Village/Street, Mandal, City" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Register Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Already registered? <Link to="/login" className="font-semibold text-forest-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
