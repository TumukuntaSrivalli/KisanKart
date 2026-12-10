import React from 'react';
import { Link } from '../router/Router';
import { Sprout, Mail, Phone, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-forest-100 bg-forest-900 text-forest-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-harvest-500 text-slate-950">
              <Sprout className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold text-white">KisanKart</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-forest-200">
            AgriConnect — Connecting farmers and business buyers directly across Hyderabad, Telangana, and India with transparent pricing and reliable logistics.
          </p>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">Marketplace</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li><Link to="/marketplace" className="hover:text-white">Explore Products</Link></li>
            <li><Link to="/farmers" className="hover:text-white">Verified Farmers</Link></li>
            <li><Link to="/seasonal-calendar" className="hover:text-white">Seasonal Calendar</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">Company</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li><Link to="/about" className="hover:text-white">About AgriConnect</Link></li>
            <li><Link to="/register?role=FARMER" className="hover:text-white">Join as a Farmer</Link></li>
            <li><Link to="/register?role=BUYER" className="hover:text-white">Register as a Buyer</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact Support</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">Telangana Hub</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-200">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-harvest-400" />
              <span>T-Hub Phase 2, Madhapur, Hyderabad, Telangana 500081</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-harvest-400" />
              <span>+91 40 2345 6789</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-harvest-400" />
              <span>support@kisankart.in</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-forest-800 py-5 text-center text-xs text-forest-300">
        © {new Date().getFullYear()} KisanKart (AgriConnect). Empowering Telangana & Indian Agriculture.
      </div>
    </footer>
  );
};
