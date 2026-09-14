import { useEffect, useState } from 'react';

/**
 * Общедоступные настройки магазина: название, телефоны, условия доставки.
 *
 * Их запрашивает почти каждый экран, поэтому ответ держим в памяти вкладки:
 * иначе при каждом переходе между разделами уходил бы лишний запрос,
 * а шапка на секунду оставалась бы без названия компании.
 */

export type PublicSettings = {
  company_name?: string;
  phone_main?: string;
  phone_extra?: string;
  email?: string;
  address?: string;
  work_hours?: string;
  telegram?: string;
  delivery_price?: string;
  free_delivery_from?: string;
  delivery_time_minutes?: string;
  min_order_sum?: string;
  about_text?: string;
  promo_title?: string;
  promo_text?: string;
  hero_title?: string;
  hero_subtitle?: string;
  hero_image?: string;
};

let cache: PublicSettings | null = null;
let pending: Promise<PublicSettings> | null = null;

export function loadSettings(): Promise<PublicSettings> {
  if (cache) return Promise.resolve(cache);
  if (pending) return pending;

  pending = fetch('/api/admin/settings/public')
    .then((response) => (response.ok ? response.json() : {}))
    .then((data) => {
      cache = data && typeof data === 'object' ? data : {};
      return cache;
    })
    .catch(() => {
      // Без настроек экраны показывают запасные подписи, а не пустоту.
      // Ответ не запоминаем: следующий заход попробует ещё раз.
      pending = null;
      return {};
    }) as Promise<PublicSettings>;

  return pending;
}

export function useSettings(): PublicSettings {
  const [settings, setSettings] = useState<PublicSettings>(cache || {});

  useEffect(() => {
    let alive = true;
    loadSettings().then((data) => {
      if (alive) setSettings(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  return settings;
}

/** Только цифры номера, приведённые к виду 7XXXXXXXXXX */
export function digitsOf(phone?: string): string {
  const only = (phone || '').replace(/\D/g, '');
  return only.startsWith('8') ? `7${only.slice(1)}` : only;
}

/** Телефон в виде, пригодном для ссылки tel: — без пробелов и скобок */
export function telHref(phone?: string): string {
  const digits = digitsOf(phone);
  return digits ? `tel:+${digits}` : 'tel:';
}

/**
 * Мобильный ли номер.
 *
 * Российские мобильные начинаются с 79, всё остальное — городские линии.
 * Предлагать WhatsApp или Telegram на городской номер бессмысленно:
 * человек нажмёт и попадёт в пустоту.
 */
export function isMobile(phone?: string): boolean {
  const digits = digitsOf(phone);
  return digits.length === 11 && digits.startsWith('79');
}

export type Messenger = { key: string; label: string; href: string; color: string };

/** Мессенджеры, доступные для этого номера. Для городского — пусто. */
export function messengersFor(phone?: string, telegram?: string): Messenger[] {
  if (!isMobile(phone)) return [];
  const digits = digitsOf(phone);
  return [
    {
      key: 'telegram',
      label: 'Telegram',
      href: telegram || `https://t.me/+${digits}`,
      color: '#229ED9',
    },
    { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/${digits}`, color: '#25D366' },
    // У Max нет открытой ссылки на переписку по номеру — ведём на сайт,
    // оттуда человек попадёт в приложение
    { key: 'max', label: 'Max', href: 'https://max.ru/', color: '#2D7FF9' },
  ];
}
