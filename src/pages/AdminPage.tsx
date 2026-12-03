import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CircleDollarSign,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { statusBadgeClass } from '@/components/OrderTracker';
import { ALL_ORDER_STATUSES, type Order, type Product } from '@/lib/types';
import { useToast } from '@/context/ToastContext';

const IMAGE_PRESETS = [
  'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/1194713/pexels-photo-1194713.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/1029757/pexels-photo-1029757.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/324028/pexels-photo-324028.jpeg?auto=compress&cs=tinysrgb&w=800',
];

interface ProductFormState {
  id: string | null;
  title: string;
  description: string;
  category: string;
  price: string;
  stock: string;
  image_url: string;
}

const EMPTY_FORM: ProductFormState = {
  id: null,
  title: '',
  description: '',
  category: '',
  price: '',
  stock: '0',
  image_url: IMAGE_PRESETS[0],
};

export function AdminPage({
  products,
  onProductsChanged,
}: {
  products: Product[];
  onProductsChanged: () => void;
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<'products' | 'orders'>('products');

  const [search, setSearch] = useState('');
  const [form, setForm] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderSearch, setOrderSearch] = useState('');

  const loadOrders = async () => {
    setOrdersLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*), profiles(email, name)')
      .order('created_at', { ascending: false });
    if (!error) setOrders((data as unknown as Order[]) ?? []);
    setOrdersLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const stats = useMemo(() => {
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.total_amount), 0);
    return {
      products: products.length,
      outOfStock: products.filter((p) => p.stock === 0).length,
      orders: orders.length,
      pending: orders.filter((o) => o.status === 'Pending').length,
      revenue,
    };
  }, [products, orders]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          !search ||
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.category.toLowerCase().includes(search.toLowerCase())
      ),
    [products, search]
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !orderSearch ||
          o.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
          String((o as { profiles?: { email?: string } }).profiles?.email ?? '')
            .toLowerCase()
            .includes(orderSearch.toLowerCase())
      ),
    [orders, orderSearch]
  );

  const validateForm = (): string | null => {
    if (!form) return null;
    if (!form.title.trim()) return 'Title is required.';
    if (!form.category.trim()) return 'Category is required.';
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) return 'Price must be a number of 0 or more.';
    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) return 'Stock must be a whole number of 0 or more.';
    return null;
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const problem = validateForm();
    if (problem) {
      toast(problem, 'error');
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      image_url: form.image_url.trim(),
    };
    const { error } = form.id
      ? await supabase.from('products').update(payload).eq('id', form.id)
      : await supabase.from('products').insert(payload);
    setSaving(false);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(form.id ? 'Product updated' : 'Product created');
    setForm(null);
    onProductsChanged();
  };

  const onDelete = async (product: Product) => {
    if (!window.confirm(`Delete “${product.title}”? This cannot be undone.`)) return;
    const { error } = await supabase.from('products').delete().eq('id', product.id);
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast('Product deleted');
    onProductsChanged();
  };

  const onStatusChange = async (order: Order, status: string) => {
    const { error } = await supabase.rpc('update_order_status', {
      p_order_id: order.id,
      p_status: status,
    });
    if (error) {
      toast(error.message, 'error');
      return;
    }
    toast(`Order marked ${status}`);
    loadOrders();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-white">Admin Dashboard</h1>
      <p className="mt-1 text-sm text-mist-400">Manage the catalog and customer orders.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Products', value: stats.products, icon: Boxes, tone: 'text-ice-300' },
          { label: 'Revenue', value: formatCurrency(stats.revenue), icon: CircleDollarSign, tone: 'text-mint-300' },
          { label: 'Orders', value: stats.orders, icon: ShoppingCart, tone: 'text-violet-300' },
          {
            label: 'Needs attention',
            value: `${stats.pending} pending · ${stats.outOfStock} out`,
            icon: AlertTriangle,
            tone: 'text-amber-300',
          },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card p-4">
            <Icon className={`h-5 w-5 ${tone}`} />
            <p className="mt-2 text-xs font-medium text-mist-400">{label}</p>
            <p className="mt-0.5 truncate font-display text-lg font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex gap-2 border-b border-white/5">
        {(
          [
            ['products', 'Products', <Package className="h-4 w-4" />],
            ['orders', 'Orders', <ShoppingCart className="h-4 w-4" />],
          ] as const
        ).map(([key, label, icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === key
                ? 'border-mint-500 text-white'
                : 'border-transparent text-mist-400 hover:text-white'
            }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {tab === 'products' && (
        <section className="mt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products…"
                className="input py-2 pl-9 text-sm"
              />
            </div>
            <button onClick={() => setForm({ ...EMPTY_FORM })} className="btn-primary">
              <Plus className="h-4 w-4" /> New product
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-night-800/80 text-xs uppercase tracking-wider text-mist-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Stock</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="bg-night-900/40 transition hover:bg-night-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={p.image_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                        <span className="font-medium text-white">{p.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-mist-300">{p.category}</td>
                    <td className="px-4 py-3 font-semibold text-white">{formatCurrency(Number(p.price))}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          p.stock === 0
                            ? 'bg-red-500/15 text-red-300'
                            : p.stock < 8
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() =>
                            setForm({
                              id: p.id,
                              title: p.title,
                              description: p.description,
                              category: p.category,
                              price: String(p.price),
                              stock: String(p.stock),
                              image_url: p.image_url,
                            })
                          }
                          className="rounded-lg p-2 text-mist-300 transition hover:bg-white/10 hover:text-white"
                          aria-label={`Edit ${p.title}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onDelete(p)}
                          className="rounded-lg p-2 text-mist-300 transition hover:bg-red-500/15 hover:text-red-300"
                          aria-label={`Delete ${p.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-mist-400">
                      No products match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'orders' && (
        <section className="mt-6">
          <div className="mb-4">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search by order id or email…"
                className="input py-2 pl-9 text-sm"
              />
            </div>
          </div>

          {ordersLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-night-800/60" />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <p className="py-16 text-center text-mist-400">No orders yet.</p>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs text-mist-400">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="mt-0.5 text-sm text-mist-200">
                        {(order as { profiles?: { name?: string; email?: string } }).profiles?.name} ·{' '}
                        {(order as { profiles?: { email?: string } }).profiles?.email}
                      </p>
                      <p className="mt-0.5 text-xs text-mist-500">{formatDateTime(order.created_at)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadgeClass(order.status)}`}
                      >
                        {order.status}
                      </span>
                      <span className="font-display text-lg font-bold text-white">
                        {formatCurrency(Number(order.total_amount))}
                      </span>
                    </div>
                  </div>

                  {order.order_items && order.order_items.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {order.order_items.map((item) => (
                        <li key={item.id} className="rounded-lg bg-night-700 px-2.5 py-1 text-xs text-mist-200">
                          {item.quantity} × {item.product_title}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 text-xs text-mist-500">
                    Ships to: {order.shipping_address}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/5 pt-4">
                    <span className="text-xs font-semibold text-mist-400">Update status:</span>
                    {ALL_ORDER_STATUSES.filter((s) => s !== order.status).map((s) => (
                      <button
                        key={s}
                        onClick={() => onStatusChange(order, s)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          s === 'Cancelled'
                            ? 'bg-red-500/10 text-red-300 hover:bg-red-500/20'
                            : 'bg-night-700 text-mist-200 hover:bg-night-600 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* product editor modal */}
      {form && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-night-800 p-6 shadow-2xl animate-fade-in">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">
                {form.id ? 'Edit product' : 'New product'}
              </h2>
              <button
                onClick={() => setForm(null)}
                className="rounded-lg p-1.5 text-mist-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={onSave} className="space-y-4">
              <div>
                <label htmlFor="f-title" className="label">Title</label>
                <input
                  id="f-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="f-desc" className="label">Description</label>
                <textarea
                  id="f-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input min-h-20 resize-y"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="f-cat" className="label">Category</label>
                  <input
                    id="f-cat"
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="f-price" className="label">Price (USD)</label>
                  <input
                    id="f-price"
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="f-stock" className="label">Stock</label>
                  <input
                    id="f-stock"
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="f-img" className="label">Image URL</label>
                  <input
                    id="f-img"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    className="input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setForm(null)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving…' : form.id ? 'Save changes' : 'Create product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

