import { useEffect, useState } from 'react';

/**
 * Оформление приложения: тема, оттенок, размер текста, фон главной.
 *
 * Всё хранится на устройстве клиента, а не на сервере: это его личная
 * настройка, у каждого своя. Применяется переменными CSS на <html> —
 * одно изменение перекрашивает всё приложение сразу.
 */

export type ThemeMode = 'auto' | 'light' | 'dark';
export type TextSize = 'normal' | 'large';

export type Appearance = {
  mode: ThemeMode;
  accent: string;
  textSize: TextSize;
  /** Показывать ли фотографию на главном экране */
  heroPhoto: boolean;
};

export const DEFAULT_APPEARANCE: Appearance = {
  mode: 'auto',
  accent: 'sky',
  textSize: 'normal',
  heroPhoto: true,
};

/** Оттенки на выбор. Числа — те же ступени, что у палитры Tailwind. */
export const ACCENTS: Record<string, { label: string; dot: string; ramp: Record<string, string> }> = {
  sky: {
    label: 'Вода',
    dot: '#0284c7',
    ramp: {
      50: '240 249 255', 100: '224 242 254', 200: '186 230 253',
      400: '56 189 248', 500: '14 165 233', 600: '2 132 199', 700: '3 105 161',
    },
  },
  teal: {
    label: 'Морская волна',
    dot: '#0d9488',
    ramp: {
      50: '240 253 250', 100: '204 251 241', 200: '153 246 228',
      400: '45 212 191', 500: '20 184 166', 600: '13 148 136', 700: '15 118 110',
    },
  },
  indigo: {
    label: 'Глубина',
    dot: '#4f46e5',
    ramp: {
      50: '238 242 255', 100: '224 231 255', 200: '199 210 254',
      400: '129 140 248', 500: '99 102 241', 600: '79 70 229', 700: '67 56 202',
    },
  },
  emerald: {
    label: 'Свежесть',
    dot: '#059669',
    ramp: {
      50: '236 253 245', 100: '209 250 229', 200: '167 243 208',
      400: '52 211 153', 500: '16 185 129', 600: '5 150 105', 700: '4 120 87',
    },
  },
  violet: {
    label: 'Сумерки',
    dot: '#7c3aed',
    ramp: {
      50: '245 243 255', 100: '237 233 254', 200: '221 214 254',
      400: '167 139 250', 500: '139 92 246', 600: '124 58 237', 700: '109 40 217',
    },
  },
  amber: {
    label: 'Тепло',
    dot: '#d97706',
    ramp: {
      50: '255 251 235', 100: '254 243 199', 200: '253 230 138',
      400: '251 191 36', 500: '245 158 11', 600: '217 119 6', 700: '180 83 9',
    },
  },
};

const KEY = 'water_appearance';
const EVENT = 'water-appearance-changed';

export function readAppearance(): Appearance {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : {};
    const merged = { ...DEFAULT_APPEARANCE, ...(saved && typeof saved === 'object' ? saved : {}) };
    // Оттенок мог исчезнуть из списка — тогда возвращаемся к обычному
    if (!ACCENTS[merged.accent]) merged.accent = DEFAULT_APPEARANCE.accent;
    return merged;
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

function prefersDark(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Применить оформление к странице */
export function applyAppearance(appearance: Appearance) {
  const root = document.documentElement;

  const dark = appearance.mode === 'dark' || (appearance.mode === 'auto' && prefersDark());
  root.classList.toggle('dark', dark);

  const ramp = (ACCENTS[appearance.accent] || ACCENTS.sky).ramp;
  Object.entries(ramp).forEach(([step, value]) => {
    root.style.setProperty(`--brand-${step}`, value);
  });

  // Крупный текст задаём корневым размером: вся вёрстка в rem,
  // поэтому вместе с текстом подрастают и отступы, и кнопки
  root.style.fontSize = appearance.textSize === 'large' ? '18px' : '';

  // Цвет строки состояния в приложении на телефоне
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0c1421' : '#0284c7');
}

export function saveAppearance(appearance: Appearance) {
  try {
    localStorage.setItem(KEY, JSON.stringify(appearance));
  } catch {
    /* переполненное хранилище не должно ронять настройки */
  }
  applyAppearance(appearance);
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Применить сохранённое оформление как можно раньше.
 * Вызывается до отрисовки, иначе тёмная тема мигнёт белым.
 */
export function bootAppearance() {
  applyAppearance(readAppearance());
  // Класс включает плавные переходы — но только после первой отрисовки,
  // чтобы не анимировать саму загрузку страницы
  requestAnimationFrame(() => document.documentElement.classList.add('theme-ready'));

  // В режиме «как в системе» следим за сменой оформления телефона
  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const react = () => {
      const current = readAppearance();
      if (current.mode === 'auto') applyAppearance(current);
    };
    if (media.addEventListener) media.addEventListener('change', react);
    else if (media.addListener) media.addListener(react);
  }
}

export function useAppearance(): [Appearance, (next: Partial<Appearance>) => void] {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance);

  useEffect(() => {
    const refresh = () => setAppearance(readAppearance());
    window.addEventListener(EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const update = (next: Partial<Appearance>) => {
    const merged = { ...readAppearance(), ...next };
    saveAppearance(merged);
    setAppearance(merged);
  };

  return [appearance, update];
}
