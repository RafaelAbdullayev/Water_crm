import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu,
  X,
  ArrowLeft,
  ShoppingCart,
  Home,
  Droplet,
  ClipboardList,
  MessageSquare,
  Info,
  LogIn,
  UserPlus,
  User,
  LogOut,
  Settings,
  BadgeInfo,
} from 'lucide-react';
import AiAssistant from '../components/AiAssistant';
import { useCart, cartCount } from './cart';
import { useSettings } from './settings';
import WaterWaves from './WaterWaves';

/**
 * Каркас клиентского приложения.
 *
 * Шапка: слева меню или стрелка «назад», по центру название раздела,
 * справа корзина со счётчиком. Разделов девять — в нижнюю панель столько
 * не помещается, поэтому они в выезжающем сбоку меню.
 *
 * Отступы берём из safe-area: иначе на iPhone шапка уезжает под «чёлку».
 */

type Item = {
  to: string;
  label: string;
  icon: typeof Home;
  /** guest — только для гостя, member — только для вошедшего */
  only?: 'guest' | 'member';
  group?: boolean;
};

const ITEMS: Item[] = [
  { to: '/login', label: 'Авторизация', icon: LogIn, only: 'guest' },
  { to: '/register', label: 'Регистрация', icon: UserPlus, only: 'guest' },
  { to: '/account', label: 'Личный кабинет', icon: User, only: 'member' },
  { to: '/', label: 'Главная', icon: Home, group: true },
  { to: '/catalog', label: 'Каталог', icon: Droplet },
  { to: '/cart', label: 'Корзина', icon: ShoppingCart },
  { to: '/orders', label: 'Список заказов', icon: ClipboardList },
  { to: '/feedback', label: 'Обратная связь', icon: MessageSquare, group: true },
  { to: '/info', label: 'Информация', icon: Info },
  { to: '/settings', label: 'Настройки', icon: Settings },
  { to: '/about', label: 'О программе', icon: BadgeInfo },
];

function AppShell({
  title,
  subtitle,
  back,
  children,
}: {
  title: string;
  subtitle?: string;
  /** Показать стрелку «назад» вместо кнопки меню */
  back?: boolean;
  children: React.ReactNode;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const settings = useSettings();
  const lines = useCart();
  const count = cartCount(lines);

  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(Boolean(localStorage.getItem('access_token')));

  // Меню закрывается при переходе: иначе новый экран открывается под ним
  useEffect(() => {
    setOpen(false);
    setSignedIn(Boolean(localStorage.getItem('access_token')));
  }, [pathname]);

  // При открытом меню страница под ним не должна прокручиваться
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Закрытие меню клавишей Esc — на планшете с клавиатурой это привычно
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const signOut = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setSignedIn(false);
    setOpen(false);
    navigate('/');
  };

  /** Назад по истории, а если её нет (открыли ссылку сразу) — на главную */
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  const visible = ITEMS.filter(
    (item) => !item.only || (item.only === 'guest' ? !signedIn : signedIn),
  );

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  return (
    <div className="theme-fade min-h-[100dvh] bg-page flex flex-col">
      <header
        className="sticky top-0 z-40 bg-gradient-to-r from-brand-600 to-brand-700 text-white
                   pt-[env(safe-area-inset-top)] shadow-lg shadow-brand-700/10"
      >
        <div className="h-14 px-2 flex items-center gap-1">
          {back ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Назад"
              className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center active:bg-white/15 transition"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Открыть меню"
              className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center active:bg-white/15 transition"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}

          <div className="min-w-0 flex-1 text-center px-1">
            <h1 className="text-base font-bold leading-tight truncate">{title}</h1>
            {subtitle && <p className="text-[11px] text-white/80 truncate">{subtitle}</p>}
          </div>

          <Link
            to="/cart"
            aria-label={count ? `Корзина, ${count} шт` : 'Корзина пуста'}
            className="relative w-11 h-11 shrink-0 rounded-xl flex items-center justify-center active:bg-white/15 transition"
          >
            <ShoppingCart className="w-6 h-6" />
            {count > 0 && (
              <span
                className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full
                           bg-amber-400 text-slate-900 text-[11px] font-bold
                           flex items-center justify-center tabular-nums"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>
        </div>
      </header>

      <main className="flex-1 pb-[calc(24px+env(safe-area-inset-bottom))]">{children}</main>

      {/* Помощник доступен на любом экране приложения */}
      <AiAssistant />

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.nav
              aria-label="Разделы приложения"
              className="absolute inset-y-0 left-0 w-[82%] max-w-[320px] bg-surface shadow-2xl
                         flex flex-col overflow-y-auto"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="water-tide relative overflow-hidden bg-gradient-to-br from-brand-400 via-brand-600 to-brand-700 text-white
                           px-5 pt-[calc(20px+env(safe-area-inset-top))] pb-6"
              >
                <WaterWaves tone="text-white/20" height="h-10" />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <img
                      src="/logo.png"
                      alt=""
                      className="h-9 w-auto mb-2.5 drop-shadow"
                      onError={(event) => {
                        // Логотип — украшение: без него шапка меню остаётся целой
                        (event.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <p className="text-lg font-bold leading-tight">
                      {settings.company_name || 'Доставка воды'}
                    </p>
                    <p className="text-xs text-white/80 mt-1">
                      {settings.work_hours || 'Ежедневно с 09:00 до 21:00'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Закрыть меню"
                    className="w-10 h-10 -mr-2 -mt-1 shrink-0 rounded-xl flex items-center justify-center active:bg-white/15"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <ul className="py-2">
                {visible.map(({ to, label, icon: Icon, group }) => {
                  const active = isActive(to);
                  return (
                    <li key={to} className={group ? 'mt-2 pt-2 border-t border-line/70' : undefined}>
                      <Link
                        to={to}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-3 min-h-[52px] px-5 text-[15px] font-medium transition
                                    ${active
                                      ? 'text-brand-700 bg-brand-50'
                                      : 'text-ink-soft active:bg-surface-2'}`}
                      >
                        <Icon
                          className={`w-5 h-5 shrink-0 ${active ? 'text-brand-600' : 'text-ink-muted'}`}
                        />
                        <span className="flex-1">{label}</span>
                        {to === '/cart' && count > 0 && (
                          <span
                            className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-brand-600 text-white
                                       text-xs font-bold flex items-center justify-center tabular-nums"
                          >
                            {count}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {signedIn && (
                <button
                  type="button"
                  onClick={signOut}
                  className="flex items-center gap-3 min-h-[52px] px-5 text-[15px] font-medium
                             text-ink-muted active:bg-surface-2 border-t border-line/70"
                >
                  <LogOut className="w-5 h-5 shrink-0 text-ink-muted" />
                  Выйти
                </button>
              )}

              <div className="mt-auto px-5 py-4 text-xs text-ink-muted leading-relaxed">
                {settings.address && <p>{settings.address}</p>}
                <p className="mt-1">Оплата при получении — наличными или картой курьеру.</p>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AppShell;
