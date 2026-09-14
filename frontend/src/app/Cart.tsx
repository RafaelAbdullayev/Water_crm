import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShoppingCart, Trash2 } from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Confirm, Empty, Field, inputClass, money } from './ui';
import { FALLBACK_IMAGE } from './products';
import { useSettings } from './settings';
import {
  cartCount,
  cartTotal,
  clearCart,
  linePrice,
  removeFromCart,
  setQuantity,
  useCart,
  type CartLine,
} from './cart';

/**
 * Корзина и оформление на одном экране.
 *
 * Заказ на сервере — «один товар и количество», поэтому позиции уходят
 * отдельными заказами: одно нажатие клиента, несколько записей в панели.
 * Если часть заказов не прошла, оставляем в корзине именно их —
 * повторять всё с нуля не нужно.
 */

function Row({ line }: { line: CartLine }) {
  const unit = linePrice(line);
  const wholesale = unit < line.price;
  const minQty = Number(line.wholesale_min_qty || 0);
  const toWholesale =
    Number(line.wholesale_price || 0) > 0 && minQty > 0 ? minQty - line.quantity : 0;

  return (
    <Card className="p-3 flex gap-3 items-center">
      <div className="w-16 h-20 shrink-0 rounded-xl bg-brand-50 overflow-hidden flex items-center justify-center">
        <img
          src={line.image_url || FALLBACK_IMAGE}
          alt=""
          className="w-full h-full object-contain"
          onError={(event) => {
            (event.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink leading-snug">{line.name}</p>
        <p className="text-xs text-ink-muted mt-0.5">
          {money(unit)} за штуку
          {wholesale && <span className="ml-1.5 font-semibold text-emerald-600">оптом</span>}
        </p>
        {/* Подсказка «доберите до опта»: выгодно клиенту и нам */}
        {!wholesale && toWholesale > 0 && (
          <p className="text-[11px] text-emerald-600 mt-0.5">
            ещё {toWholesale} шт — и цена {money(Number(line.wholesale_price))} за штуку
          </p>
        )}

        <div className="flex items-center gap-2 mt-2">
          <button
            type="button"
            aria-label="Меньше"
            onClick={() => setQuantity(line.id, line.quantity - 1)}
            className="w-9 h-9 rounded-lg bg-brand-50 text-brand-700 font-bold text-lg leading-none
                       flex items-center justify-center active:bg-brand-100"
          >
            −
          </button>
          <span className="w-7 text-center font-bold tabular-nums text-ink">{line.quantity}</span>
          <button
            type="button"
            aria-label="Больше"
            onClick={() => setQuantity(line.id, line.quantity + 1)}
            className="w-9 h-9 rounded-lg bg-brand-50 text-brand-700 font-bold text-lg leading-none
                       flex items-center justify-center active:bg-brand-100"
          >
            +
          </button>

          <span className="ml-auto font-bold text-ink">{money(unit * line.quantity)}</span>
        </div>
      </div>

      <button
        type="button"
        aria-label={`Убрать «${line.name}»`}
        onClick={() => removeFromCart(line.id)}
        className="w-9 h-9 shrink-0 self-start rounded-lg text-ink-muted active:text-red-500 flex items-center justify-center"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </Card>
  );
}

function Cart() {
  const lines = useCart();
  const settings = useSettings();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', phone: '', city: 'Сургут', address: '', comment: '' });
  const [sending, setSending] = useState(false);
  const [askingClear, setAskingClear] = useState(false);

  // Данные вошедшего клиента подставляем сами: он их уже указывал
  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (!saved) return;
    try {
      const user = JSON.parse(saved);
      setForm((current) => ({
        ...current,
        name: user.full_name || user.username || current.name,
        phone: user.phone || current.phone,
        address: user.delivery_address || current.address,
      }));
    } catch {
      /* испорченная запись о пользователе не должна ломать оформление */
    }
  }, []);

  const total = cartTotal(lines);
  const count = cartCount(lines);
  const minOrder = Number(settings.min_order_sum || 0);
  const deliveryPrice = Number(settings.delivery_price || 0);
  const freeFrom = Number(settings.free_delivery_from || 0);
  const paysDelivery = deliveryPrice > 0 && !(freeFrom > 0 && total >= freeFrom);
  const toPay = total + (paysDelivery ? deliveryPrice : 0);

  const submit = async () => {
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      toast.error('Заполните имя, телефон и адрес');
      return;
    }
    if (minOrder > 0 && total < minOrder) {
      toast.error(`Минимальный заказ — ${money(minOrder)}`);
      return;
    }

    setSending(true);
    const token = localStorage.getItem('access_token');
    const failed: { line: CartLine; reason: string }[] = [];
    let accepted = 0;

    for (const line of lines) {
      try {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            product_id: line.id,
            customer_name: form.name.trim(),
            customer_phone: form.phone.trim(),
            city: form.city.trim() || 'Сургут',
            delivery_address: form.address.trim(),
            quantity: line.quantity,
            notes: form.comment.trim() || undefined,
          }),
        });

        if (response.ok) {
          accepted += 1;
          removeFromCart(line.id);
        } else {
          const problem = await response.json().catch(() => null);
          failed.push({ line, reason: problem?.detail || `ошибка ${response.status}` });
        }
      } catch {
        failed.push({ line, reason: 'сервер не отвечает' });
      }
    }

    setSending(false);

    if (failed.length === 0) {
      clearCart();
      toast.success('Заказ принят — мы перезвоним для подтверждения');
      navigate('/orders');
      return;
    }

    if (accepted > 0) {
      toast.error(
        `Часть заказа принята. Осталось в корзине: ${failed.map((f) => f.line.name).join(', ')}`,
      );
    } else {
      toast.error(failed[0].reason || 'Не удалось оформить заказ');
    }
  };

  if (count === 0) {
    return (
      <AppShell title="Корзина" back>
        <Empty
          icon={<ShoppingCart className="w-7 h-7" />}
          title="Корзина пуста"
          text="Выберите воду в каталоге — заказ оформляется за минуту."
          action={
            <Link to="/catalog">
              <Button size="lg">В каталог</Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell title="Корзина" subtitle={`${count} шт`} back>
      <div className="px-4 py-4 space-y-3">
        {lines.map((line) => (
          <Row key={line.id} line={line} />
        ))}

        <button
          type="button"
          onClick={() => setAskingClear(true)}
          className="w-full text-sm text-ink-muted py-2 active:text-red-500"
        >
          Очистить корзину
        </button>
      </div>

      <div className="px-4 space-y-3">
        <h2 className="text-base font-bold text-ink">Куда везти</h2>

        <Field label="Ваше имя">
          <input
            className={inputClass}
            value={form.name}
            autoComplete="name"
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Как к вам обращаться"
          />
        </Field>
        <Field label="Телефон">
          <input
            className={inputClass}
            value={form.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            placeholder="+7 900 000-00-00"
          />
        </Field>
        <Field label="Город">
          <input
            className={inputClass}
            value={form.city}
            onChange={(event) => setForm({ ...form, city: event.target.value })}
          />
        </Field>
        <Field label="Адрес доставки" hint="Улица, дом, квартира или офис">
          <input
            className={inputClass}
            value={form.address}
            autoComplete="street-address"
            onChange={(event) => setForm({ ...form, address: event.target.value })}
            placeholder="ул. Быстринская, 17, кв. 5"
          />
        </Field>
        <Field label="Комментарий курьеру" hint="Домофон, этаж, удобное время">
          <input
            className={inputClass}
            value={form.comment}
            onChange={(event) => setForm({ ...form, comment: event.target.value })}
            placeholder="Например: домофон 17, звонить заранее"
          />
        </Field>
      </div>

      <div className="px-4 pt-6 pb-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-sm text-ink-muted">
            <span>Товары</span>
            <span>{money(total)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-ink-muted mt-1">
            <span>Доставка</span>
            <span>{paysDelivery ? money(deliveryPrice) : 'бесплатно'}</span>
          </div>
          {minOrder > 0 && total < minOrder && (
            <p className="text-xs text-amber-600 mt-2">
              Минимальный заказ — {money(minOrder)}. Добавьте ещё на {money(minOrder - total)}.
            </p>
          )}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-line">
            <span className="font-semibold text-ink-soft">Итого</span>
            <span className="text-2xl font-bold text-ink">{money(toPay)}</span>
          </div>

          <Button size="lg" full className="mt-4" onClick={submit} disabled={sending}>
            {sending ? 'Отправляю…' : 'Оформить заказ'}
          </Button>
          <p className="text-xs text-ink-muted text-center mt-3 leading-relaxed">
            Оплата курьеру наличными или картой. Мы перезвоним для подтверждения.
          </p>
        </Card>
      </div>

      <Confirm
        open={askingClear}
        title="Очистить корзину?"
        text="Все набранные товары будут убраны. Оформленные заказы это не затронет."
        confirmLabel="Очистить"
        tone="danger"
        onCancel={() => setAskingClear(false)}
        onConfirm={() => {
          clearCart();
          setAskingClear(false);
        }}
      />
    </AppShell>
  );
}

export default Cart;
