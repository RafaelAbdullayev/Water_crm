import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Field, inputClass } from './ui';
import AuthLayout from './AuthLayout';

/**
 * Вход в приложение.
 *
 * Сервер принимает телефон или логин в поле username — так было и раньше,
 * поэтому подпись у поля общая. Ошибку показываем человеческую,
 * а не код ответа.
 */

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get('next');

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!phone.trim() || !password) {
      toast.error('Введите телефон и пароль');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: phone.trim(), password }),
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Неверный телефон или пароль');
        return;
      }

      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      toast.success('Добро пожаловать!');

      if (nextPath) navigate(nextPath);
      else if (data.user.role === 'admin') navigate('/admin');
      else navigate('/account');
    } catch {
      toast.error('Сервер не отвечает. Проверьте связь.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Вход"
      subtitle="Чтобы видеть заказы и не вводить адрес каждый раз"
      footer={
        <>
          <p className="text-center text-sm text-ink-muted mt-5">
            Нет аккаунта?{' '}
            <Link to="/register" className="text-brand-600 font-semibold">
              Зарегистрироваться
            </Link>
          </p>
          <p className="text-center text-sm text-ink-muted mt-3">
            Можно заказать и без входа — прямо из каталога.
          </p>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Телефон или логин">
          <input
            className={inputClass}
            type="text"
            inputMode="text"
            autoCapitalize="none"
            autoComplete="username"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="+7 900 000-00-00"
          />
        </Field>

        <Field label="Пароль">
          <div className="relative">
            <input
              className={`${inputClass} pr-12`}
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Ваш пароль"
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}
              className="absolute right-1 top-1 w-11 h-[46px] flex items-center justify-center text-ink-muted active:text-ink-soft"
            >
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </Field>

        <Button type="submit" size="lg" full disabled={loading}>
          {loading ? 'Проверяю…' : 'Войти'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default Login;
