import { useState, useEffect, useCallback } from 'react';
import { productsApi } from '../api/client';
import { Product, ProductCreate, ProductUpdate } from '../types';
import toast from 'react-hot-toast';

/**
 * Хук для управления товарами
 * @returns Объект с состоянием товаров и методами управления
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Загрузка списка товаров
   */
  const fetchProducts = useCallback(async (activeOnly = true) => {
    try {
      setLoading(true);
      const response = await productsApi.getAll(activeOnly);
      setProducts(response.data);
      setError(null);
    } catch (err) {
      setError('Ошибка загрузки товаров');
      toast.error('Не удалось загрузить товары');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Создание нового товара
   */
  const createProduct = useCallback(async (data: ProductCreate) => {
    try {
      const response = await productsApi.create(data);
      setProducts(prev => [...prev, response.data]);
      toast.success('Товар успешно создан');
      return response.data;
    } catch (err) {
      toast.error('Ошибка создания товара');
      throw err;
    }
  }, []);

  /**
   * Обновление товара
   */
  const updateProduct = useCallback(async (id: number, data: ProductUpdate) => {
    try {
      const response = await productsApi.update(id, data);
      setProducts(prev => prev.map(p => p.id === id ? response.data : p));
      toast.success('Товар успешно обновлен');
      return response.data;
    } catch (err) {
      toast.error('Ошибка обновления товара');
      throw err;
    }
  }, []);

  /**
   * Удаление товара
   */
  const deleteProduct = useCallback(async (id: number) => {
    try {
      await productsApi.delete(id);
      setProducts(prev => prev.filter(p => p.id !== id));
      toast.success('Товар удален');
    } catch (err) {
      toast.error('Ошибка удаления товара');
      throw err;
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    loading,
    error,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
  };
}