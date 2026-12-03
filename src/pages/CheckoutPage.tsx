import { useState } from 'react';
import { Lock, PackageCheck } from 'lucide-react';
import { navigate } from '@/lib/router';
import { formatCurrency } from '@/lib/format';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { supabase } from '@/lib/supabase';

export function CheckoutPage() {
  const { lines, subtotal, clear } = useCart();
  const { session, profile } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState(profile?.name ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shipping = subtotal >= 50 ? 0 : 9.95;
  const total = subtotal + shipping;

  if (!session) {
    navigate('/login?redirect=/checkout');
    return null;
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
        <PackageCheck className="h-12 w-12 text-mist-500" />
        <h1 className="font-display text-2xl font-bold text-white">Nothing to check out</h1>
        <p className="text-sm text-mist-400">Your cart is empty.</p>
        <button onClick={() => navigate('/catalog')} className="btn-primary mt-2">
          Browse products
        </button>
      </div>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPlacing(true);
    try {
      const fullAddress = [address, city, zip, country].filter(Boolean).join(', ');
      const { data, error: rpcError } = await supabase.rpc('place_order', {
        p_items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
        p_shipping_address: fullAddress,
      });
      if (rpcError) throw rpcError;
      clear();
      toast('Order placed successfully');
      navigate(`/orders/${data}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not place the order.';
      setError(message);
      toast(message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-3xl font-bold text-white">Checkout</h1>

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/[0.06] bg-night-800/60 p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-white">Contact</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="co-name" className="label">Full name</label>
                <input id="co-name" required value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Ada Lovelace" />
              </div>
              <div>
                <label className="label">Email</label>
                <input value={profile?.email ?? ''} disabled className="input opacity-60" />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.06] bg-night-800/60 p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-white">Shipping details</h2>
            <div className="grid gap-4">
              <div>
                <label htmlFor="co-address" className="label">Street address</label>
                <input id="co-address" required value={address} onChange={(e) => setAddress(e.target.value)} className="input" placeholder="221B Baker Street" />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="co-city" className="label">City</label>
                  <input id="co-city" required value={city} onChange={(e) => setCity(e.target.value)} className="input" placeholder="London" />
                </div>
                <div>
                  <label htmlFor="co-zip" className="label">Postal code</label>
                  <input id="co-zip" required value={zip} onChange={(e) => setZip(e.target.value)} className="input" placeholder="NW1 6XE" />
                </div>
                <div>
                  <label htmlFor="co-country" className="label">Country</label>
                  <input id="co-country" required value={country} onChange={(e) => setCountry(e.target.value)} className="input" placeholder="United Kingdom" />
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-white/[0.06] bg-night-800/60 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-bold text-white">Review</h2>
          <ul className="mt-4 divide-y divide-white/5">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-3 py-3">
                <img src={product.image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{product.title}</p>
                  <p className="text-xs text-mist-400">Qty {quantity}</p>
                </div>
                <span className="text-sm font-semibold text-white">
                  {formatCurrency(Number(product.price) * quantity)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-sm">
            <div className="flex justify-between text-mist-300">
              <dt>Subtotal</dt>
              <dd className="text-white">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-mist-300">
              <dt>Shipping</dt>
              <dd className="text-white">{shipping === 0 ? <span className="text-mint-400">Free</span> : formatCurrency(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 font-display text-base font-bold text-white">
              <dt>Total</dt>
              <dd>{formatCurrency(total)}</dd>
            </div>
          </dl>

          {error && (
            <p className="mt-4 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <button type="submit" disabled={placing} className="btn-primary mt-5 w-full">
            <Lock className="h-4 w-4" />
            {placing ? 'Placing order…' : `Place order — ${formatCurrency(total)}`}
          </button>
          <p className="mt-3 text-center text-xs text-mist-400">
            Stock is verified and your total is computed securely at the moment of purchase.
          </p>
        </aside>
      </form>
    </div>
  );
}
