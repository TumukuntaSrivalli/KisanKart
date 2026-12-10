import React from 'react';
import { Link } from '../router/Router';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export const HowItWorksPage: React.FC = () => (
  <div className="min-h-screen bg-cream-100">
    <Navbar />
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl font-extrabold text-slate-900">How KisanKart Works</h1>
      <p className="mt-2 text-slate-600">End-to-end B2B agricultural workflow from farm listing to delivery.</p>
      <div className="mt-8 space-y-4">
        {[
          ['1. Register & Verify', 'Farmers register with farm details and land/FPO documents; businesses register with GST/store details.'],
          ['2. List or Post Requirements', 'Farmers list fresh batches with MOQ & grade. Buyers browse or post bulk Purchase Requirements.'],
          ['3. Negotiate Directly', 'Use structured offers & counter-offers to agree on fair bulk pricing with full history.'],
          ['4. Multi-Farmer Checkout & Delivery', 'Place bulk orders across multiple farms, track 8-stage delivery milestones, and download invoices.'],
        ].map(([title, desc]) => (
          <div key={title} className="card p-6">
            <h3 className="font-display text-lg font-bold text-forest-700">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-3">
        <Link to="/marketplace" className="btn-primary">Explore Marketplace</Link>
        <Link to="/register" className="btn-secondary">Create Account</Link>
      </div>
    </div>
    <Footer />
  </div>
);
