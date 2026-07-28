import axios from 'axios';
import { Product, Order, OrderCreate, Statistics } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const productsApi = {
  getAll: (activeOnly = true) => api.get<Product[]>('/products', { params: { active_only: activeOnly } }),
  get: (id: number) => api.get<Product>(`/products/${id}`),
  create: (data: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'is_active'>) =>
    api.post<Product>('/products', data),
  update: (id: number, data: Partial<Product>) =>
    api.put<Product>(`/products/${id}`, data),
  delete: (id: number) => api.delete(`/products/${id}`),
};

export const ordersApi = {
  getAll: (status?: string) => api.get<Order[]>('/orders', { params: { status } }),
  create: (data: OrderCreate) => api.post<Order>('/orders', data),
  updateStatus: (id: number, status: string) =>
    api.put<Order>(`/orders/${id}`, { status }),
  getStatistics: () => api.get<Statistics>('/orders/statistics'),
};

export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>('/auth/token', 
      new URLSearchParams({ username, password }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    ),
  getMe: () => api.get('/auth/me'),
};