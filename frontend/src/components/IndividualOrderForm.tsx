import React, { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';

interface IndividualOrderFormProps {
  onClose: () => void;
  onSubmit: (data: any) => void;
}

function IndividualOrderForm({ onClose, onSubmit }: IndividualOrderFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    product: '19l',
    quantity: 1
  });
  const [loading, setLoading] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const products = [
    { id: 1, name: 'Вода 19л', price: 350 },
    { id: 2, name: 'Вода 11л', price: 250 },
    { id: 3, name: 'Вода 5л', price: 150 }
  ];

  const totalPrice = products.find(p => p.id === Number(formData.product))?.price! * formData.quantity;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: Number(formData.product),
          customer_name: formData.name,
          customer_phone: formData.phone,
          delivery_address: formData.address,
          quantity: formData.quantity,
          city: 'Москва'
        })
      });

      if (response.ok) {
        const order = await response.json();
        toast.success('✅ Заказ создан! Переходим к оплате...');
        setShowPayment(true);
        onSubmit(order);
      } else {
        toast.error('❌ Ошибка создания заказа');
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">📝 Оформление заказа</h2>
            <p className="text-sm text-gray-500">Частное лицо</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition">
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ваше имя *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
              placeholder="Иван Иванов"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Номер телефона *</label>
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
              placeholder="+7 (999) 123-45-67"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Адрес доставки *</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
              placeholder="г. Москва, ул. Примерная, д. 1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Выберите воду</label>
            <select
              value={formData.product}
              onChange={(e) => setFormData({...formData, product: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name} - {p.price} ₽</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Количество</label>
            <input
              type="number"
              min="1"
              max="100"
              value={formData.quantity}
              onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-blue-50 p-4 rounded-xl">
            <div className="flex justify-between text-lg font-semibold">
              <span>Итого к оплате:</span>
              <span className="text-blue-600">{totalPrice} ₽</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? '⏳ Обработка...' : '✅ Перейти к оплате'}
          </button>

          <p className="text-center text-xs text-gray-400">
            После оформления с вами свяжется оператор
          </p>
        </form>
      </div>
    </div>
  );
}

export default IndividualOrderForm;