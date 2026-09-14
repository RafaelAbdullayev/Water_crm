import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  Sun,
  Moon,
  SmartphoneCharging,
  Palette,
  Type,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Check,
} from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Confirm, SectionTitle, SettingRow } from './ui';
import { ACCENTS, DEFAULT_APPEARANCE, useAppearance, type ThemeMode, type TextSize } from './theme';
import { cartCount, clearCart, useCart } from './cart';

/**
 * Настройки приложения.
 *
 * Всё, что здесь меняется, хранится на этом устройстве: у каждого клиента
 * своё оформление. Ничего не отправляется на сервер и ни на кого больше
 * не влияет — поэтому кнопки «Сохранить» нет, изменения видны сразу.
 */

const MODES: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'auto', label: 'Как в системе', icon: SmartphoneCharging },
  { value: 'light', label: 'Светлая', icon: Sun },
  { value: 'dark', label: 'Тёмная', icon: Moon },
];

const SIZES: { value: TextSize; label: string; sample: string }[] = [
  { value: 'normal', label: 'Обычный', sample: 'text-sm' },
  { value: 'large', label: 'Крупный', sample: 'text-lg' },
];

function Settings() {
  const [appearance, update] = useAppearance();
  const lines = useCart();
  const [confirm, setConfirm] = useState<'cart' | 'reset' | null>(null);

  const inCart = cartCount(lines);

  return (
    <AppShell title="Настройки" subtitle="Оформление приложения" back>
      <div className="px-4 py-4 space-y-5">
        {/* ===== Тема ===== */}
        <div>
          <SectionTitle>Тема</SectionTitle>
          <Card className="p-3">
            <div className="grid grid-cols-3 gap-2">
              {MODES.map(({ value, label, icon: Icon }) => {
                const active = appearance.mode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => update({ mode: value })}
                    aria-pressed={active}
                    className={`min-h-[86px] rounded-xl border-2 px-2 py-3 flex flex-col items-center justify-center gap-1.5
                                text-xs font-semibold transition
                                ${active
                                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                                  : 'border-line text-ink-muted active:bg-surface-2'}`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="leading-tight text-center">{label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-ink-muted mt-3 px-1 leading-relaxed">
              «Как в системе» — приложение темнеет вечером вместе с телефоном.
            </p>
          </Card>
        </div>

        {/* ===== Цвет ===== */}
        <div>
          <SectionTitle>Цвет приложения</SectionTitle>
          <Card className="p-3">
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(ACCENTS).map(([key, accent]) => {
                const active = appearance.accent === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => update({ accent: key })}
                    aria-pressed={active}
                    className={`min-h-[76px] rounded-xl border-2 px-2 py-3 flex flex-col items-center justify-center gap-2
                                text-[11px] font-semibold transition
                                ${active
                                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                                  : 'border-line text-ink-muted active:bg-surface-2'}`}
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center shadow-sm"
                      style={{ backgroundColor: accent.dot }}
                    >
                      {active && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </span>
                    <span className="leading-tight text-center">{accent.label}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* ===== Текст и картинки ===== */}
        <div>
          <SectionTitle>Читаемость</SectionTitle>
          <Card className="divide-y divide-line/70">
            <div className="px-4 py-3">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Type className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink leading-tight">Размер текста</p>
                  <p className="text-xs text-ink-muted mt-0.5">Крупный удобнее читать без очков</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SIZES.map(({ value, label, sample }) => {
                  const active = appearance.textSize === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => update({ textSize: value })}
                      aria-pressed={active}
                      className={`min-h-[48px] rounded-xl border-2 font-semibold transition ${sample}
                                  ${active
                                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                                    : 'border-line text-ink-muted active:bg-surface-2'}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <SettingRow
              icon={<ImageIcon className="w-5 h-5" />}
              title="Фотография на главной"
              subtitle="Без неё главная открывается быстрее на слабой связи"
            >
              <Toggle
                on={appearance.heroPhoto}
                label="Фотография на главной"
                onChange={(value) => update({ heroPhoto: value })}
              />
            </SettingRow>
          </Card>
        </div>

        {/* ===== Данные ===== */}
        <div>
          <SectionTitle>Данные на устройстве</SectionTitle>
          <Card className="divide-y divide-line/70">
            <SettingRow
              icon={<Trash2 className="w-5 h-5" />}
              title="Очистить корзину"
              subtitle={inCart > 0 ? `Сейчас в ней ${inCart} шт` : 'Корзина уже пуста'}
            >
              <Button tone="soft" onClick={() => setConfirm('cart')} disabled={inCart === 0}>
                Очистить
              </Button>
            </SettingRow>

            <SettingRow
              icon={<RotateCcw className="w-5 h-5" />}
              title="Сбросить оформление"
              subtitle="Вернуть тему, цвет и размер текста как было"
            >
              <Button tone="soft" onClick={() => setConfirm('reset')}>
                Сбросить
              </Button>
            </SettingRow>
          </Card>
          <p className="text-xs text-ink-muted mt-2 px-1 leading-relaxed">
            Эти настройки хранятся только на вашем телефоне и не влияют на заказы.
          </p>
        </div>

        {/* Наглядный пример: видно, как выглядит выбранное оформление */}
        <div>
          <SectionTitle>Как это выглядит</SectionTitle>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                <Palette className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">Вода питьевая 19 л</p>
                <p className="text-xs text-ink-muted">Цена: 350 ₽</p>
              </div>
              <Button>В корзину</Button>
            </div>
          </Card>
        </div>
      </div>

      <Confirm
        open={confirm === 'cart'}
        title="Очистить корзину?"
        text="Все набранные товары будут убраны. Заказы, которые вы уже оформили, останутся."
        confirmLabel="Очистить"
        tone="danger"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          clearCart();
          setConfirm(null);
          toast.success('Корзина очищена');
        }}
      />

      <Confirm
        open={confirm === 'reset'}
        title="Сбросить оформление?"
        text="Тема, цвет и размер текста вернутся к обычным. Корзина и заказы не изменятся."
        confirmLabel="Сбросить"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          update(DEFAULT_APPEARANCE);
          setConfirm(null);
          toast.success('Оформление сброшено');
        }}
      />
    </AppShell>
  );
}

/** Переключатель «вкл/выкл» — привычный по настройкам телефона */
function Toggle({
  on,
  label,
  onChange,
}: {
  on: boolean;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`w-12 h-7 shrink-0 rounded-full p-0.5 transition-colors
                  ${on ? 'bg-brand-600' : 'bg-line'}`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow transition-transform
                    ${on ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  );
}

export default Settings;
