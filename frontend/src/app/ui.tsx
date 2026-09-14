import React from 'react';

/**
 * Кирпичики клиентского приложения.
 *
 * Ни одного жёстко заданного цвета: всё берётся из переменных темы
 * (brand, surface, ink, line). Поэтому переключатель светлой и тёмной
 * темы и выбор оттенка в настройках работают сразу везде.
 *
 * Всё нажимаемое не ниже 44 пикселей: пальцем в мелкое не попасть.
 */

export const TAP = 'min-h-[44px]';

/** Фирменный градиент: шапка, боковое меню, крупные кнопки */
export const BRAND_GRADIENT = 'bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700';

export function Card({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`theme-fade bg-surface rounded-2xl border border-line/70
                  shadow-[0_2px_14px_rgb(var(--brand-700)/0.07)]
                  ${onClick ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  tone = 'primary',
  size = 'md',
  full = false,
  disabled = false,
  type = 'button',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'primary' | 'soft' | 'ghost' | 'danger' | 'white' | 'outline';
  size?: 'md' | 'lg';
  full?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  const tones = {
    primary: 'bg-brand-600 text-white active:bg-brand-700 shadow-sm shadow-brand-600/25',
    soft: 'bg-brand-50 text-brand-700 active:bg-brand-100',
    ghost: 'bg-transparent text-ink-soft active:bg-surface-2',
    danger: 'bg-red-500/10 text-red-500 active:bg-red-500/20',
    white: 'bg-white text-brand-700 active:bg-brand-50 shadow-sm',
    outline: 'bg-transparent text-brand-600 border-2 border-brand-500 active:bg-brand-50',
  };
  const sizes = { md: `${TAP} px-4 text-sm`, lg: 'min-h-[52px] px-5 text-base' };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition
                  disabled:opacity-50 disabled:pointer-events-none
                  ${tones[tone]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Круглая кнопка с обводкой — та самая «плюс» из каталога.
 * Отдельным элементом, потому что встречается на каждой строке товара.
 */
export function RoundButton({
  children,
  onClick,
  label,
  filled = false,
  disabled = false,
  compact = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  label: string;
  filled?: boolean;
  disabled?: boolean;
  /** Уменьшенный размер: когда рядом стоят минус, число и плюс,
   *  три кнопки по 44 пикселя съедают строку и ломают название товара */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`${compact ? 'w-9 h-9' : 'w-11 h-11'} shrink-0 rounded-full
                  flex items-center justify-center transition active:scale-95
                  disabled:opacity-40 disabled:pointer-events-none
                  ${filled
                    ? 'bg-brand-600 text-white active:bg-brand-700 shadow-sm shadow-brand-600/30'
                    : 'border-2 border-brand-500 text-brand-600 active:bg-brand-50'}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      {label && <span className="block text-sm font-medium text-ink-soft mb-1.5">{label}</span>}
      {children}
      {hint && <span className="block text-xs text-ink-muted mt-1">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full min-h-[48px] px-4 rounded-xl border border-line bg-surface text-ink ' +
  'placeholder:text-ink-muted outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition';

/** Поле на цветном фоне — для входа и регистрации */
export const inputOnBrand =
  'w-full min-h-[48px] px-4 rounded-xl bg-white/95 text-slate-800 border border-white/40 ' +
  'placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-white/60 transition';

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-14 px-6">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-50 flex items-center justify-center text-brand-400">
        {icon}
      </div>
      <p className="mt-4 font-semibold text-ink">{title}</p>
      {text && <p className="mt-1 text-sm text-ink-muted leading-relaxed">{text}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-surface-2 ${className}`} />;
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${TAP} px-4 rounded-full text-sm font-semibold whitespace-nowrap transition
                  ${active
                    ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                    : 'bg-surface text-ink-soft border border-line'}`}
    >
      {children}
    </button>
  );
}

/** Заголовок раздела внутри экрана */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <h2 className="text-base font-bold text-ink">{children}</h2>
      {action}
    </div>
  );
}

/** Строка списка настроек: подпись слева, управление справа */
export function SettingRow({
  icon,
  title,
  subtitle,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      {icon && (
        <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink leading-tight">{title}</p>
        {subtitle && <p className="text-xs text-ink-muted mt-0.5 leading-snug">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/**
 * Окно подтверждения.
 *
 * Нужно там, где нажатие сразу что-то делает: повтор заказа, очистка
 * корзины. Промахнуться пальцем легко, а отменить заказ потом — звонок.
 */
export function Confirm({
  open,
  title,
  text,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  tone = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm bg-surface rounded-2xl p-5 shadow-2xl
                   pb-[calc(20px+env(safe-area-inset-bottom))] sm:pb-5"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-lg font-bold text-ink">{title}</p>
        {text && <div className="mt-2 text-sm text-ink-muted leading-relaxed">{text}</div>}

        <div className="flex gap-2 mt-5">
          <Button tone="ghost" size="lg" full onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button
            tone={tone === 'danger' ? 'danger' : 'primary'}
            size="lg"
            full
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Минуту…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Склонение по числу: 1 наименование, 2 наименования, 5 наименований.
 * Формы передаются в порядке «один / два / пять».
 */
export function plural(count: number, forms: [string, string, string]): string {
  const n = Math.abs(count) % 100;
  const last = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

/** Деньги без копеек: цены круглые, лишние нули только мешают */
export function money(value: number): string {
  return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
}
