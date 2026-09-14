import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Package, Star, User, Wrench } from 'lucide-react';

/**
 * Нижняя панель разделов — то, что делает сайт похожим на приложение.
 *
 * Показывается только на телефонах: на широком экране есть верхнее меню,
 * и панель внизу там только мешала бы. Отступ снизу берётся из safe-area,
 * иначе на iPhone кнопки попадают под полосу жестов.
 */

const TABS = [
  { to: '/', label: 'Главная', icon: Home },
  { to: '/products', label: 'Товары', icon: Package },
  { to: '/services', label: 'Услуги', icon: Wrench },
  { to: '/reviews', label: 'Отзывы', icon: Star },
];

function MobileTabBar() {
  const { pathname } = useLocation();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    // Проверяем при каждом переходе: после входа или выхода подпись
    // последней вкладки должна меняться сразу, без перезагрузки.
    setSignedIn(Boolean(localStorage.getItem('access_token')));
  }, [pathname]);

  // В админке своя навигация, панель клиента там ни к чему
  if (pathname.startsWith('/admin')) return null;

  const tabs = [
    ...TABS,
    signedIn
      ? { to: '/profile', label: 'Кабинет', icon: User }
      : { to: '/login', label: 'Войти', icon: User },
  ];

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname.startsWith(to));

  return (
    <nav
      aria-label="Основные разделы"
      className="md:hidden fixed bottom-0 inset-x-0 z-[70] bg-white/95 backdrop-blur border-t border-gray-200
                 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(0,0,0,0.06)]"
    >
      <ul className="flex">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active = isActive(to);
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[56px] py-1.5 text-[11px] font-medium
                            transition active:bg-black/5 ${active ? 'text-sky-600' : 'text-gray-500'}`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default MobileTabBar;
