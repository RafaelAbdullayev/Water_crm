import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User as UserIcon,
  Package,
  Heart,
  Star,
  Settings,
  LogOut,
  ArrowLeft,
  X,
  Pencil,
  KeyRound,
  RefreshCw,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';

type SectionId = 'profile' | 'orders' | 'favorites' | 'reviews' | 'settings';

const sections: { id: SectionId; icon: typeof UserIcon; label: string; emoji: string }[] = [
  { id: 'profile', icon: UserIcon, label: 'Профиль', emoji: '📋' },
  { id: 'orders', icon: Package, label: 'История заказов', emoji: '📦' },
  { id: 'favorites', icon: Heart, label: 'Избранное', emoji: '❤️' },
  { id: 'reviews', icon: Star, label: 'Мои отзывы', emoji: '⭐' },
  { id: 'settings', icon: Settings, label: 'Настройки', emoji: '⚙️' },
];

const api = (path: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('access_token');
  return fetch(`/api/profile${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
};

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`Оценка ${rating} из 5`}>
      {[...Array(5)].map((_, i) => (
        <Star key={i} className={`w-4 h-4 ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
      ))}
    </div>
  );
}

function statusColor(status: string) {
  if (status === 'Доставлен') return 'bg-green-100 text-green-700';
  if (status === 'В пути') return 'bg-yellow-100 text-yellow-700';
  if (status === 'Отменен') return 'bg-red-100 text-red-700';
  return 'bg-blue-100 text-blue-700';
}

