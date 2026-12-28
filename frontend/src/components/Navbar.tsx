import React, { useState } from 'react';
import { Link, useNavigate } from '../router/Router';
import { Sprout, Bell, ShoppingCart, Menu, X, Globe, LogOut, LayoutDashboard, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage, Language } from '../context/LanguageContext';

export const Navbar: React.FC = () => {
  const { user, logout, unreadCount, cartCount, notifications, markAllNotificationsRead } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'FARMER'
      ? '/farmer'
      : user?.role === 'BUYER'
        ? '/buyer'
        : user?.role === 'DELIVERY_MANAGER'
          ? '/delivery'
          : user?.role === 'ADMIN'
            ? '/admin'
            : '/';

  return (
    <header className="sticky top-0 z-40 border-b border-forest-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-600 text-white shadow-sm sm:h-10 sm:w-10">
            <Sprout className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight text-forest-700 sm:text-xl">
              {t('brand')}
            </span>
            <span className="hidden text-[11px] font-medium text-forest-500 sm:block">
              {t('brandSub')}
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-700 lg:flex">
          <Link to="/" className="whitespace-nowrap transition hover:text-forest-600">{t('navHome')}</Link>
          <Link to="/marketplace" className="whitespace-nowrap transition hover:text-forest-600">{t('navMarketplace')}</Link>
          <Link to="/farmers" className="whitespace-nowrap transition hover:text-forest-600">{t('navFarmers')}</Link>
          <Link to="/seasonal-calendar" className="whitespace-nowrap transition hover:text-forest-600">{t('navCalendar')}</Link>
          <Link to="/contact" className="whitespace-nowrap transition hover:text-forest-600">{t('navContact')}</Link>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-cream-50 px-2 py-1.5 text-xs">
            <Globe className="h-3.5 w-3.5 text-forest-600" />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-transparent font-medium text-slate-700 focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          {user ? (
            <>
              {user.role === 'BUYER' && (
                <Link
                  to="/buyer/cart"
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-forest-50 hover:text-forest-700"
                  title={t('shoppingCart')}
                >
                  <ShoppingCart className="h-5 w-5" />
                  {cartCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-harvest-500 px-1 text-[10px] font-bold text-slate-950">
                      {cartCount}
                    </span>
                  )}
                </Link>
              )}

              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-forest-50 hover:text-forest-700"
                  title={t('notifications')}
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-harvest-500 text-[10px] font-bold text-slate-950">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="fixed inset-x-3 top-16 z-50 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-semibold text-slate-900">{t('notifications')}</span>
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-forest-600 hover:underline"
                      >
                        {t('markAllRead')}
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">{t('noNotifications')}</p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`cursor-pointer rounded-xl p-2.5 text-xs transition ${
                              n.isRead ? 'bg-slate-50 text-slate-600' : 'bg-forest-50 text-slate-900'
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 text-slate-600">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/profile"
                className="hidden h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-forest-50 hover:text-forest-700 sm:flex"
                title="Edit Profile"
              >
                <UserCircle className="h-5 w-5" />
              </Link>
              <Link to={dashboardPath} className="btn-primary hidden sm:inline-flex">
                <LayoutDashboard className="h-4 w-4" />
                {t('dashboard')}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-secondary py-2">
                {t('login')}
              </Link>
              <Link to="/register" className="btn-primary py-2">
                {t('register')}
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">{t('navHome')}</Link>
            <Link to="/marketplace" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">{t('navMarketplace')}</Link>
            <Link to="/farmers" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">{t('navFarmers')}</Link>
            <Link to="/seasonal-calendar" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">{t('navCalendar')}</Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">{t('navContact')}</Link>
            {user ? (
              <>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg px-2 py-2 hover:bg-forest-50">
                  Edit Profile
                </Link>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="btn-primary mt-2 min-h-[44px]">
                  {t('dashboard')}
                </Link>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary min-h-[44px] flex-1">{t('login')}</Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary min-h-[44px] flex-1">{t('register')}</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
