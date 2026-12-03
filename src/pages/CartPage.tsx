import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, navigate } from '@/lib/router';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const FREE_SHIPPING_THRESHOLD = 50;
const SHIPPING_FLAT = 9.95;

export function CartPage() {
  const { lines, subtotal, setQuantity, remove, clear } = useCart();
  const { session } = useAuth();
  const { toast } = useToast();
  const [checkingOut, setCheckingOut] = useState(false);

  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT;
  const total = subtotal + shipping;

  const onCheckout = () => {
    if (!session) {
      toast('Please sign in to check out', 'error');
      navigate('/login?redirect=/checkout');
      return;
    }
    setCheckingOut(true);
    navigate('/checkout');
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <ShoppingBag className="h-12 w-12 text-mist-500" />
        <h1 className="font-display text-2xl font-bold text-white">Your cart is empty</h1>
        <p className="text-sm text-mist-400">Browse the catalog and find something you love.</p>
        <Link to="/catalog" className="btn-primary mt-2">
          Start shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-3xl font-bold text-white">Your Cart</h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {lines.map(({ product, quantity }) => (
            <div
              key={product.id}
              className="flex gap-4 rounded-2xl border border-white/[0.06] bg-night-800/60 p-4"
            >
              <img
                src={product.image_url}
                alt={product.title}
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-mint-300">
                      {product.category}
                    </span>
                    <h3 className="truncate text-sm font-semibold text-white">{product.title}</h3>
                    <p className="mt-0.5 text-xs text-mist-400">{formatCurrency(Number(product.price))} each</p>
                  </div>
                  <button
                    onClick={() => remove(product.id)}
                    className="rounded-lg p-1.5 text-mist-400 transition hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Remove ${product.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center rounded-lg border border-white/10">
                    <button
                      onClick={() => setQuantity(product.id, quantity - 1)}
                      className="grid h-8 w-8 place-items-center text-mist-300 hover:text-white"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white">{quantity}</span>
                    <button
                      onClick={() => setQuantity(product.id, Math.min(quantity + 1, product.stock))}
                      className="grid h-8 w-8 place-items-center text-mist-300 hover:text-white disabled:opacity-30"
                      disabled={quantity >= product.stock}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="font-display font-bold text-white">
                    {formatCurrency(Number(product.price) * quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))}
          <button onClick={clear} className="btn-ghost text-red-300 hover:!bg-red-500/10">
            <Trash2 className="h-4 w-4" /> Clear cart
          </button>
        </div>

        <aside className="h-fit rounded-2xl border border-white/[0.06] bg-night-800/60 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-bold text-white">Order Summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-mist-300">
              <dt>Subtotal</dt>
              <dd className="font-medium text-white">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-mist-300">
              <dt>Shipping</dt>
              <dd className="font-medium text-white">
                {shipping === 0 ? <span className="text-mint-400">Free</span> : formatCurrency(shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 font-display text-base font-bold text-white">
              <dt>Total</dt>
              <dd>{formatCurrency(total)}</dd>
            </div>
          </dl>
          {shipping > 0 && (
            <p className="mt-3 rounded-lg bg-mint-500/10 px-3 py-2 text-xs text-mint-300">
              Add {formatCurrency(FREE_SHIPPING_THRESHOLD - subtotal)} more for free shipping.
            </p>
          )}
          <button onClick={onCheckout} disabled={checkingOut} className="btn-primary mt-5 w-full">
            {checkingOut ? 'Loading checkout…' : 'Proceed to checkout'} {!checkingOut && <ArrowRight className="h-4 w-4" />}
          </button>
          {!session && (
            <p className="mt-3 text-center text-xs text-mist-400">
              You will need to sign in to place the order.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
