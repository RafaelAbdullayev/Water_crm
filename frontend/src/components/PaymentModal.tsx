import React, { useState } from 'react';
import { CreditCard, Wallet, Banknote, X, QrCode, CheckCircle } from 'lucide-react';

interface PaymentModalProps {
  total: number;
  orderId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function PaymentModal({ total, orderId, onClose, onSuccess }: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'sbp' | 'cash' | 'invoice'>('card');
  const [loading, setLoading] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);

  const paymentMethods = [
    { id: 'card', icon: CreditCard, label: 'Банковская карта', desc: 'Visa, Mastercard, МИР' },
    { id: 'sbp', icon: QrCode, label: 'СБП', desc: 'Быстрые платежи' },
    { id: 'cash', icon: Wallet, label: 'Наличные', desc: 'При получении' },
    { id: 'invoice', icon: Banknote, label: 'Счет на оплату', desc: 'Для юрлиц' },
  ];

  const handlePayment = async () => {
    setLoading(true);
    
    try {
      // Отправляем запрос на создание платежа
      const response = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          amount: total,
          payment_method: paymentMethod,
          description: `Заказ воды №${orderId}`
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        if (paymentMethod === 'card') {
          // Для карты - открываем форму оплаты
          window.open(data.payment_url, '_blank');
          onSuccess();
        } else if (paymentMethod === 'sbp') {
          // Для СБП - показываем QR-код
          setPaymentUrl(data.qr_code);
          setShowQr(true);
        } else if (paymentMethod === 'cash') {
          // Для наличных
          alert('✅ Заказ оформлен! Оплата при получении.');
          onSuccess();
        } else if (paymentMethod === 'invoice') {
          // Для счета
          alert('📄 Счет на оплату отправлен на email');
          onSuccess();
        }
      } else {
        alert('❌ Ошибка при создании платежа. Попробуйте позже.');
      }
    } catch (error) {
      console.error('Ошибка оплаты:', error);
      alert('❌ Ошибка подключения к платежной системе');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">💳 Оплата заказа</h2>
            <p className="text-sm text-gray-500">Сумма: <span className="font-bold text-lg text-blue-600">{total} ₽</span></p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition">
            <X className="w-6 h-6 text-gray-400" />
          </button>
        </div>

        {/* Выбор способа оплаты */}
        {!showQr && !paymentUrl && (
          <>
            <div className="space-y-3 mb-6">
              {paymentMethods.map((method) => {
                const Icon = method.icon;
                const isSelected = paymentMethod === method.id;
                return (
                  <div
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id as any)}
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
              className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
            >
              {loading ? '⏳ Обработка...' : '💰 Оплатить'}
            </button>
          </>
        )}

        {/* QR-код для СБП */}
        {showQr && paymentUrl && (
          <div className="text-center py-4">
            <div className="text-6xl mb-4">📱</div>
            <p className="text-gray-700 font-semibold mb-2">Оплата через СБП</p>
            <p className="text-sm text-gray-500 mb-4">Отсканируйте QR-код в приложении банка</p>
            <div className="bg-gray-100 p-4 rounded-xl inline-block">
              <img 
                src={paymentUrl} 
                alt="QR-код для оплаты" 
                className="w-48 h-48"
              />
            </div>
            <p className="text-xs text-gray-400 mt-4">
              Сумма: {total} ₽
            </p>
            <button
              onClick={onSuccess}
              className="mt-4 w-full bg-green-500 text-white py-3 rounded-xl font-semibold hover:bg-green-600 transition"
            >
              ✅ Оплачено
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentModal;