import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BackClose from '../components/BackClose';

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // куда вернуться после входа (например, в личный кабинет)
  const nextPath = searchParams.get('next');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          username: phone,
          password
        })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        toast.success('✅ Добро пожаловать!');
        
        if (nextPath) {
          navigate(nextPath);
        } else if (data.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/profile');
        }
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Неверный телефон или пароль'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <BackClose />
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">💧</div>
          <h1 className="text-2xl font-bold text-gray-800">Вход в систему</h1>
          <p className="text-gray-500 text-sm">Войдите по номеру телефона</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">📱 Телефон или логин</label>
            <input
              type="text"
              inputMode="text"
              autoCapitalize="none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder=""
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">🔒 Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder=""
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 min-h-[48px] rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? '⏳ Вход...' : '🚀 Войти'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-gray-500">
          Нет аккаунта?{' '}
          <Link to="/register" className="inline-flex items-center min-h-[44px] text-blue-600 font-semibold hover:underline">
            Зарегистрироваться
          </Link>
        </div>

        <div className="mt-3 text-center text-xs text-gray-400">
          🏢 Юрлица: вход после регистрации администратором
        </div>
      </div>
    </div>
  );
}

export default Login;