function Profile() {
  const navigate = useNavigate();
  const { section } = useParams<{ section?: string }>();

  const active: SectionId = (sections.find((s) => s.id === section)?.id || 'profile') as SectionId;

  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [myReviews, setMyReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: '', phone: '', email: '', delivery_address: '' });
  const [saving, setSaving] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', repeat: '' });

  const [openOrder, setOpenOrder] = useState<any>(null);
  const [editingReview, setEditingReview] = useState<any>(null);

  const load = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      // возвращаемся сюда же после входа
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`, { replace: true });
      return;
    }

    try {
      const [p, o, f, r] = await Promise.all([
        api(''),
        api('/orders'),
        api('/favorites'),
        api('/reviews'),
      ]);

      if (p.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`, { replace: true });
        return;
      }

      if (p.ok) {
        const data = await p.json();
        setProfile(data);
        setEditForm({
          full_name: data.full_name || '',
          phone: data.phone || '',
          email: data.email || '',
          delivery_address: data.delivery_address || '',
        });
      }
      if (o.ok) setOrders(await o.json());
      if (f.ok) setFavorites(await f.json());
      if (r.ok) setMyReviews(await r.json());
    } catch {
      toast.error('❌ Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    load();
  }, [load]);

  // Escape закрывает любое открытое окно кабинета
  useEffect(() => {
    const anyOpen = editing || showPassword || openOrder || editingReview;
    if (!anyOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setEditing(false);
      setShowPassword(false);
      setOpenOrder(null);
      setEditingReview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, showPassword, openOrder, editingReview]);

  const go = (id: SectionId) => navigate(id === 'profile' ? '/profile' : `/profile/${id}`);

  const handleLogout = () => {
    if (!confirm('Вы уверены, что хотите выйти?')) return;
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('👋 Вы вышли из системы');
    navigate('/');
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api('', { method: 'PUT', body: JSON.stringify(editForm) });
      const data = await res.json();
      if (res.ok) {
        toast.success('✅ Профиль обновлён');
        setProfile(data.user);
        // держим localStorage в согласии с сервером, иначе шапка покажет старое имя
        localStorage.setItem('user', JSON.stringify(data.user));
        setEditing(false);
      } else {
        toast.error('❌ ' + (data.detail || 'Не удалось сохранить'));
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.new_password !== passwordForm.repeat) {
      toast.error('❌ Новые пароли не совпадают');
      return;
    }
    setSaving(true);
    try {
      const res = await api('/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: passwordForm.current_password,
          new_password: passwordForm.new_password,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('✅ Пароль изменён');
        setShowPassword(false);
        setPasswordForm({ current_password: '', new_password: '', repeat: '' });
      } else {
        toast.error('❌ ' + (data.detail || 'Не удалось сменить пароль'));
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    } finally {
      setSaving(false);
    }
  };

  const repeatOrder = async (orderId: number) => {
    try {
      const res = await api(`/orders/${orderId}/repeat`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        toast.success('✅ Заказ повторён');
        setOpenOrder(null);
        load();
      } else {
        toast.error('❌ ' + (data.detail || 'Не удалось повторить заказ'));
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    }
  };

  const removeFavorite = async (productId: number) => {
    try {
      const res = await api(`/favorites/${productId}`, { method: 'DELETE' });
      if (res.ok) {
        setFavorites((list) => list.filter((f) => f.product_id !== productId));
        toast.success('Удалено из избранного');
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!confirm('Удалить этот отзыв?')) return;
    try {
      const res = await api(`/reviews/${reviewId}`, { method: 'DELETE' });
      if (res.ok) {
        setMyReviews((list) => list.filter((r) => r.id !== reviewId));
        toast.success('Отзыв удалён');
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    }
  };

  const saveReview = async () => {
    if (!editingReview) return;
    try {
      const res = await api(`/reviews/${editingReview.id}`, {
        method: 'PUT',
        body: JSON.stringify({ rating: editingReview.rating, comment: editingReview.comment }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('✅ Отзыв обновлён');
        setEditingReview(null);
        load();
      } else {
        toast.error('❌ ' + (data.detail || 'Не удалось сохранить'));
      }
    } catch {
      toast.error('❌ Ошибка соединения');
    }
  };

  const saveNotifications = async (patch: Record<string, boolean>) => {
    setProfile((p: any) => ({ ...p, ...patch }));
    try {
      const res = await api('/notifications', { method: 'PUT', body: JSON.stringify(patch) });
      if (res.ok) toast.success('✅ Настройки сохранены');
      else toast.error('❌ Не удалось сохранить настройки');
    } catch {
      toast.error('❌ Ошибка соединения');
    }
  };

  const formatDate = (v?: string) =>
    v ? new Date(v).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

  const formatDateTime = (v?: string) =>
    v
      ? new Date(v).toLocaleString('ru-RU', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        })
      : '—';

  if (loading) {
    return (
      <div className="min-h-screen app-bg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-gray-500">Загрузка кабинета...</p>
        </div>
      </div>
    );
  }

  const initials = (profile?.full_name || profile?.username || 'П').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen app-bg">
      {/* Шапка */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1 min-h-[44px] px-2 -ml-2 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 active:scale-95 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            На главную
          </button>

          <h1 className="font-bold text-gray-800 truncate">Личный кабинет</h1>

          <button
            onClick={() => navigate('/')}
            aria-label="Закрыть"
            className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 lg:flex lg:gap-6">
        {/* Меню разделов: слева на десктопе, вкладками на планшете и мобильном */}
        <nav className="lg:w-64 lg:shrink-0 mb-5 lg:mb-0">
          <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-3 lg:sticky lg:top-24">
            <div className="hidden lg:flex items-center gap-3 px-2 pb-3 mb-2 border-b border-gray-100">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-green-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-gray-800 truncate">{profile?.full_name || 'Пользователь'}</div>
                <div className="text-xs text-gray-500 truncate">{profile?.phone}</div>
              </div>
            </div>

            <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible">
              {sections.map((s) => (
                <button
                  key={s.id}
                  onClick={() => go(s.id)}
                  className={`flex items-center gap-2 min-h-[48px] px-4 rounded-xl whitespace-nowrap font-medium transition shrink-0 lg:w-full ${
                    active === s.id
                      ? 'bg-gradient-to-r from-blue-500 to-green-500 text-white shadow'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <s.icon className="w-5 h-5 shrink-0" />
                  <span className="lg:inline">{s.label}</span>
                </button>
              ))}

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 min-h-[48px] px-4 rounded-xl whitespace-nowrap font-medium text-red-500 hover:bg-red-50 transition shrink-0 lg:w-full"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                Выйти
              </button>
            </div>
          </div>
        </nav>

        {/* Содержимое раздела */}
        <main className="flex-1 min-w-0">
          {/* ===== ПРОФИЛЬ ===== */}
          {active === 'profile' && (
            <div className="space-y-4">
              <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-5 sm:p-6">
                <div className="flex items-center gap-4 mb-5">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-green-500 flex items-center justify-center text-white font-bold text-2xl shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold text-gray-800 truncate">
                      {profile?.full_name || 'Пользователь'}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {profile?.role === 'legal' ? 'Юридическое лицо' : profile?.role === 'admin' ? 'Администратор' : 'Частное лицо'}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-gray-500">Телефон</dt>
                    <dd className="font-medium text-gray-800">{profile?.phone || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Email</dt>
                    <dd className="font-medium text-gray-800 break-all">{profile?.email || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Адрес доставки</dt>
                    <dd className="font-medium text-gray-800">{profile?.delivery_address || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Дата регистрации</dt>
                    <dd className="font-medium text-gray-800">{formatDate(profile?.created_at)}</dd>
                  </div>
                  {profile?.company_name && (
                    <div>
                      <dt className="text-gray-500">Компания</dt>
                      <dd className="font-medium text-gray-800">{profile.company_name}</dd>
                    </div>
                  )}
                  {profile?.balance !== undefined && (
                    <div>
                      <dt className="text-gray-500">Баланс</dt>
                      <dd className="font-bold text-green-600">{profile.balance.toLocaleString()} ₽</dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col sm:flex-row gap-3 mt-6">
                  <button
                    onClick={() => setEditing(true)}
                    className="flex-1 flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 text-white font-semibold shadow hover:shadow-lg active:scale-[0.98] transition"
                  >
                    <Pencil className="w-5 h-5" />
                    Редактировать профиль
                  </button>
                  <button
                    onClick={() => setShowPassword(true)}
                    className="flex-1 flex items-center justify-center gap-2 min-h-[48px] rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 active:scale-[0.98] transition"
                  >
                    <KeyRound className="w-5 h-5" />
                    Сменить пароль
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Заказов', value: orders.length, color: 'text-blue-600' },
                  { label: 'В избранном', value: favorites.length, color: 'text-pink-600' },
                  { label: 'Отзывов', value: myReviews.length, color: 'text-yellow-600' },
                ].map((stat) => (
                  <div key={stat.label} className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-4 text-center">
                    <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
                    <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== ЗАКАЗЫ ===== */}
          {active === 'orders' && (
            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-10 text-center">
                  <Package className="w-14 h-14 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">Заказов пока нет</p>
                  <button
                    onClick={() => navigate('/')}
                    className="mt-4 inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-gradient-to-r from-green-500 to-blue-500 text-white font-semibold shadow active:scale-95 transition"
                  >
                    Заказать воду
                  </button>
                </div>
              ) : (
                orders.map((order) => (
                  <button
                    key={order.id}
                    onClick={() => setOpenOrder(order)}
                    className="w-full text-left card-on-bg rounded-2xl border border-white/60 shadow-sm p-4 sm:p-5 hover:shadow-md active:scale-[0.99] transition"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-800">Заказ #{order.id}</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{formatDateTime(order.created_at)}</p>
                        <p className="text-sm text-gray-600 mt-1 truncate">
                          {order.product_name} × {order.quantity} шт.
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-bold text-blue-600">{order.total_price} ₽</div>
                        <ChevronRight className="w-5 h-5 text-gray-400 ml-auto mt-2" />
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* ===== ИЗБРАННОЕ ===== */}
          {active === 'favorites' && (
            <div className="space-y-3">
              {favorites.length === 0 ? (
                <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-10 text-center">
                  <Heart className="w-14 h-14 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">В избранном пока пусто</p>
                  <p className="text-sm text-gray-500 mt-1">Добавляйте товары кнопкой ❤️ в каталоге</p>
                  <button
                    onClick={() => navigate('/#products')}
                    className="mt-4 inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-gradient-to-r from-green-500 to-blue-500 text-white font-semibold shadow active:scale-95 transition"
                  >
                    Перейти к товарам
                  </button>
                </div>
              ) : (
                favorites.map((item) => (
                  <div
                    key={item.product_id}
                    className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-4 sm:p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-800 truncate">{item.name}</div>
                      <div className="text-sm text-gray-500">
                        {item.volume_liters} л · <span className="font-bold text-blue-600">{item.price} ₽</span>
                      </div>
                      {!item.is_active && (
                        <div className="text-xs text-red-500 mt-1">Товара нет в продаже</div>
                      )}
                    </div>

                    <div className="flex gap-2 shrink-0">
                      {item.is_active && (
                        <button
                          onClick={() => navigate('/#products')}
                          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-green-500 to-blue-500 text-white text-sm font-semibold active:scale-95 transition"
                        >
                          Заказать
                        </button>
                      )}
                      <button
                        onClick={() => removeFavorite(item.product_id)}
                        aria-label="Удалить из избранного"
                        className="flex items-center justify-center w-11 h-11 rounded-xl text-red-500 hover:bg-red-50 active:scale-95 transition"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ===== МОИ ОТЗЫВЫ ===== */}
          {active === 'reviews' && (
            <div className="space-y-3">
              {myReviews.length === 0 ? (
                <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-10 text-center">
                  <Star className="w-14 h-14 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600 font-medium">Вы ещё не оставляли отзывов</p>
                  <button
                    onClick={() => navigate('/reviews')}
                    className="mt-4 inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold shadow active:scale-95 transition"
                  >
                    Оставить отзыв
                  </button>
                </div>
              ) : (
                myReviews.map((review) => (
                  <div key={review.id} className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Stars rating={review.rating} />
                        <p className="text-xs text-gray-400 mt-1">{formatDateTime(review.created_at)}</p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium shrink-0 ${
                          review.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {review.is_approved ? 'Опубликован' : 'На модерации'}
                      </span>
                    </div>

                    {review.comment && <p className="text-gray-700 mt-3">{review.comment}</p>}

                    <div className="flex gap-2 mt-4">
                      {!review.is_approved && (
                        <button
                          onClick={() => setEditingReview({ ...review })}
                          className="min-h-[44px] px-4 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 active:scale-95 transition"
                        >
                          ✏️ Редактировать
                        </button>
                      )}
                      <button
                        onClick={() => deleteReview(review.id)}
                        className="min-h-[44px] px-4 rounded-xl text-red-500 text-sm font-semibold hover:bg-red-50 active:scale-95 transition"
                      >
                        🗑 Удалить
                      </button>
                    </div>

                    {review.is_approved && (
                      <p className="text-xs text-gray-400 mt-2">
                        Опубликованный отзыв изменить нельзя — можно только удалить
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ===== НАСТРОЙКИ ===== */}
          {active === 'settings' && (
            <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-5 sm:p-6">
              <h2 className="text-lg font-bold text-gray-800 mb-1">Уведомления</h2>
              <p className="text-sm text-gray-500 mb-5">Изменения сохраняются сразу</p>

              <div className="space-y-2">
                {[
                  { key: 'notify_sms', label: 'SMS о статусе заказа', hint: 'Придёт сообщение, когда курьер выедет' },
                  { key: 'notify_email', label: 'Email о статусе заказа', hint: 'Дублируем статусы на почту' },
                  { key: 'notify_promo', label: 'Акции и новости', hint: 'Редко и только по делу' },
                ].map((option) => (
                  <label
                    key={option.key}
                    className="flex items-start gap-3 min-h-[56px] p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition"
                  >
                    <input
                      type="checkbox"
                      checked={!!profile?.[option.key]}
                      onChange={(e) => saveNotifications({ [option.key]: e.target.checked })}
                      className="w-5 h-5 mt-0.5 accent-blue-500 shrink-0"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-gray-800">{option.label}</span>
                      <span className="block text-sm text-gray-500">{option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>

              <div className="border-t border-gray-100 mt-6 pt-5">
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full min-h-[48px] rounded-xl border border-red-200 text-red-600 font-semibold hover:bg-red-50 active:scale-[0.98] transition"
                >
                  <LogOut className="w-5 h-5" />
                  Выйти из системы
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ===== МОДАЛКА: РЕДАКТИРОВАНИЕ ПРОФИЛЯ ===== */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
            onClick={() => setEditing(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onSubmit={saveProfile}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-800">Редактирование профиля</h2>
                <button type="button" onClick={() => setEditing(false)} aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { key: 'full_name', label: 'Имя и фамилия', type: 'text', placeholder: 'Иван Иванов' },
                  { key: 'phone', label: 'Телефон', type: 'text', placeholder: '+7 (999) 123-45-67' },
                  { key: 'email', label: 'Email', type: 'email', placeholder: 'example@mail.com' },
                  { key: 'delivery_address', label: 'Адрес доставки', type: 'text', placeholder: 'г. Сургут, ул. Примерная, д. 1' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                    <input
                      type={field.type}
                      inputMode="text"
                      autoCapitalize="none"
                      value={(editForm as any)[field.key]}
                      onChange={(e) => setEditForm({ ...editForm, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full min-h-[44px] border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <button type="submit" disabled={saving}
                  className="flex-1 min-h-[48px] rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 text-white font-semibold shadow hover:shadow-lg disabled:opacity-50 active:scale-[0.98] transition">
                  {saving ? '⏳ Сохранение...' : '💾 Сохранить'}
                </button>
                <button type="button" onClick={() => setEditing(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50 active:scale-[0.98] transition">
                  Отмена
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== МОДАЛКА: СМЕНА ПАРОЛЯ ===== */}
      <AnimatePresence>
        {showPassword && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
            onClick={() => setShowPassword(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onSubmit={savePassword}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-800">Смена пароля</h2>
                <button type="button" onClick={() => setShowPassword(false)} aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { key: 'current_password', label: 'Текущий пароль' },
                  { key: 'new_password', label: 'Новый пароль (минимум 6 символов)' },
                  { key: 'repeat', label: 'Повторите новый пароль' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                    <input
                      type="password"
                      required
                      value={(passwordForm as any)[field.key]}
                      onChange={(e) => setPasswordForm({ ...passwordForm, [field.key]: e.target.value })}
                      className="w-full min-h-[44px] border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>

              <button type="submit" disabled={saving}
                className="w-full min-h-[48px] mt-6 rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 text-white font-semibold shadow hover:shadow-lg disabled:opacity-50 active:scale-[0.98] transition">
                {saving ? '⏳ Сохранение...' : '🔒 Сменить пароль'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== МОДАЛКА: ДЕТАЛИ ЗАКАЗА ===== */}
      <AnimatePresence>
        {openOrder && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
            onClick={() => setOpenOrder(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Заказ #{openOrder.id}</h2>
                  <p className="text-sm text-gray-500">{formatDateTime(openOrder.created_at)}</p>
                </div>
                <button onClick={() => setOpenOrder(null)} aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor(openOrder.status)}`}>
                  {openOrder.status}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                  {openOrder.payment_status}
                </span>
              </div>

              <dl className="space-y-3 text-sm border-t border-gray-100 pt-4">
                {[
                  ['Товар', openOrder.product_name],
                  ['Количество', `${openOrder.quantity} шт.`],
                  ['Адрес доставки', openOrder.delivery_address],
                  ['Получатель', openOrder.customer_name],
                  ['Телефон', openOrder.customer_phone],
                ].map(([label, value]) => (
                  <div key={label as string} className="flex justify-between gap-4">
                    <dt className="text-gray-500 shrink-0">{label}</dt>
                    <dd className="font-medium text-gray-800 text-right">{value || '—'}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex justify-between items-center border-t border-gray-200 mt-4 pt-4">
                <span className="font-bold text-gray-800">Итого</span>
                <span className="text-2xl font-bold text-blue-600">{openOrder.total_price} ₽</span>
              </div>

              <button
                onClick={() => repeatOrder(openOrder.id)}
                className="flex items-center justify-center gap-2 w-full min-h-[48px] mt-5 rounded-xl bg-gradient-to-r from-green-500 to-blue-500 text-white font-semibold shadow hover:shadow-lg active:scale-[0.98] transition"
              >
                <RefreshCw className="w-5 h-5" />
                Повторить заказ
              </button>
              <p className="text-xs text-gray-400 text-center mt-2">
                Создастся новый заказ с теми же позициями по актуальной цене
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== МОДАЛКА: РЕДАКТИРОВАНИЕ ОТЗЫВА ===== */}
      <AnimatePresence>
        {editingReview && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
            onClick={() => setEditingReview(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-gray-800">Редактирование отзыва</h2>
                <button onClick={() => setEditingReview(null)} aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <label className="block text-sm font-medium text-gray-700 mb-2">Оценка</label>
              <div className="flex gap-2 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setEditingReview({ ...editingReview, rating: star })}
                    aria-label={`Оценка ${star}`}
                    className="flex items-center justify-center w-11 h-11 active:scale-90 transition">
                    <Star className={`w-8 h-8 ${star <= editingReview.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                  </button>
                ))}
              </div>

              <label className="block text-sm font-medium text-gray-700 mb-1">Текст отзыва</label>
              <textarea
                value={editingReview.comment || ''}
                onChange={(e) => setEditingReview({ ...editingReview, comment: e.target.value })}
                rows={4}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 resize-none"
              />

              <div className="flex flex-col sm:flex-row gap-3 mt-5">
                <button onClick={saveReview}
                  className="flex-1 min-h-[48px] rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 text-white font-semibold shadow active:scale-[0.98] transition">
                  💾 Сохранить
                </button>
                <button onClick={() => setEditingReview(null)}
                  className="flex-1 min-h-[48px] rounded-xl border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50 active:scale-[0.98] transition">
                  Отмена
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Profile;

