import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList, RotateCcw, LogIn } from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Confirm, Empty, Skeleton, money } from './ui';

/** Мои заказы: история и повтор в одно нажатие */

type MyOrder = {
  id: number;
  product_name: string;
  quantity: number;
  total_price: number;
  delivery_address: string;
  status: string;
  payment_status: string;
  created_at: string;
};

/** Человеческие названия состояний: клиенту не нужны английские слова */
const STATUS: Record<string, { label: string; className: string }> = {
  new: { label: 'Принят', className: 'bg-brand-50 text-brand-700' },
  confirmed: { label: 'Подтверждён', className: 'bg-indigo-50 text-indigo-700' },
  in_delivery: { label: 'В пути', className: 'bg-amber-50 text-amber-700' },
  delivered: { label: 'Доставлен', className: 'bg-emerald-50 text-emerald-700' },
  cancelled: { label: 'Отменён', className: 'bg-surface-2 text-ink-muted' },
};

function statusOf(value: string) {
  const key = (value || '').toLowerCase();
  return STATUS[key] || { label: value || 'В работе', className: 'bg-surface-2 text-ink-soft' };
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}

function Orders() {
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [signedIn, setSignedIn] = useState<boolean>(Boolean(localStorage.getItem('access_token')));
  const [repeating, setRepeating] = useState<number | null>(null);
  // Повтор сразу создаёт заказ, поэтому сначала спрашиваем: промахнуться
  // пальцем легко, а отменять потом — звонить и объясняться
  const [asking, setAsking] = useState<MyOrder | null>(null);

  const load = () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setSignedIn(false);
      setOrders([]);
      return;
    }
    fetch('/api/profile/orders', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (r.status === 401) {
          // срок входа истёк — просим войти заново, а не показываем пустой список
          setSignedIn(false);
          return [];
        }
        return r.ok ? r.json() : [];
      })
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => setOrders([]));
  };

  useEffect(load, []);

  const repeat = async (id: number) => {
    setAsking(null);
    setRepeating(id);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`/api/profile/orders/${id}/repeat`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Не удалось повторить заказ');
        return;
      }
      toast.success('Повторили заказ — мы перезвоним');
      load();
    } catch {
      toast.error('Сервер не отвечает');
    } finally {
      setRepeating(null);
    }
  };

  return (
    <AppShell title="Мои заказы">
      <div className="px-4 py-4 space-y-3">
        {orders === null && (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        )}

        {orders !== null && !signedIn && (
          <Empty
            icon={<LogIn className="w-7 h-7" />}
            title="Войдите, чтобы видеть заказы"
            text="История заказов хранится в вашем кабинете."
            action={
              <Link to="/login">
                <Button size="lg">Войти</Button>
              </Link>
            }
          />
        )}

        {orders !== null && signedIn && orders.length === 0 && (
          <Empty
            icon={<ClipboardList className="w-7 h-7" />}
            title="Заказов пока нет"
            text="Выберите воду в каталоге — заказ оформляется за минуту."
            action={
              <Link to="/">
                <Button size="lg">В каталог</Button>
              </Link>
            }
          />
        )}

        {(orders || []).map((order) => {
          const state = statusOf(order.status);
          return (
            <Card key={order.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{order.product_name}</p>
                  <p className="text-sm text-ink-muted">
                    {order.quantity} шт · {formatDate(order.created_at)}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${state.className}`}>
                  {state.label}
                </span>
              </div>

              <p className="text-sm text-ink-muted mt-2 truncate">{order.delivery_address}</p>

              <div className="flex items-center justify-between mt-3">
                <span className="text-lg font-bold text-ink">{money(order.total_price)}</span>
                <Button tone="soft" onClick={() => setAsking(order)} disabled={repeating === order.id}>
                  <RotateCcw className="w-4 h-4" />
                  {repeating === order.id ? 'Повторяю…' : 'Повторить'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Confirm
        open={Boolean(asking)}
        title="Повторить заказ?"
        text={
          asking ? (
            <>
              Оформим такой же заказ: {asking.product_name}, {asking.quantity} шт на сумму{' '}
              {money(asking.total_price)}. Привезём по адресу: {asking.delivery_address}.
              <br />
              Мы перезвоним для подтверждения.
            </>
          ) : undefined
        }
        confirmLabel="Повторить"
        busy={repeating !== null}
        onCancel={() => setAsking(null)}
        onConfirm={() => asking && repeat(asking.id)}
      />
    </AppShell>
  );
}

export default Orders;
