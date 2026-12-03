import { useState } from 'react';
import {
  AlertTriangle,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
} from 'lucide-react';
import { Link, navigate, useRoute } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import type { Product } from '@/lib/types';

const CATEGORIES = ['All', 'Audio', 'Displays', 'Accessories', 'Home', 'Kitchen', 'Fitness'];

interface NavbarProps {
  products: Product[];
}

export function Navbar({ products }: NavbarProps) {
  const { profile, session, signOut } = useAuth();
  const { count } = useCart();
  const route = useRoute();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdminArea = route.startsWith('/admin');
  const activeCategory = new URLSearchParams(route.split('?')[1] ?? '').get('category');

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    navigate(`/catalog?${params.toString()}`);
    setMobileOpen(false);
  };

  const pickCategory = (category: string) => {
    const params = new URLSearchParams();
    if (category !== 'All') params.set('category', category);
    navigate(`/catalog?${params.toString()}`);
    setMobileOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navLink = (to: string, label: string, icon?: React.ReactNode) => {
    const active = route === to || (to !== '/' && route.startsWith(to));
    return (
      <Link
        to={to}
        onClick={() => setMobileOpen(false)}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
          active ? 'bg-white/10 text-white' : 'text-mist-300 hover:bg-white/5 hover:text-white'
        }`}
      >
        {icon}
        {label}
      </Link>
    );
  };

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        isAdminArea
          ? 'border-white/10 bg-night-950/95'
          : 'border-white/5 bg-night-900/90 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-lg font-display font-bold tracking-tight text-white">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-mint-500 text-night-950">
            <Store className="h-4 w-4" strokeWidth={2.5} />
          </span>
          NOVA
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLink('/catalog', 'Shop')}
          {profile && navLink('/orders', 'My Orders', <Package className="h-4 w-4" />)}
          {profile?.role === 'admin' &&
            navLink('/admin', 'Admin', <LayoutDashboard className="h-4 w-4" />)}
        </nav>

        <form onSubmit={onSearch} className="ml-auto hidden w-full max-w-xs md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder="Search products…"
              className="input py-2 pl-9 text-sm"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1.5 md:ml-2">
          <Link
            to="/cart"
            onClick={() => setMobileOpen(false)}
            className="relative inline-flex items-center justify-center rounded-lg p-2.5 text-mist-200 transition hover:bg-white/5 hover:text-white"
            aria-label={`Cart with ${count} items`}
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-mint-500 px-1 text-[11px] font-bold text-night-950">
                {count}
              </span>
            )}
          </Link>

          {session ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                to="/account"
                className="inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-mist-200 transition hover:bg-white/5 hover:text-white"
              >
                <span className="grid h-7 w-7 place-items-center rounded-full bg-mint-500/15 text-mint-300">
                  {profile?.role === 'admin' ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </span>
                <span className="max-w-24 truncate font-medium">{profile?.name || 'Account'}</span>
              </Link>
              <button onClick={handleSignOut} className="btn-ghost" aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn-primary hidden !py-2 md:inline-flex">
              <LogIn className="h-4 w-4" />
              Sign in
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="btn-ghost md:hidden"
            aria-label="Toggle menu"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              {mobileOpen ? (
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* category strip (desktop) */}
      {!isAdminArea && (
        <div className="hidden border-t border-white/5 lg:block">
          <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 py-1.5 sm:px-6 lg:px-8">
            {CATEGORIES.map((category) => {
              const active =
                (activeCategory ?? 'All') === category ||
                (!activeCategory && category === 'All' && route === '/');
              return (
                <button
                  key={category}
                  onClick={() => pickCategory(category)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-mint-500/15 text-mint-300'
                      : 'text-mist-400 hover:bg-white/5 hover:text-mist-100'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-night-900 p-4 md:hidden">
          <form onSubmit={onSearch} className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="search"
                placeholder="Search products…"
                className="input py-2 pl-9 text-sm"
              />
            </div>
          </form>
          <div className="flex flex-col gap-1">
            {navLink('/catalog', 'Shop')}
            {profile && navLink('/orders', 'My Orders', <Package className="h-4 w-4" />)}
            {profile?.role === 'admin' &&
              navLink('/admin', 'Admin Dashboard', <LayoutDashboard className="h-4 w-4" />)}
            {profile && navLink('/account', 'Account', <User className="h-4 w-4" />)}
            {session ? (
              <button onClick={handleSignOut} className="btn-ghost justify-start">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            ) : (
              <Link to="/login" className="btn-primary mt-1" onClick={() => setMobileOpen(false)}>
                <LogIn className="h-4 w-4" /> Sign in
              </Link>
            )}
          </div>
          {!isAdminArea && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/5 pt-3">
              {CATEGORIES.map((category) => (
                <button key={category} onClick={() => pickCategory(category)} className="btn-ghost !py-1 text-xs">
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {profile?.role === 'admin' && isAdminArea && (
        <div className="flex items-center gap-2 border-t border-white/5 bg-night-950 px-4 py-1.5 text-xs text-ice-300 sm:px-6 lg:px-8">
          <AlertTriangle className="h-3.5 w-3.5" />
          Admin area — changes here affect the live store
        </div>
      )}
    </header>
  );
}

export { CATEGORIES };
