import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSettings } from './settings';
import WaterWaves from './WaterWaves';

/**
 * Общая обложка для входа и регистрации.
 *
 * Синяя шапка с волной и белая карточка, наезжающая на неё снизу —
 * тот же язык, что на главной. Держим в одном месте, чтобы два экрана
 * не разъезжались при первой же правке.
 */

function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const settings = useSettings();

  return (
    <div className="theme-fade min-h-[100dvh] bg-page flex flex-col">
      <div className="water-tide relative bg-gradient-to-br from-brand-400 via-brand-600 to-brand-700 text-white
                      pt-[calc(env(safe-area-inset-top)+12px)] pb-14 px-5 overflow-hidden">
        <WaterWaves tone="text-white/20" height="h-16" />

        <div className="relative">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="На главную"
            className="w-11 h-11 -ml-2 rounded-xl flex items-center justify-center active:bg-white/15 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <img
            src="/icon-192.png"
            alt=""
            className="w-16 h-16 rounded-2xl mt-2 shadow-lg shadow-blue-900/20"
            onError={(event) => {
              // Логотип — украшение: без него экран должен остаться целым
              (event.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />

          <p className="text-xs uppercase tracking-wider text-white/70 mt-4">
            {settings.company_name || 'Доставка воды'}
          </p>
          <h1 className="text-2xl font-bold leading-tight mt-0.5">{title}</h1>
          {subtitle && <p className="text-white/80 text-sm mt-1.5 leading-relaxed">{subtitle}</p>}
        </div>
      </div>

      {/* relative z-10 обязателен: содержимое шапки позиционировано,
          без этого карточка уезжает под неё и первое поле не видно */}
      <div className="relative z-10 flex-1 px-4 -mt-8 pb-10">
        <div className="bg-surface rounded-2xl shadow-[0_6px_24px_rgb(var(--brand-700)/0.12)] border border-line/70 p-5">
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}

export default AuthLayout;
