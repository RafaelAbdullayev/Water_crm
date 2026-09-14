/**
 * Мелкие блоки, из которых собрана админка.
 *
 * Вынесены отдельно, чтобы Admin.tsx не разрастался, а оформление
 * карточек, бейджей и списков было одинаковым на всех вкладках.
 */

import React from 'react';

export interface Skin {
  dark: boolean;
  card: string;
  text: string;
  muted: string;
  border: string;
  input: string;
}

export function makeSkin(dark: boolean): Skin {
  return {
    dark,
    card: dark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200',
    text: dark ? 'text-white' : 'text-gray-900',
    muted: dark ? 'text-gray-400' : 'text-gray-500',
    border: dark ? 'border-gray-700' : 'border-gray-200',
    input: dark
      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400',
  };
}

type Tone = 'blue' | 'green' | 'yellow' | 'red' | 'purple' | 'gray';

const TONES: Record<Tone, string> = {
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  yellow: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  gray: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
};

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function orderTone(status: string): Tone {
  if (status === 'Доставлен') return 'green';
  if (status === 'В пути') return 'yellow';
  if (status === 'Отменен') return 'red';
  return 'blue';
}

export function paymentTone(status: string): Tone {
  if (status === 'Оплачен') return 'green';
  if (status === 'Ожидает оплаты') return 'yellow';
  return 'red';
}

/** Карточка-обёртка для любого содержимого. */
export function Panel({
  skin,
  className = '',
  children,
}: {
  skin: Skin;
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`${skin.card} rounded-2xl border shadow-sm ${className}`}>{children}</div>;
}

/** Плитка с числом на дашборде. */
export function StatCard({
  skin,
  label,
  value,
  hint,
  icon,
  tint = 'blue',
}: {
  skin: Skin;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ReactNode;
  tint?: Tone;
}) {
  return (
    <Panel skin={skin} className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs sm:text-sm ${skin.muted}`}>{label}</p>
          <p className={`text-xl sm:text-2xl font-bold mt-1 ${skin.text} break-words`}>{value}</p>
          {hint && <div className="mt-2 text-xs">{hint}</div>}
        </div>
        <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${TONES[tint]}`}>
          {icon}
        </div>
      </div>
    </Panel>
  );
}

/**
 * Строка «подпись — значение» для карточек на телефоне.
 * На узком экране таблицы читать невозможно, поэтому каждая запись
 * показывается карточкой, а колонки становятся такими строками.
 */
export function Row({ skin, label, children }: { skin: Skin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <span className={`text-xs shrink-0 ${skin.muted}`}>{label}</span>
      <span className={`text-sm text-right break-words ${skin.text}`}>{children}</span>
    </div>
  );
}

/** Пустой список — с понятным объяснением, а не просто прочерком. */
export function Empty({ skin, children }: { skin: Skin; children: React.ReactNode }) {
  return <div className={`text-center py-10 px-4 text-sm ${skin.muted}`}>{children}</div>;
}

/** Заголовок вкладки с описанием и кнопками справа. */
export function TabHead({
  skin,
  title,
  subtitle,
  children,
}: {
  skin: Skin;
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h2 className={`text-xl sm:text-2xl font-bold ${skin.text}`}>{title}</h2>
        {subtitle && <p className={`text-sm mt-0.5 ${skin.muted}`}>{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Кнопка с гарантированной высотой 44px — минимум для пальца. */
export function Btn({
  tone = 'gray',
  skin,
  onClick,
  children,
  className = '',
  type = 'button',
  disabled,
  title,
}: {
  tone?: 'primary' | 'green' | 'red' | 'yellow' | 'gray';
  skin: Skin;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  title?: string;
}) {
  const styles: Record<string, string> = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm',
    green: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm',
    red: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
    yellow: 'bg-amber-500 hover:bg-amber-600 text-white shadow-sm',
    gray: skin.dark
      ? 'bg-gray-700 hover:bg-gray-600 text-gray-100 border border-gray-600'
      : 'bg-white hover:bg-gray-50 text-gray-700 border border-gray-300',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl text-sm font-medium
        active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed ${styles[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

/** Круглая кнопка-иконка 44x44 — для действий в списках. */
export function IconBtn({
  onClick,
  title,
  children,
  className = '',
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-xl
        hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition ${className}`}
    >
      {children}
    </button>
  );
}

/** Поле ввода с подписью. */
export function Field({
  skin,
  label,
  hint,
  children,
}: {
  skin: Skin;
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className={`block text-xs font-medium mb-1 ${skin.muted}`}>{label}</span>
      {children}
      {hint && <span className={`block text-xs mt-1 ${skin.muted}`}>{hint}</span>}
    </label>
  );
}

export function inputClass(skin: Skin) {
  return `w-full min-h-[44px] px-3 rounded-xl border outline-none
    focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition ${skin.input}`;
}

/**
 * Модальное окно. На телефоне открывается снизу и занимает почти весь
 * экран — так до кнопок дотягивается большой палец; на десктопе это
 * обычное окно по центру.
 */
export function Modal({
  skin,
  title,
  onClose,
  children,
  footer,
}: {
  skin: Skin;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`${skin.card} w-full sm:max-w-lg border shadow-xl
          rounded-t-3xl sm:rounded-2xl max-h-[92vh] sm:max-h-[85vh] flex flex-col`}
      >
        <div className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${skin.border}`}>
          <h3 className={`text-lg font-bold truncate ${skin.text}`}>{title}</h3>
          <IconBtn onClick={onClose} title="Закрыть" className={skin.muted}>
            <span className="text-2xl leading-none">×</span>
          </IconBtn>
        </div>

        <div className="px-5 py-4 overflow-y-auto grow">{children}</div>

        {footer && <div className={`px-5 py-4 border-t ${skin.border} flex flex-wrap gap-2`}>{footer}</div>}
      </div>
    </div>
  );
}
