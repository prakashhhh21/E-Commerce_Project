import { useMemo } from 'react';
import { PackageSearch } from 'lucide-react';
import { useRoute } from '@/lib/router';
import { ProductCard } from '@/components/ProductCard';
import { CATEGORIES } from '@/components/Navbar';
import { navigate } from '@/lib/router';
import type { Product } from '@/lib/types';

interface CatalogPageProps {
  products: Product[];
  loading: boolean;
}

export function CatalogPage({ products, loading }: CatalogPageProps) {
  const route = useRoute();
  const params = new URLSearchParams(route.split('?')[1] ?? '');
  const search = (params.get('q') ?? '').toLowerCase();
  const category = params.get('category') ?? 'All';

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        const matchesCategory = category === 'All' || p.category === category;
        const matchesSearch =
          !search ||
          p.title.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search);
        return matchesCategory && matchesSearch;
      }),
    [products, search, category]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-night-800/60" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            {category !== 'All' ? category : search ? `Results for “${search}”` : 'All Products'}
          </h1>
          <p className="mt-1 text-sm text-mist-400">
            {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 lg:hidden">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() =>
                navigate(`/catalog?${c === 'All' ? '' : `category=${encodeURIComponent(c)}`}`)
              }
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                c === category
                  ? 'bg-mint-500/15 text-mint-300'
                  : 'bg-night-800 text-mist-400 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-24 text-center">
          <PackageSearch className="h-12 w-12 text-mist-500" />
          <p className="font-display text-lg font-semibold text-white">No products found</p>
          <p className="max-w-sm text-sm text-mist-400">
            Try a different search term or browse another category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
