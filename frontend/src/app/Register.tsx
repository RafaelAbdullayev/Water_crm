import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { Button, Field, inputClass } from './ui';
import AuthLayout from './AuthLayout';

/**
 * Регистрация.
 *
 * Спрашиваем только то, без чего нельзя привезти воду: имя, телефон,
 * пароль. Адрес и почта — по желанию, их можно дописать потом в кабинете.
 * Логином служит номер телефона: отдельный придумывать незачем.
 */

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    delivery_address: '',
    password: '',
    repeat: '',
  });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: event.target.value });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.full_name.trim() || !form.phone.trim()) {
      toast.error('Укажите имя и телефон');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Пароль должен быть не короче 6 символов');
      return;
    }
    if (form.password !== form.repeat) {
      toast.error('Пароли не совпадают');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.phone.trim(),
          phone: form.phone.trim(),
          full_name: form.full_name.trim(),
          email: form.email.trim() || undefined,
          delivery_address: form.delivery_address.trim() || undefined,
          password: form.password,
          role: 'user',
        }),
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Не удалось зарегистрироваться');
        return;
      }

      // Сразу входим с теми же данными: заставлять вводить пароль
      // второй раз подряд — лишний шаг.
      const login = await fetch('/api/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: form.phone.trim(), password: form.password }),
      });

      if (login.ok) {
        const data = await login.json();
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        toast.success('Готово! Добро пожаловать');
        navigate('/account');
      } else {
        toast.success('Регистрация прошла — войдите');
        navigate('/login');
      }
    } catch {
      toast.error('Сервер не отвечает. Проверьте связь.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Регистрация"
      subtitle="Займёт меньше минуты. Адрес сохранится — вводить его каждый раз не придётся"
      footer={
        <p className="text-center text-sm text-ink-muted mt-5">
          Уже есть аккаунт?{' '}
          <Link to="/login" className="text-brand-600 font-semibold">
            Войти
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Ваше имя">
          <input
            className={inputClass}
            value={form.full_name}
            onChange={set('full_name')}
            autoComplete="name"
            placeholder="Как к вам обращаться"
          />
        </Field>

        <Field label="Телефон" hint="Он же будет вашим логином">
          <input
            className={inputClass}
            value={form.phone}
            onChange={set('phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+7 900 000-00-00"
          />
        </Field>

        <Field label="Адрес доставки" hint="Не обязательно — можно указать при заказе">
          <input
            className={inputClass}
            value={form.delivery_address}
            onChange={set('delivery_address')}
            autoComplete="street-address"
            placeholder="ул. Быстринская, 17, кв. 5"
          />
        </Field>

        <Field label="Почта" hint="Не обязательно. Пригодится для счетов и документов">
          <input
            className={inputClass}
            value={form.email}
            onChange={set('email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@mail.ru"
          />
        </Field>

        <Field label="Пароль" hint="Не короче 6 символов">
          <div className="relative">
            <input
              className={`${inputClass} pr-12`}
              value={form.password}
              onChange={set('password')}
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Придумайте пароль"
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

        <Field label="Повторите пароль">
          <input
            className={inputClass}
            value={form.repeat}
            onChange={set('repeat')}
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Ещё раз"
          />
        </Field>

        <Button type="submit" size="lg" full disabled={loading}>
          {loading ? 'Создаю…' : 'Создать аккаунт'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default Register;
