import { Link } from 'react-router-dom';
import {
  Droplet,
  Crown,
  Code2,
  ShieldCheck,
  Smartphone,
  Bot,
  Truck,
  Boxes,
  Mail,
  Send,
} from 'lucide-react';
import AppShell from './AppShell';
import { Card, SectionTitle } from './ui';
import { useSettings } from './settings';
import WaterWaves from './WaterWaves';

/**
 * О программе: кто сделал, что умеет, где смотреть условия.
 *
 * Версию держим здесь, а не в настройках на сервере: она относится
 * к самому приложению, а не к магазину.
 */

const VERSION = '1.0';

const FEATURES = [
  {
    icon: Truck,
    title: 'Заказ за минуту',
    text: 'Каталог, корзина и оформление в одном окне. Адрес сохраняется — второй раз вводить не нужно.',
  },
  {
    icon: Boxes,
    title: 'Учёт и склад',
    text: 'Заказы, клиенты, остатки и выручка ведутся в собственной системе, а не в тетради.',
  },
  {
    icon: Bot,
    title: 'Помощник в чате',
    text: 'Отвечает на частые вопросы о доставке, оплате и таре круглосуточно.',
  },
  {
    icon: Smartphone,
    title: 'Работает как приложение',
    text: 'Ставится на телефон значком с рабочего стола — ни магазина приложений, ни установки.',
  },
  {
    icon: ShieldCheck,
    title: 'Данные под рукой',
    text: 'История заказов и документы хранятся в личном кабинете и доступны в любой момент.',
  },
];

function Person({
  icon,
  role,
  name,
  note,
}: {
  icon: React.ReactNode;
  role: string;
  name: string;
  note: string;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <div className="w-11 h-11 shrink-0 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wide text-ink-muted">{role}</p>
        <p className="font-bold text-ink leading-tight mt-0.5">{name}</p>
        <p className="text-xs text-ink-muted mt-1 leading-relaxed">{note}</p>
      </div>
    </div>
  );
}

function About() {
  const settings = useSettings();
  const company = settings.company_name || 'Доставка воды';
  const year = new Date().getFullYear();

  return (
    <AppShell title="О программе" back>
      <div className="px-4 py-4 space-y-5">
        {/* ===== Обложка ===== */}
        <div className="water-tide relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-400 via-brand-600 to-brand-700 text-white p-5">
          <WaterWaves tone="text-white/20" height="h-12" />

          <div className="relative flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Droplet className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold leading-tight">{company}</p>
              <p className="text-sm text-white/80 mt-0.5">Приложение доставки воды</p>
            </div>
          </div>

          <div className="relative flex gap-2 mt-4">
            <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              Версия {VERSION}
            </span>
            <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              Обновляется без магазина приложений
            </span>
          </div>
        </div>

        {/* ===== Кто сделал ===== */}
        <div>
          <SectionTitle>Команда</SectionTitle>
          <Card className="divide-y divide-line/70">
            <Person
              icon={<Crown className="w-5 h-5" />}
              role="Основатель"
              name="Халилов Эмин"
              note="Служба доставки воды: закупка, склад, маршруты и качество на каждом этапе."
            />
            <Person
              icon={<Code2 className="w-5 h-5" />}
              role="Разработчик"
              name="Рафаэль Абдуллаев"
              note="Приложение для клиентов, система учёта заказов и обмен данными с 1С."
            />
          </Card>
        </div>

        {/* ===== Что умеет ===== */}
        <div>
          <SectionTitle>Что умеет приложение</SectionTitle>
          <Card className="divide-y divide-line/70">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-3 px-4 py-3.5">
                <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-ink leading-tight">{title}</p>
                  <p className="text-xs text-ink-muted mt-1 leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* ===== Связь ===== */}
        <div>
          <SectionTitle>Есть замечание или идея?</SectionTitle>
          <Card className="p-4">
            <p className="text-sm text-ink-soft leading-relaxed">
              Приложение мы дорабатываем и дальше. Если что-то работает не так или чего-то
              не хватает — напишите, это правда помогает.
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <Link to="/feedback">
                <span className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold active:bg-brand-700">
                  <Send className="w-4 h-4" />
                  Написать нам
                </span>
              </Link>
              {settings.email && (
                <a href={`mailto:${settings.email}`}>
                  <span className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-brand-50 text-brand-700 text-sm font-semibold active:bg-brand-100">
                    <Mail className="w-4 h-4" />
                    Почта
                  </span>
                </a>
              )}
            </div>
          </Card>
        </div>

        <p className="text-center text-xs text-ink-muted leading-relaxed pt-1">
          © {year} {company}
          <br />
          Все права на приложение и систему учёта принадлежат разработчику.
        </p>
      </div>
    </AppShell>
  );
}

export default About;
