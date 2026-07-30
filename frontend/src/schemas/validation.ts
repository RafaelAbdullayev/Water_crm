import { z } from 'zod';

/**
 * Схема валидации заказа с использованием Zod
 */
export const orderSchema = z.object({
  product_id: z.number({
    required_error: 'Выберите товар',
    invalid_type_error: 'Неверный формат товара',
  }),
  customer_name: z.string()
    .min(1, 'Имя обязательно')
    .max(100, 'Имя слишком длинное')
    .regex(/^[а-яА-Яa-zA-Z\s-]+$/, 'Имя может содержать только буквы, пробелы и дефисы'),
  customer_phone: z.string()
    .min(5, 'Номер телефона обязателен')
    .max(20, 'Номер телефона слишком длинный')
    .regex(/^[\+\d\s()-]+$/, 'Неверный формат номера телефона'),
  city: z.string()
    .min(1, 'Город обязателен')
    .max(100, 'Название города слишком длинное'),
  delivery_address: z.string()
    .min(1, 'Адрес доставки обязателен')
    .max(500, 'Адрес слишком длинный'),
  quantity: z.number()
    .int('Количество должно быть целым числом')
    .min(1, 'Минимальное количество - 1')
    .max(100, 'Максимальное количество - 100'),
});

export type OrderFormData = z.infer<typeof orderSchema>;