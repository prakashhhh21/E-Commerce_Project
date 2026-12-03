import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import { Navbar, CATEGORIES } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { useRoute } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { CatalogPage } from '@/pages/CatalogPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { AuthPage } from '@/pages/AuthPage';
import { OrdersPage, OrderDetailPage } from '@/pages/OrdersPage';
import { AccountPage } from '@/pages/AccountPage';
import { AdminPage } from '@/pages/AdminPage';
import { Navigate } from '@/components/Navigate';
import type { Product } from '@/lib/types';

const FALLBACK_IMAGES: Record<string, string> = {
  Audio:
    'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=800',
  Displays:
    'https://images.pexels.com/photos/1029757/pexels-photo-1029757.jpeg?auto=compress&cs=tinysrgb&w=800',
  Accessories:
    'https://images.pexels.com/photos/1194713/pexels-photo-1194713.jpeg?auto=compress&cs=tinysrgb&w=800',
  Home: 'https://images.pexels.com/photos/1957478/pexels-photo-1957478.jpeg?auto=compress&cs=tinysrgb&w=800',
  Kitchen:
    'https://images.pexels.com/photos/324028/pexels-photo-324028.jpeg?auto=compress&cs=tinysrgb&w=800',
  Fitness:
    'https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg?auto=compress&cs=tinysrgb&w=800',
};

function HomePage({ products, loading }: { products: Product[]; loading: boolean }) {
  const featured = products.slice(0, 8);
  return (
    <div>
      {/* hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{
            backgroundImage:
              "url('https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?auto=compress&cs=tinysrgb&w=1600')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night-900/60 via-night-900/85 to-night-900" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8 lg:py-32">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-mint-400">
            New season · New gear
          </p>
          <h1 className="mx-auto mt-4 max-w-2xl font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            Tech and essentials for the way you live
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-mist-300">
            Curated audio, workspace, kitchen and fitness picks — with fast shipping, live order
            tracking, and a two-year warranty on everything.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#/catalog" className="btn-primary px-6 py-3 text-base">
              Shop the catalog
            </a>
            <a href="#/orders" className="btn-secondary px-6 py-3 text-base">
              Track an order
            </a>
          </div>
        </div>
      </section>

      {/* category tiles */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-xl font-bold text-white">Shop by category</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.filter((c) => c !== 'All').map((category) => (
            <a
              key={category}
              href={`#/catalog?category=${encodeURIComponent(category)}`}
              className="group rounded-2xl border border-white/[0.06] bg-night-800/60 p-5 text-center transition hover:border-mint-500/40"
            >
              <img
                src={FALLBACK_IMAGES[category]}
                alt=""
                className="mx-auto h-16 w-16 rounded-full object-cover ring-2 ring-white/10 transition group-hover:ring-mint-500/50"
              />
              <p className="mt-3 text-sm font-semibold text-mist-100 group-hover:text-white">
                {category}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* featured products */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="font-display text-xl font-bold text-white">Featured products</h2>
          <a href="#/catalog" className="text-sm font-semibold text-mint-400 hover:text-mint-300">
            View all →
          </a>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-night-800/60" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* trust bar */}
      <section className="border-t border-white/5 bg-night-950/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 text-center sm:grid-cols-3 sm:px-6 lg:px-8">
          {[
            ['Free shipping over $50', 'Fast, tracked delivery on every qualifying order.'],
            ['Secure checkout', 'Stock and totals are verified server-side at purchase time.'],
            ['2-year warranty', 'Coverage and easy returns on the full catalog.'],
          ].map(([title, copy]) => (
            <div key={title}>
              <p className="font-display font-bold text-white">{title}</p>
              <p className="mt-1 text-sm text-mist-400">{copy}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ProductTile({ product }: { product: Product }) {
  return <ProductCard product={product} />;
}

function Shell() {
  const route = useRoute();
  const { loading: authLoading } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (!error) setProducts(data ?? []);
    setProductsLoading(false);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const path = route.split('?')[0];

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-mint-400" />
      </div>
    );
  }

  let page: React.ReactNode;
  if (path === '/' || path === '/catalog') {
    page = path === '/' ? (
      <HomePage products={products} loading={productsLoading} />
    ) : (
      <CatalogPage products={products} loading={productsLoading} />
    );
  } else if (path.startsWith('/product/')) {
    page = <ProductDetailPage products={products} productId={path.slice('/product/'.length)} />;
  } else if (path === '/cart') {
    page = <CartPage />;
  } else if (path === '/checkout') {
    page = <CheckoutPage />;
  } else if (path === '/login' || path === '/signup') {
    page = <AuthPage />;
  } else if (path === '/orders') {
    page = <OrdersPage />;
  } else if (path.startsWith('/orders/')) {
    page = <OrderDetailPage orderId={path.slice('/orders/'.length)} />;
  } else if (path === '/account') {
    page = <AccountPage />;
  } else if (path === '/admin') {
    page = <AdminPage products={products} onProductsChanged={loadProducts} />;
  } else {
    page = <Navigate to="/" />;
  }

  const hideChrome = path === '/login' || path === '/signup';

  return (
    <div className="flex min-h-screen flex-col">
      {!hideChrome && <Navbar products={products} />}
      <main className="flex-1 animate-fade-in">{page}</main>
      {!hideChrome && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <ToastProvider>
          <Shell />
        </ToastProvider>
      </CartProvider>
    </AuthProvider>
  );
}
