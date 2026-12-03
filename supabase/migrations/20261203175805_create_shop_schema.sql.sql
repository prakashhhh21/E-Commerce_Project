/*
# Create profiles, products, orders, order_items tables

1. New Tables
- `profiles` (one per auth user)
  - `id` (uuid, primary key, references auth.users, cascades on delete)
  - `name` (text, not null)
  - `email` (text, not null, unique)
  - `role` (text, not null, 'user' | 'admin', default 'user')
  - `address` (text, nullable)
  - `created_at` (timestamptz, default now())
- `products`
  - `id` (uuid, primary key)
  - `title` (text, not null)
  - `description` (text, not null, default '')
  - `category` (text, not null)
  - `price` (numeric(10,2), not null, must be >= 0)
  - `stock` (integer, not null, must be >= 0)
  - `image_url` (text, not null, default '')
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now(), auto-updated by trigger)
- `orders`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, references auth.users, cascades on delete)
  - `total_amount` (numeric(10,2), not null, must be >= 0)
  - `status` (text, not null, 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled')
  - `shipping_address` (text, not null)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now(), auto-updated by trigger)
- `order_items`
  - `id` (uuid, primary key)
  - `order_id` (uuid, not null, references orders, cascades on delete)
  - `product_id` (uuid, not null, references products, restrict on delete so history is preserved)
  - `product_title` (text, not null) — snapshot of the product title at purchase time
  - `quantity` (integer, not null, must be >= 1)
  - `unit_price` (numeric(10,2), not null, must be >= 0)
- `order_events` (status history for the tracking timeline)
  - `id` (uuid, primary key)
  - `order_id` (uuid, not null, references orders, cascades on delete)
  - `status` (text, not null)
  - `created_at` (timestamptz, default now())

2. Indexes
- `products(category)`, `products(title)` for search/filter
- `orders(user_id)`, `order_items(order_id)`, `order_events(order_id)` for fast lookups

3. Security
- Enable RLS on all four tables plus order_events.
- `profiles`: each authenticated user can read/update their own row; the row is
  created automatically by a trigger whenever a new auth user signs up. Role
  changes are blocked by the `admin` role check (column-level grants prevent
  users from editing their own role directly).
- `products`: public read (catalog is visible to everyone); writes only for
  admins (checked via a SECURITY DEFINER helper `is_admin()` that reads the
  caller's profile).
- `orders` / `order_items` / `order_events`: users can read only their own
  orders (and their items/events); admins can read and update all. Users can
  create orders only for themselves and cancel their own Pending orders.
  Order status changes go through the `place_order` / `update_order_status`
  SECURITY DEFINER functions that validate stock and compute totals server-side.
- Grants: SELECT/INSERT on the columns the app writes, to the roles the
  policies target; `service_role` keeps full access for background jobs.

4. Notes
- `place_order` handles order creation atomically: it locks the product rows,
  verifies stock, decrements stock, computes the total server-side (the client
  cannot set prices), inserts the order + items + first timeline event in one
  transaction. It raises clear SQL exceptions on bad input or low stock.
- `update_order_status` lets admins move an order through the status
  lifecycle and records each change in `order_events` for the tracking view.
- Both functions have stable `search_path` and EXECUTE revoked from PUBLIC/anon
  except where explicitly granted.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  image_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  total_amount numeric(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled')),
  shipping_address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_title text NOT NULL DEFAULT '',
  quantity integer NOT NULL CHECK (quantity >= 1),
  unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0)
);

CREATE TABLE IF NOT EXISTS public.order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_title ON public.products (title);
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order ON public.order_events (order_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Create a profile row whenever a new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_handle_new_user ON auth.users;
CREATE TRIGGER trg_handle_new_user
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- The first user to sign up becomes the admin (so the store has an owner)
CREATE OR REPLACE FUNCTION public.promote_first_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_admins integer;
BEGIN
  SELECT count(*) INTO existing_admins FROM public.profiles WHERE role = 'admin';
  IF existing_admins = 0 THEN
    UPDATE public.profiles SET role = 'admin' WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_promote_first_admin ON public.profiles;
CREATE TRIGGER trg_promote_first_admin
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.promote_first_admin();

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;

-- profiles: read/update own row only (role column is not updatable by users)
GRANT SELECT, UPDATE (name, email, address) ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- products: public catalog, admin-only writes
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE (title, description, category, price, stock, image_url) ON public.products TO authenticated;

DROP POLICY IF EXISTS "Products are publicly readable" ON public.products;
CREATE POLICY "Products are publicly readable"
ON public.products FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can create products" ON public.products;
CREATE POLICY "Admins can create products"
ON public.products FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
ON public.products FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
ON public.products FOR DELETE
TO authenticated
USING (public.is_admin());

-- orders: owner reads own, admin reads all; users create own; users cancel own pending
GRANT SELECT ON public.orders TO authenticated;
GRANT UPDATE (status, shipping_address) ON public.orders TO authenticated;

DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
CREATE POLICY "Users can view own orders"
ON public.orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
CREATE POLICY "Users can create own orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
ON public.orders FOR UPDATE
TO authenticated
USING (public.is_admin() OR (auth.uid() = user_id AND status = 'Pending'))
WITH CHECK (public.is_admin() OR (auth.uid() = user_id AND status = 'Pending'));

DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders"
ON public.orders FOR DELETE
TO authenticated
USING (public.is_admin());

-- order_items: readable through the owning order
GRANT SELECT ON public.order_items TO authenticated;

DROP POLICY IF EXISTS "Users can view own order items" ON public.order_items;
CREATE POLICY "Users can view own order items"
ON public.order_items FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())));

-- order_events: readable through the owning order (tracking timeline)
GRANT SELECT ON public.order_events TO authenticated;

DROP POLICY IF EXISTS "Users can view own order events" ON public.order_events;
CREATE POLICY "Users can view own order events"
ON public.order_events FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())));

-- place_order: atomic order creation (locks products, checks stock, decrements,
-- computes total server-side, writes order + items + first timeline event)
CREATE OR REPLACE FUNCTION public.place_order(p_items json, p_shipping_address text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_item json;
  v_product products%ROWTYPE;
  v_qty integer;
  v_total numeric(10,2) := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to place an order';
  END IF;
  IF p_shipping_address IS NULL OR trim(p_shipping_address) = '' THEN
    RAISE EXCEPTION 'A shipping address is required';
  END IF;
  IF p_items IS NULL OR json_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty';
  END IF;

  INSERT INTO public.orders (user_id, shipping_address, status)
  VALUES (v_user_id, trim(p_shipping_address), 'Pending')
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM json_array_elements(p_items) LOOP
    v_qty := (v_item ->> 'quantity')::integer;
    IF v_qty IS NULL OR v_qty < 1 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT * INTO v_product FROM products
    WHERE id = (v_item ->> 'product_id')::uuid
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found';
    END IF;
    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Not enough stock for "%": % left', v_product.title, v_product.stock;
    END IF;

    UPDATE products SET stock = stock - v_qty WHERE id = v_product.id;

    INSERT INTO order_items (order_id, product_id, product_title, quantity, unit_price)
    VALUES (v_order_id, v_product.id, v_product.title, v_qty, v_product.price);

    v_total := v_total + v_product.price * v_qty;
  END LOOP;

  UPDATE orders SET total_amount = v_total WHERE id = v_order_id;

  INSERT INTO order_events (order_id, status) VALUES (v_order_id, 'Pending');

  RETURN v_order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.place_order(json, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(json, text) TO authenticated;

-- update_order_status: admin-only status transition with timeline entry
CREATE OR REPLACE FUNCTION public.update_order_status(p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can update order status';
  END IF;
  IF p_status NOT IN ('Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled') THEN
    RAISE EXCEPTION 'Invalid status: %', p_status;
  END IF;

  UPDATE orders SET status = p_status WHERE id = p_order_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  INSERT INTO order_events (order_id, status) VALUES (p_order_id, p_status);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.update_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_order_status(uuid, text) TO authenticated;
