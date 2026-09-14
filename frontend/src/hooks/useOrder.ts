import { useState, useCallback } from 'react';
import { ordersApi } from '../api/client';
import { Order, OrderCreate, OrderStatus } from '../types';
import toast from 'react-hot-toast';

/**
 * Хук для управления заказами
 */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  /**
   * Загрузка списка заказов
   */
  const fetchOrders = useCallback(async (status?: OrderStatus) => {
    try {
      setLoading(true);
      const response = await ordersApi.getAll(status);
      setOrders(response.data);
    } catch (err) {
      toast.error('Ошибка загрузки заказов');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Создание заказа
   */
  const createOrder = useCallback(async (data: OrderCreate) => {
    try {
      const response = await ordersApi.create(data);
      toast.success('Заказ успешно создан!');
      return response.data;
    } catch (err) {
      toast.error('Ошибка создания заказа');
      throw err;
    }
  }, []);

  /**
   * Обновление статуса заказа
   */
  const updateOrderStatus = useCallback(async (id: number, status: OrderStatus) => {
    try {
      const response = await ordersApi.updateStatus(id, status);
      setOrders(prev => prev.map(o => o.id === id ? response.data : o));
      toast.success('Статус заказа обновлен');
      return response.data;
    } catch (err) {
      toast.error('Ошибка обновления статуса');
      throw err;
    }
  }, []);

  return {
    orders,
    loading,
    fetchOrders,
    createOrder,
    updateOrderStatus,
  };
}