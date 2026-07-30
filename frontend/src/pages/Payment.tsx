import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Wallet, Banknote, QrCode, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';

function Payment() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('card');
  const [paymentStatus, setPaymentStatus] = useState<string>('pending');

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    fetch(`http://localhost:8000/api/orders/${orderId}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(r => r.json())
    .then(data => setOrder(data))
    .catch(err => console.error('Ошибка загрузки заказа:', err));
  }, [orderId]);

  const handlePayment = async () => {
    setLoading(true);
    
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/orders/${orderId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ payment_method: paymentMethod })
      });
      
      if (response.ok) {
        setPaymentStatus('success');
        toast.success('✅ Оплата прошла успешно!');
        setTimeout(() => navigate('/'), 3000);
      } else {
        setPaymentStatus('failed');
        toast.error('❌ Ошибка оплаты');
      }
    } catch (error) {
      setPaymentStatus('failed');
      toast.error('❌ Ошибка оплаты');
    } finally {
      setLoading(false);
    }
  };

  const paymentMethods = [
    { id: 'card', icon: CreditCard, label: 'Банковская карта', desc: 'Visa, Mastercard, МИР' },
    { id: 'cash', icon: Wallet, label: 'Наличные', desc: 'При получении' },
    { id: 'qr', icon: QrCode, label: 'QR-код', desc: 'СБП' }
  ];

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">⏳</div>
          <p className="text-gray-500">Загрузка заказа...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-md mx-auto">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Назад
        </button>

        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">💳 Оплата заказа</h2>
          <p className="text-gray-500">Заказ #{order.id}</p>
          
          <div className="border-t border-gray-200 my-4 pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Товар:</span>
              <span className="font-medium">{order.product_name || 'Вода'}</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-500">Количество:</span>
              <span className="font-medium">{order.quantity || 1} шт.</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span className="text-gray-500">Адрес доставки:</span>
              <span className="font-medium">{order.delivery_address}</span>
            </div>
            <div className="flex justify-between text-lg font-bold mt-4 pt-4 border-t border-gray-200">
              <span>Итого:</span>
              <span className="text-blue-600">{order.total_price || 0} ₽</span>
            </div>
          </div>
        </div>

        {paymentStatus === 'success' ? (
          <div className="bg-green-50 rounded-2xl p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-green-700">✅ Оплата успешна!</h3>
            <p className="text-gray-500 mt-2">Спасибо за заказ. Мы свяжемся с вами!</p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600"
            >
              На главную
            </button>
          </div>
        ) : paymentStatus === 'failed' ? (
          <div className="bg-red-50 rounded-2xl p-8 text-center">
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-red-700">❌ Ошибка оплаты</h3>
            <p className="text-gray-500 mt-2">Попробуйте еще раз</p>
            <button
              onClick={() => setPaymentStatus('pending')}
              className="mt-4 bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600"
            >
              Попробовать снова
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="font-semibold text-gray-800 mb-4">Выберите способ оплаты</h3>
              
              <div className="space-y-3">
                {paymentMethods.map((method) => {
                  const Icon = method.icon;
                  const isSelected = paymentMethod === method.id;
                  return (
                    <div
                      key={method.id}
                      onClick={() => setPaymentMethod(method.id)}
                      className={`cursor-pointer rounded-xl p-4 border-2 transition-all ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800">{method.label}</p>
                          <p className="text-sm text-gray-500">{method.desc}</p>
                        </div>
                        {isSelected && <CheckCircle className="w-5 h-5 text-blue-500" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handlePayment}
                disabled={loading}
                className="w-full mt-6 bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {loading ? '⏳ Обработка...' : '💰 Оплатить'}
              </button>
            </div>

            <div className="text-center mt-4">
              <p className="text-xs text-gray-400">
                🔒 Безопасная оплата через защищенное соединение
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Payment;