import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BackClose from '../components/BackClose';

function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    email: '',
    delivery_address: '',
    password: '',
    confirm_password: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirm_password) {
      toast.error('❌ Пароли не совпадают');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('❌ Пароль должен быть минимум 6 символов');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.phone,
          phone: formData.phone,
          full_name: formData.full_name,
          email: formData.email || undefined,
          delivery_address: formData.delivery_address || undefined,
          password: formData.password,
          role: 'user'  // Только частные лица
        })
      });

      if (response.ok) {
        toast.success('✅ Регистрация успешна! Теперь войдите.');
        navigate('/login');
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка регистрации'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 max-h-[90vh] overflow-y-auto">
        <BackClose />
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">💧</div>
          <h1 className="text-2xl font-bold text-gray-800">Регистрация</h1>
          <p className="text-gray-500 text-sm">Создайте аккаунт для заказа воды</p>
          <div className="mt-2 inline-block bg-blue-50 text-blue-600 text-xs px-3 py-1 rounded-full">
            👤 Для частных лиц
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">📱 Телефон или логин *</label>
            <input
              type="text"
              inputMode="text"
              autoCapitalize="none"
              autoCorrect="off"
              required
              value={formData.phone}
              onChange={(e) => setFormData({...formData, phone: e.target.value})}
              className="w-full min-h-[44px] border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="+7 (999) 123-45-67"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">👤 Полное имя *</label>
            <input
              type="text"
              required
              value={formData.full_name}
              onChange={(e) => setFormData({...formData, full_name: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="Иван Иванов"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">📧 Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="example@mail.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">📍 Адрес доставки</label>
            <input
              type="text"
              value={formData.delivery_address}
              onChange={(e) => setFormData({...formData, delivery_address: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="г. Москва, ул. Примерная, д. 1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🔒 Пароль *</label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="Минимум 6 символов"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🔒 Подтвердите пароль *</label>
            <input
              type="password"
              required
              value={formData.confirm_password}
              onChange={(e) => setFormData({...formData, confirm_password: e.target.value})}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 min-h-[44px] focus:ring-2 focus:ring-blue-500"
              placeholder="Повторите пароль"
            />
          </div>

          <div className="bg-yellow-50 p-3 rounded-xl text-xs text-yellow-700">
            ⚠️ Для юридических лиц регистрация производится через администратора.
            Обратитесь в службу поддержки.
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 min-h-[48px] rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? '⏳ Регистрация...' : '📝 Зарегистрироваться'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-gray-500">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="inline-flex items-center min-h-[44px] text-blue-600 font-semibold hover:underline">
            Войти
          </Link>
        </div>

        <div className="mt-3 text-center text-xs text-gray-400">
          🏢 Юрлицам: вход после регистрации администратором
        </div>
      </div>
    </div>
  );
}

export default Register;
