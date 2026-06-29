import axios from 'axios';
import { Product, Order, OrderCreate, Statistics } from '../types';

/**
 * Базовый URL API
 */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

/**
 * Клиент API с настройками
 */
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Интерцептор для добавления токена авторизации
 */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const productsApi = {
  /** Получение списка товаров */
  getAll: (activeOnly = true) => api.get<Product[]>('/products', { params: { active_only: activeOnly } }),
  
  /** Получение товара по ID */
  get: (id: number) => api.get<Product>(`/products/${id}`),
  
  /** Создание товара (админ) */
  create: (data: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'is_active'>) =>
    api.post<Product>('/products', data),
  
  /** Обновление товара (админ) */
  update: (id: number, data: Partial<Product>) =>
    api.put<Product>(`/products/${id}`, data),
  
  /** Удаление товара (админ) */
  delete: (id: number) => api.delete(`/products/${id}`),
};

export const ordersApi = {
  /** Получение списка заказов (админ) */
  getAll: (status?: string) => api.get<Order[]>('/orders', { params: { status } }),
  
  /** Создание заказа */
  create: (data: OrderCreate) => api.post<Order>('/orders', data),
  
  /** Обновление статуса заказа (админ) */
  updateStatus: (id: number, status: string) =>
    api.put<Order>(`/orders/${id}`, { status }),
  
  /** Получение статистики (админ) */
  getStatistics: () => api.get<Statistics>('/orders/statistics'),
};

export const authApi = {
  /** Вход в систему */
  login: (username: string, password: string) =>
    api.post<{ access_token: string; token_type: string }>('/auth/token', 
      new URLSearchParams({ username, password }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    ),
  
  /** Получение информации о пользователе */
  getMe: () => api.get('/auth/me'),
};