import React, { useState } from 'react';
import { Link, useLocation } from '../router/Router';
import { LucideIcon, Menu, X, ArrowLeft, ArrowRight } from 'lucide-react';
import { Navbar } from './Navbar';
import { useLanguage } from '../context/LanguageContext';

export interface SidebarItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  items: SidebarItem[];
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ title, subtitle, items, children }) => {
  const location = useLocation();
  const { t } = useLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeItem = items.find((i) => i.to === location.pathname) || items[0];

  return (
    <div className="min-h-screen bg-cream-100">
      <Navbar />
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-3 py-4 sm:px-6 sm:py-6 lg:flex-row lg:gap-6 lg:px-8">
        <div className="lg:hidden">
          <div className="card flex items-center justify-between p-3">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-forest-700">{title}</p>
              <p className="truncate text-xs text-slate-500">{activeItem?.label} • {subtitle}</p>
            </div>
            <button
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="btn-secondary min-h-[40px] px-3 py-1.5 text-xs"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              {t('menu')}
            </button>
          </div>

          {drawerOpen && (
            <nav className="card mt-2 grid grid-cols-2 gap-1.5 p-2.5 sm:grid-cols-3">
              {items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-forest-600 text-white shadow-sm'
                        : 'bg-cream-50 text-slate-700 hover:bg-forest-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="card sticky top-20 p-3">
            <div className="mb-3 border-b border-slate-100 px-3 pb-3">
              <p className="font-display text-sm font-bold text-forest-700">{title}</p>
              {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
            </div>
            <nav className="flex flex-col gap-1">
              {items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-forest-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-forest-50 hover:text-forest-700'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
              title="Go Back"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => window.history.forward()}
              className="btn-secondary min-h-[34px] px-2.5 py-1 text-xs"
              title="Go Forward"
            >
              Forward <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};
