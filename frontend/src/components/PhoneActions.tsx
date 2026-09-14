import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, X } from 'lucide-react';

/**
 * Кнопка номера телефона с выбором способа связи.
 * На мобильных открывается нижняя шторка (bottom sheet),
 * на десктопе — выпадающее окно по центру.
 */

export interface PhoneActionsProps {
  /** Номер в формате для показа, например "+7 (922) 791-42-56" */
  display: string;
  /** Номер только цифрами с кодом страны, например "79227914256" */
  raw: string;
  /** Подпись над номером */
  label?: string;
  /** Ссылка на Telegram, если отличается от tg://resolve по номеру */
  telegram?: string;
  /** Показывать ли мессенджеры (для городского номера — только звонок) */
  messengers?: boolean;
  className?: string;
}

interface Action {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  external: boolean;
  icon: JSX.Element;
  ring: string;
}

/** Иконки мессенджеров — inline SVG, чтобы не тянуть внешние ресурсы */
const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.86 1.21 3.06c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm0 18.02h-.01c-1.52 0-3.01-.41-4.31-1.18l-.31-.18-3.2.84.85-3.12-.2-.32a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.41a8.18 8.18 0 012.41 5.83c0 4.54-3.7 8.23-8.23 8.23z" />
  </svg>
);

const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor" aria-hidden="true">
    <path d="M21.94 4.3l-3.02 14.26c-.23 1.01-.83 1.26-1.68.78l-4.64-3.42-2.24 2.15c-.25.25-.45.45-.93.45l.33-4.72 8.6-7.77c.37-.33-.08-.52-.58-.19l-10.63 6.7-4.58-1.43c-1-.31-1.01-1 .21-1.48l17.9-6.9c.83-.3 1.56.2 1.26 1.57z" />
  </svg>
);

const MaxIcon = () => (
  <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19V7l8 7 8-7v12" />
  </svg>
);

function PhoneActions({
  display,
  raw,
  label,
  telegram,
  messengers = true,
  className = '',
}: PhoneActionsProps) {
  const [open, setOpen] = useState(false);

  // Escape закрывает, фон под шторкой не прокручивается
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const actions: Action[] = [
    {
      key: 'call',
      title: 'Позвонить',
      subtitle: display,
      href: `tel:+${raw}`,
      external: false,
      icon: <Phone className="w-7 h-7" />,
      ring: 'bg-sky-500',
    },
  ];

  if (messengers) {
    actions.push(
      {
        key: 'whatsapp',
        title: 'WhatsApp',
        subtitle: 'Написать в WhatsApp',
        href: `https://wa.me/${raw}`,
        external: true,
        icon: <WhatsAppIcon />,
        ring: 'bg-green-500',
      },
      {
        key: 'telegram',
        title: 'Telegram',
        subtitle: 'Написать в Telegram',
        href: telegram || `https://t.me/+${raw}`,
        external: true,
        icon: <TelegramIcon />,
        ring: 'bg-blue-500',
      },
      {
        key: 'max',
        title: 'Max',
        subtitle: 'Российский мессенджер',
        href: 'https://max.ru/',
        external: true,
        icon: <MaxIcon />,
        ring: 'bg-violet-500',
      },
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full min-h-[64px] rounded-2xl px-5 py-4 flex items-center justify-between gap-3 text-white shadow-lg hover:shadow-2xl active:scale-[0.98] transition-all ${className}`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Phone className="w-6 h-6 shrink-0" />
          <span className="text-left min-w-0">
            {label && <span className="block text-sm opacity-80 truncate">{label}</span>}
            <span className="block font-semibold truncate">{display}</span>
          </span>
        </span>
        <span className="text-sm opacity-80 shrink-0">Связаться</span>
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center sm:justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            <motion.div
              initial={{ y: '100%', opacity: 0.5 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.5 }}
              transition={{ type: 'tween', ease: 'easeOut', duration: 0.28 }}
              className="relative w-full sm:w-[420px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl pb-[env(safe-area-inset-bottom)]"
            >
              {/* Полоска-«ручка» шторки — только на мобильных */}
              <div className="sm:hidden flex justify-center pt-3">
                <span className="w-10 h-1.5 rounded-full bg-gray-300" />
              </div>

              <div className="flex items-center justify-between px-5 pt-4 pb-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-lg text-gray-800">Как связаться</h3>
                  <p className="text-sm text-gray-500 truncate">{display}</p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Закрыть"
                  className="flex items-center justify-center w-12 h-12 shrink-0 rounded-xl text-gray-400 hover:bg-gray-100 active:scale-95 transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="px-4 pb-4 space-y-2">
                {actions.map((action) => (
                  <a
                    key={action.key}
                    href={action.href}
                    target={action.external ? '_blank' : undefined}
                    rel={action.external ? 'noopener noreferrer' : undefined}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-4 min-h-[64px] px-3 rounded-2xl hover:bg-gray-50 active:scale-[0.98] transition"
                  >
                    <span className={`flex items-center justify-center w-12 h-12 shrink-0 rounded-2xl text-white ${action.ring}`}>
                      {action.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-gray-800">{action.title}</span>
                      <span className="block text-sm text-gray-500 truncate">{action.subtitle}</span>
                    </span>
                  </a>
                ))}
              </div>

              {messengers && (
                <p className="px-5 pb-5 text-xs text-gray-400 text-center">
                  Если Max не установлен, откроется страница загрузки приложения
                </p>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default PhoneActions;

