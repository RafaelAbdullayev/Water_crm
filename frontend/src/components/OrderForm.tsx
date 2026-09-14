import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Product, OrderCreate } from '../types';
import { orderSchema, OrderFormData } from '../schemas/validation';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Loader2 } from 'lucide-react';

interface OrderFormProps {
  products: Product[];
  onSubmit: (data: OrderCreate) => Promise<void>;
  onCancel: () => void;
}

/**
 * Форма оформления заказа
 */
export function OrderForm({ products, onSubmit, onCancel }: OrderFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      quantity: 1,
    },
  });

  const selectedProductId = watch('product_id');
  const selectedProduct = products.find(p => p.id === Number(selectedProductId));

  const productOptions = products.map(p => ({
    value: p.id,
    label: `${p.name} (${p.volume_liters}л) - ${p.price}₽ | В наличии: ${p.stock_quantity}`,
    disabled: p.stock_quantity <= 0,
  }));

  const handleFormSubmit = async (data: OrderFormData) => {
    await onSubmit({
      ...data,
      product_id: Number(data.product_id),
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <Select
        label="Выберите товар"
        options={productOptions}
        error={errors.product_id?.message}
        {...register('product_id', { valueAsNumber: true })}
      />

      {selectedProduct && (
        <div className="p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-gray-600">
            Доступно: <span className="font-semibold">{selectedProduct.stock_quantity} шт.</span>
          </p>
        </div>
      )}

      <Input
        label="Количество"
        type="number"
        min={1}
        max={selectedProduct?.stock_quantity || 100}
        placeholder="Введите количество"
        error={errors.quantity?.message}
        {...register('quantity', { valueAsNumber: true })}
      />

      <Input
        label="Город"
        placeholder="Введите город"
        error={errors.city?.message}
        {...register('city')}
      />

      <Input
        label="Адрес доставки"
        placeholder="Введите адрес доставки"
        error={errors.delivery_address?.message}
        {...register('delivery_address')}
      />

      <Input
        label="Ваше имя"
        placeholder="Введите ваше имя"
        error={errors.customer_name?.message}
        {...register('customer_name')}
      />

      <Input
        label="Телефон"
        type="tel"
        placeholder="+7 (XXX) XXX-XX-XX"
        error={errors.customer_phone?.message}
        {...register('customer_phone')}
      />

      <div className="flex gap-3 pt-4">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="flex-1"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Отправка...
            </>
          ) : (
            'Оформить заказ'
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
        >
          Отмена
        </Button>
      </div>
    </form>
  );
}