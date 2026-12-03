import { useState } from 'react';
import { ArrowLeft, Minus, Plus, ShieldCheck, ShoppingCart, Truck } from 'lucide-react';
import { Link, navigate } from '@/lib/router';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/lib/types';

interface ProductDetailPageProps {
  products: Product[];
  productId: string;
}

export function ProductDetailPage({ products, productId }: ProductDetailPageProps) {
  const product = products.find((p) => p.id === productId);
  const { add } = useCart();
  const { toast } = useToast();
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="font-display text-xl font-bold text-white">Product not found</p>
        <Link to="/catalog" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to shop
        </Link>
      </div>
    );
  }

  const inStock = product.stock > 0;
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  const onAdd = () => {
    add(product, quantity);
    toast(`Added ${quantity} × ${product.title} to cart`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <button onClick={() => history.back()} className="btn-ghost mb-6 !pl-0 hover:!bg-transparent">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-night-800">
          <img
            src={product.image_url}
            alt={product.title}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>

        <div className="flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wider text-mint-300">
            {product.category}
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">{product.title}</h1>
          <p className="mt-2 font-display text-2xl font-bold text-mint-400">
            {formatCurrency(Number(product.price))}
          </p>

          <p className={`mt-3 text-sm font-medium ${inStock ? 'text-emerald-300' : 'text-red-300'}`}>
            {inStock ? `${product.stock} in stock — ships in 1–2 days` : 'Currently out of stock'}
          </p>

          <p className="mt-6 leading-relaxed text-mist-300">{product.description}</p>

          {inStock && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border border-white/10 bg-night-800">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="grid h-10 w-10 place-items-center text-mist-300 transition hover:text-white disabled:opacity-30"
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-white">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="grid h-10 w-10 place-items-center text-mist-300 transition hover:text-white disabled:opacity-30"
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button onClick={onAdd} className="btn-primary flex-1 sm:flex-none">
                <ShoppingCart className="h-4 w-4" />
                Add to cart — {formatCurrency(Number(product.price) * quantity)}
              </button>
            </div>
          )}

          <div className="mt-8 grid gap-3 border-t border-white/5 pt-6 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-sm text-mist-300">
              <Truck className="h-4 w-4 text-mint-400" /> Free shipping over $50
            </div>
            <div className="flex items-center gap-2.5 text-sm text-mist-300">
              <ShieldCheck className="h-4 w-4 text-mint-400" /> 2-year warranty included
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 font-display text-xl font-bold text-white">More in {product.category}</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <Link
                key={p.id}
                to={`/product/${p.id}`}
                className="group overflow-hidden rounded-2xl border border-white/[0.06] bg-night-800/60 transition hover:border-white/15"
              >
                <img src={p.image_url} alt={p.title} className="aspect-[4/3] w-full object-cover" />
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                  <p className="mt-1 font-display font-bold text-mint-400">{formatCurrency(Number(p.price))}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10">
        <button onClick={() => navigate('/catalog')} className="btn-secondary">
          Continue shopping
        </button>
      </div>
    </div>
  );
}
