import React, { useState } from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Mail, Phone, MapPin, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <h1 className="font-display text-4xl font-extrabold text-slate-900">Contact AgriConnect</h1>
          <p className="mt-3 text-slate-600">
            Have questions about bulk onboarding, farmer verification, or Telangana logistics? Reach out to our team.
          </p>
          <div className="mt-8 space-y-4 text-sm text-slate-700">
            <p className="flex items-center gap-3"><MapPin className="h-5 w-5 text-forest-600" /> T-Hub Phase 2, Madhapur, Hyderabad, Telangana 500081</p>
            <p className="flex items-center gap-3"><Phone className="h-5 w-5 text-forest-600" /> +91 40 2345 6789</p>
            <p className="flex items-center gap-3"><Mail className="h-5 w-5 text-forest-600" /> support@kisankart.in</p>
          </div>
        </div>

        <div className="card p-6 sm:p-8">
          {sent ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-forest-600" />
              <h3 className="mt-3 font-display text-xl font-bold">Message Received</h3>
              <p className="mt-1 text-sm text-slate-600">Our Hyderabad support desk will respond within 24 hours.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
              }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Your Name</label>
                <input required className="input" placeholder="Full Name" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email or Phone</label>
                <input required className="input" placeholder="you@company.in" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Message</label>
                <textarea required rows={4} className="input" placeholder="How can we help?" />
              </div>
              <button type="submit" className="btn-primary w-full">Send Message</button>
            </form>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};
