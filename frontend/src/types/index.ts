export interface Product {
  id: number;
  name: string;
  volume_liters: number;
  price: number;
  stock_quantity: number;
  image_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ProductCreate {
  name: string;
  volume_liters: number;
  price: number;
  stock_quantity: number;
  image_url?: string;
}

export interface ProductUpdate {
  name?: string;
  volume_liters?: number;
  price?: number;
  stock_quantity?: number;
  image_url?: string;
  is_active?: boolean;
}

export enum OrderStatus {
  NEW = 'Новый',
  IN_TRANSIT = 'В пути',
  DELIVERED = 'Доставлен'
}

export interface Order {
  id: number;
  product_id: number;
  customer_name: string;
  customer_phone: string;
  city: string;
  delivery_address: string;
  quantity: number;
  total_price: number;
  status: OrderStatus;
  created_at: string;
  updated_at?: string;
  product_name?: string;
  product_volume?: number;
}

export interface OrderCreate {
  product_id: number;
  customer_name: string;
  customer_phone: string;
  city: string;
  delivery_address: string;
  quantity: number;
}

export interface Statistics {
  total_revenue: number;
  total_orders: number;
  new_orders: number;
  recent_orders: number;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}