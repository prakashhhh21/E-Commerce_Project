export type UserRole = 'user' | 'admin';

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export const ORDER_FLOW: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  address: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  image_url: string;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string;
  quantity: number;
  unit_price: number;
}

export interface OrderEvent {
  id: string;
  order_id: string;
  status: OrderStatus;
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  total_amount: number;
  status: OrderStatus;
  shipping_address: string;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  order_events?: OrderEvent[];
}

export interface CartLine {
  product: Product;
  quantity: number;
}
