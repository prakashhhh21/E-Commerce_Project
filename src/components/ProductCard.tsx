import { Link } from '@/lib/router';
import type { Product } from '@/lib/types';

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-night-800/60 transition hover:border-white/15 hover:shadow-xl hover:shadow-black/30"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-night-700">
        <img
          src={product.image_url}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-mint-300">
          {product.category}
        </span>
        <h3 className="text-sm font-semibold text-white">{product.title}</h3>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-lg font-bold text-white">${product.price}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              product.stock > 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
            }`}
          >
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </span>
        </div>
      </div>
    </Link>
  );
}
