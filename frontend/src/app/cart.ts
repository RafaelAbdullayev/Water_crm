import { useEffect, useState } from 'react';

/**
 * Корзина живёт в браузере клиента.
 *
 * На сервере заказ устроен как «один товар и количество», поэтому корзина
 * не отправляется целиком: при оформлении каждая позиция уходит отдельным
 * заказом. Для клиента это незаметно — он собирает всё в одном месте
 * и оформляет одним нажатием.
 *
 * Хранится в localStorage: человек может закрыть приложение и вернуться
 * через час, набранная вода должна остаться на месте.
 */

export type CartLine = {
  id: number;
  name: string;
  price: number;
  volume_liters?: number | null;
  image_url?: string | null;
  quantity: number;
  /** Оптовые условия товара — чтобы корзина считала так же, как сервер */
  wholesale_price?: number | null;
  wholesale_min_qty?: number | null;
};

const KEY = 'water_cart';
const EVENT = 'water-cart-changed';

/** Сколько одинаковых бутылей можно набрать: защита от случайного зажатия «+» */
export const MAX_PER_LINE = 99;

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(data)) return [];
    // Испорченную запись молча выбрасываем: пустая корзина лучше поломки экрана
    return data.filter(
      (line) => line && typeof line.id === 'number' && typeof line.quantity === 'number' && line.quantity > 0,
    );
  } catch {
    return [];
  }
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* переполненное хранилище не должно ронять приложение */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function getCart(): CartLine[] {
  return read();
}

export function addToCart(product: Omit<CartLine, 'quantity'>, quantity = 1) {
  const lines = read();
  const found = lines.find((line) => line.id === product.id);
  if (found) {
    found.quantity = Math.min(MAX_PER_LINE, found.quantity + quantity);
    // цена и картинка могли поменяться с прошлого раза — берём свежие
    found.price = product.price;
    found.name = product.name;
    found.image_url = product.image_url;
    found.volume_liters = product.volume_liters;
    found.wholesale_price = product.wholesale_price;
    found.wholesale_min_qty = product.wholesale_min_qty;
  } else {
    lines.push({ ...product, quantity: Math.min(MAX_PER_LINE, Math.max(1, quantity)) });
  }
  write(lines);
}

export function setQuantity(id: number, quantity: number) {
  const lines = read()
    .map((line) => (line.id === id ? { ...line, quantity: Math.min(MAX_PER_LINE, quantity) } : line))
    .filter((line) => line.quantity > 0);
  write(lines);
}

export function removeFromCart(id: number) {
  write(read().filter((line) => line.id !== id));
}

export function clearCart() {
  write([]);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** Цена строки за штуку: оптовая, если набрано нужное количество */
export function linePrice(line: CartLine): number {
  const wholesale = Number(line.wholesale_price || 0);
  const minQty = Number(line.wholesale_min_qty || 0);
  if (wholesale > 0 && minQty > 0 && line.quantity >= minQty) return wholesale;
  return line.price;
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + linePrice(line) * line.quantity, 0);
}

/** Корзина в React: перерисовывает любой экран, где её показывают */
export function useCart(): CartLine[] {
  const [lines, setLines] = useState<CartLine[]>(read);

  useEffect(() => {
    const refresh = () => setLines(read());
    window.addEventListener(EVENT, refresh);
    // событие storage приходит из других вкладок — там тоже могли что-то менять
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return lines;
}
