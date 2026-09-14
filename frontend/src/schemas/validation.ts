import { z } from 'zod';

export const registerSchema = z.object({
  username: z.string().min(3, 'Имя пользователя должно быть минимум 3 символа'),
  phone: z.string().min(10, 'Введите корректный номер телефона'),
  email: z.string().email('Введите корректный email').optional(),
  full_name: z.string().min(2, 'Введите полное имя'),
  company_name: z.string().optional(),
  inn: z.string().optional(),
  delivery_address: z.string().optional(),
  password: z.string().min(6, 'Пароль должен быть минимум 6 символов'),
  role: z.enum(['individual', 'legal']).default('individual'),
});

export const loginSchema = z.object({
  username: z.string().min(1, 'Введите логин или телефон'),
  password: z.string().min(1, 'Введите пароль'),
});

export const orderSchema = z.object({
  product_id: z.number().min(1, 'Выберите товар'),
  customer_name: z.string().min(2, 'Введите ваше имя'),
  customer_phone: z.string().min(10, 'Введите корректный номер телефона'),
  city: z.string().min(2, 'Введите город'),
  delivery_address: z.string().min(5, 'Введите адрес доставки'),
  quantity: z.number().min(1, 'Минимальное количество - 1'),
});