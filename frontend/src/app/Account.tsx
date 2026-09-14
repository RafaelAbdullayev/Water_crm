import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  ChevronRight,
  FileText,
  Star,
  Settings,
  UserPlus,
  ClipboardList,
  MessageSquare,
} from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Empty } from './ui';

/** Кабинет: кто вошёл, ссылки на разделы и выход */

type Me = {
  username?: string;
  full_name?: string;
  phone?: string;
  role?: string;
  balance?: number;
};

const LINKS = [
  { to: '/orders', label: 'Список заказов', icon: ClipboardList },
  { to: '/profile', label: 'Мои данные', icon: Settings },
  { to: '/profile/invoices', label: 'Счета и документы', icon: FileText },
  { to: '/profile/reviews', label: 'Мои отзывы', icon: Star },
  { to: '/feedback', label: 'Обратная связь', icon: MessageSquare },
];

function Account() {
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem('access_token')));

  useEffect(() => {
    if (!signedIn) return;
    const saved = localStorage.getItem('user');
    if (saved) {
      try {
        setMe(JSON.parse(saved));
      } catch {
        /* испорченная запись — покажем данные с сервера */
      }
    }

    const token = localStorage.getItem('access_token');
    fetch('/api/profile', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (r.status === 401) {
          // Срок входа истёк: убираем остатки, иначе кабинет показывает
          // данные человека, который уже не вошёл
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          setSignedIn(false);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((data) => data && setMe(data))
      .catch(() => {
        /* оставляем то, что сохранено на устройстве */
      });
  }, [signedIn]);

  const signOut = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setSignedIn(false);
    setMe(null);
    navigate('/');
  };

  if (!signedIn) {
    return (
      <AppShell title="Кабинет">
        <Empty
          icon={<User className="w-7 h-7" />}
          title="Вы не вошли"
          text="Войдите, чтобы видеть свои заказы, повторять их одним нажатием и не вводить адрес каждый раз."
          action={
            <div className="flex flex-col gap-2 w-full max-w-xs">
              <Link to="/login">
                <Button size="lg" full>Войти</Button>
              </Link>
              <Link to="/register">
                <Button size="lg" tone="soft" full>
                  <UserPlus className="w-4 h-4" />
                  Зарегистрироваться
                </Button>
              </Link>
            </div>
          }
        />
      </AppShell>
    );
  }

  const name = me?.full_name || me?.username || 'Клиент';

  return (
    <AppShell title="Кабинет">
      <div className="px-4 py-4 space-y-3">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-brand-100 text-brand-700 flex items-center justify-center text-xl font-bold shrink-0">
            {name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-ink truncate">{name}</p>
            {me?.phone && <p className="text-sm text-ink-muted truncate">{me.phone}</p>}
            {me?.role === 'legal' && (
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                Юридическое лицо
              </span>
            )}
          </div>
        </Card>

        <Card className="divide-y divide-line/70 overflow-hidden">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 px-4 min-h-[56px] active:bg-surface-2"
            >
              <Icon className="w-5 h-5 text-ink-muted shrink-0" />
              <span className="flex-1 text-ink-soft">{label}</span>
              <ChevronRight className="w-4 h-4 text-ink-muted" />
            </Link>
          ))}
        </Card>

        <Button tone="danger" size="lg" full onClick={signOut}>
          <LogOut className="w-4 h-4" />
          Выйти
        </Button>
      </div>
    </AppShell>
  );
}

export default Account;
