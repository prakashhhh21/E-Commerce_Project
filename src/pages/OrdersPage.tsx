import { useEffect, useState } from 'react';
import { ChevronRight, Package, PackageX } from 'lucide-react';
import { Link } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { OrderTracker, statusBadgeClass } from '@/components/OrderTracker';
import type { Order } from '@/lib/types';

export function OrdersPage() {
  const { session } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*, order_items(*), order_events(*)')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });
      if (fetchError) setError(fetchError.message);
      else setOrders(data ?? []);
      setLoading(false);
    })();
  }, [session]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-night-800/60" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="text-sm text-red-300">Could not load your orders: {error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-8 font-display text-3xl font-bold text-white">My Orders</h1>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <PackageX className="h-12 w-12 text-mist-500" />
          <p className="font-display text-lg font-semibold text-white">No orders yet</p>
          <p className="max-w-sm text-sm text-mist-400">
            When you place your first order it will show up here with live tracking.
          </p>
          <Link to="/catalog" className="btn-primary mt-2">
            <Package className="h-4 w-4" /> Start shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block rounded-2xl border border-white/[0.06] bg-night-800/60 p-6 transition hover:border-white/15"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-mist-400">
                    Order #{order.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="mt-0.5 text-sm text-mist-300">{formatDateTime(order.created_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadgeClass(order.status)}`}
                  >
                    {order.status}
                  </span>
                  <span className="font-display text-lg font-bold text-white">
                    {formatCurrency(Number(order.total_amount))}
                  </span>
                  <ChevronRight className="h-4 w-4 text-mist-500" />
                </div>
              </div>

              {order.order_items && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {order.order_items.slice(0, 4).map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg bg-night-700 px-2.5 py-1 text-xs text-mist-200"
                    >
                      {item.quantity} × {item.product_title}
                    </span>
                  ))}
                  {(order.order_items?.length ?? 0) > 4 && (
                    <span className="rounded-lg bg-night-700 px-2.5 py-1 text-xs text-mist-400">
                      +{(order.order_items?.length ?? 0) - 4} more
                    </span>
                  )}
                </div>
              )}

              <div className="mt-5">
                <OrderTracker status={order.status} events={order.order_events ?? []} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { session } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('orders')
        .select('*, order_items(*), order_events(*)')
        .eq('id', orderId)
        .maybeSingle();
      if (fetchError) setError(fetchError.message);
      else if (!data) setError('Order not found.');
      else setOrder(data);
      setLoading(false);
    })();
  }, [session, orderId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-2xl bg-night-800/60" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="text-sm text-red-300">{error ?? 'Order not found.'}</p>
        <Link to="/orders" className="btn-secondary mt-4">
          Back to my orders
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/orders" className="btn-ghost mb-6 !pl-0 hover:!bg-transparent">
        ← All orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Order #{order.id.slice(0, 8).toUpperCase()}
          </h1>
          <p className="mt-1 text-sm text-mist-400">Placed {formatDateTime(order.created_at)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusBadgeClass(order.status)}`}
        >
          {order.status}
        </span>
      </div>

      <div className="card mt-8 p-6">
        <h2 className="mb-6 font-display text-lg font-bold text-white">Tracking</h2>
        <OrderTracker status={order.status} events={order.order_events ?? []} />
        {order.order_events && order.order_events.length > 0 && (
          <ul className="mt-8 space-y-2 border-t border-white/5 pt-5">
            {[...order.order_events]
              .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
              .map((event) => (
                <li key={event.id} className="flex items-center justify-between text-sm">
                  <span className="text-mist-300">{event.status}</span>
                  <span className="text-mist-500">{formatDateTime(event.created_at)}</span>
                </li>
              ))}
          </ul>
        )}
      </div>

      <div className="card mt-6 p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-white">Items</h2>
        <ul className="divide-y divide-white/5">
          {order.order_items?.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-3 text-sm">
              <span className="text-mist-200">
                {item.quantity} × {item.product_title}
              </span>
              <span className="font-semibold text-white">
                {formatCurrency(Number(item.unit_price) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
          <span className="font-display font-bold text-white">Total</span>
          <span className="font-display text-xl font-bold text-mint-400">
            {formatCurrency(Number(order.total_amount))}
          </span>
        </div>
      </div>

      <div className="card mt-6 p-6">
        <h2 className="mb-2 font-display text-lg font-bold text-white">Shipping address</h2>
        <p className="text-sm leading-relaxed text-mist-300">{order.shipping_address}</p>
      </div>
    </div>
  );
}
