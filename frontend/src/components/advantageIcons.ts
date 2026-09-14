import {
  Droplet,
  Truck,
  Shield,
  Star,
  Clock,
  Users,
  Award,
  Heart,
  ThumbsUp,
  Package,
  Phone,
  Leaf,
  Wallet,
  MapPin,
  Check,
} from 'lucide-react';

/**
 * Иконки для карточек «Наши преимущества».
 *
 * Набор один и тот же в админке и на сайте: администратор выбирает
 * из этого списка, сайт по тому же имени рисует картинку. Список
 * повторяет ALLOWED_ICONS на сервере — если добавляете иконку,
 * добавьте её и там, иначе сервер заменит её на каплю.
 */
export const ADVANTAGE_ICONS = {
  droplet: { icon: Droplet, label: 'Капля' },
  truck: { icon: Truck, label: 'Доставка' },
  shield: { icon: Shield, label: 'Щит' },
  star: { icon: Star, label: 'Звезда' },
  clock: { icon: Clock, label: 'Часы' },
  users: { icon: Users, label: 'Люди' },
  award: { icon: Award, label: 'Награда' },
  heart: { icon: Heart, label: 'Сердце' },
  'thumbs-up': { icon: ThumbsUp, label: 'Палец вверх' },
  package: { icon: Package, label: 'Коробка' },
  phone: { icon: Phone, label: 'Телефон' },
  leaf: { icon: Leaf, label: 'Лист' },
  wallet: { icon: Wallet, label: 'Кошелёк' },
  'map-pin': { icon: MapPin, label: 'Метка на карте' },
  check: { icon: Check, label: 'Галочка' },
} as const;

export type IconName = keyof typeof ADVANTAGE_ICONS;

export const ICON_NAMES = Object.keys(ADVANTAGE_ICONS) as IconName[];

export function iconByName(name: string) {
  return (ADVANTAGE_ICONS as Record<string, { icon: any; label: string }>)[name]?.icon ?? Droplet;
}

/** Цвета перебираются по кругу — карточки остаются разноцветными при любом порядке. */
const COLORS = [
  'text-blue-400',
  'text-green-400',
  'text-purple-400',
  'text-yellow-400',
  'text-orange-400',
  'text-pink-400',
];

export function colorByIndex(index: number) {
  return COLORS[index % COLORS.length];
}

export interface Advantage {
  icon: string;
  title: string;
  desc: string;
}

export const DEFAULT_ADVANTAGES: Advantage[] = [
  { icon: 'droplet', title: 'Кристальная чистота', desc: 'Многоступенчатая система фильтрации' },
  { icon: 'truck', title: 'Быстрая доставка', desc: 'Доставка в день заказа' },
  { icon: 'shield', title: 'Гарантия качества', desc: 'Сертифицированная вода' },
  { icon: 'star', title: 'Лучшие цены', desc: 'Прямые поставки от производителя' },
  { icon: 'clock', title: 'Ежедневно с 09:00 до 21:00', desc: 'Без выходных и перерывов' },
  { icon: 'heart', title: 'Свои люди', desc: 'Помним ваш график и не звоним лишний раз' },
];

/** Разбирает список из настроек. При любой поломке возвращает набор по умолчанию. */
export function parseAdvantages(raw: unknown): Advantage[] {
  if (typeof raw !== 'string' || !raw.trim()) return DEFAULT_ADVANTAGES;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ADVANTAGES;
    return parsed
      .filter((a) => a && typeof a.title === 'string' && a.title.trim())
      .map((a) => ({ icon: String(a.icon || 'droplet'), title: String(a.title), desc: String(a.desc || '') }));
  } catch {
    return DEFAULT_ADVANTAGES;
  }
}
