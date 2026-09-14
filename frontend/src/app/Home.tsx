import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Clock, ShieldCheck, ChevronRight, Phone, ArrowRight } from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, SectionTitle, Skeleton, plural } from './ui';
import { useSettings, telHref, messengersFor, isMobile } from './settings';
import { categoryIcon, categoryOf, useProducts, FALLBACK_IMAGE, type Product } from './products';
import { useAppearance } from './theme';
import WaterWaves, { WaterBubbles } from './WaterWaves';

/**
 * Главная — витрина приложения.
 *
 * Первый экран: фотография воды, название компании, крупный призыв
 * и способы связи одним нажатием. Ниже — разделы каталога с настоящими
 * фотографиями товаров, чтобы было видно, что именно привозят.
 */

/** Значки мессенджеров рисуем сами: так они не зависят от внешних картинок */
function MessengerMark({ kind }: { kind: string }) {
  if (kind === 'telegram') {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
        <path d="M21.9 4.3 18.9 19c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.2.2-.5.5-1 .5l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L6.9 13.1 2.3 11.7c-1-.3-1-1 .2-1.5l18-6.9c.8-.3 1.6.2 1.4 1z" />
      </svg>
    );
  }
  if (kind === 'whatsapp') {
    return (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.1.1-1.8-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5-4.5-.2-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .7.5l.9 2.2c.1.2.1.4 0 .5l-.4.5-.3.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1.9 2 1.2 2.3 1.4.2.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.4z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
      <path d="M12 3c-4.9 0-8.9 3.3-8.9 7.5 0 2.4 1.3 4.5 3.3 5.9-.1 1-.6 2.3-1.4 3.3-.2.3 0 .7.4.6 2-.3 3.5-1.2 4.4-1.9.7.1 1.4.2 2.2.2 4.9 0 8.9-3.3 8.9-7.5S16.9 3 12 3zm-3.4 9.6V8.7c0-.4.5-.6.8-.3l2.1 2.3c.2.3.7.3.9 0l2.1-2.3c.3-.3.8-.1.8.3v3.9c0 .3-.2.6-.6.6-.3 0-.6-.3-.6-.6v-2.2l-1.3 1.4c-.4.5-1.2.5-1.6 0L9.8 10.4v2.2c0 .3-.3.6-.6.6-.4 0-.6-.3-.6-.6z" />
    </svg>
  );
}

/** Картинка раздела: берём фотографию первого товара, где она есть */
function categoryPhoto(items: Product[]): string {
  const withPhoto = items.find((item) => (item.image_url || '').trim());
  return withPhoto?.image_url || FALLBACK_IMAGE;
}

function Home() {
  const settings = useSettings();
  const { products } = useProducts();
  const [appearance] = useAppearance();

  const freeDelivery = !Number(settings.delivery_price || 0);
  const minutes = String(settings.delivery_time_minutes || '').trim();

  const heroTitle = (settings.hero_title || '').trim() || 'Доставка воды';
  const heroSubtitle = (settings.hero_subtitle || '').trim() || 'Кристальная чистота в каждой капле';
  const heroImage = appearance.heroPhoto ? (settings.hero_image || '').trim() : '';

  // Текст баннера задаётся в админке. Пока его нет — показываем настоящие
  // условия доставки, а не выдуманную скидку.
  const promoTitle = (settings.promo_title || '').trim();
  const promoText = (settings.promo_text || '').trim();

  const messengers = messengersFor(settings.phone_main, settings.telegram);

  const categories = useMemo(() => {
    if (!products) return [];
    const groups = new Map<string, Product[]>();
    products.forEach((product) => {
      const name = categoryOf(product);
      groups.set(name, [...(groups.get(name) || []), product]);
    });
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'ru'));
  }, [products]);

  return (
    <AppShell title={settings.company_name || 'Доставка воды'} subtitle={settings.work_hours}>
      {/* ===== Первый экран ===== */}
      <div className="relative overflow-hidden">
        {heroImage ? (
          <>
            <img
              src={heroImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              onError={(event) => {
                (event.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            {/* Затемнение слева: без него белый текст теряется на светлой воде.
                Перелив медленный — как блик, гуляющий по поверхности. */}
            <div className="water-tide absolute inset-0 bg-gradient-to-r from-brand-700/85 via-brand-700/50 to-brand-600/15" />
          </>
        ) : (
          <div className="water-tide absolute inset-0 bg-gradient-to-br from-brand-400 via-brand-600 to-brand-700" />
        )}

        {/* Пузырьки поднимаются через всю картинку */}
        <WaterBubbles />

        {/* Волны идут по нижнему краю и отрезают блок от страницы.
            На главной полоса выше остальных: здесь движение и должно быть видно */}
        <WaterWaves height="h-20" />

        <div className="relative px-5 pt-6 pb-16">
          <img
            src="/logo.png"
            alt=""
            className="h-12 w-auto drop-shadow-lg"
            onError={(event) => {
              (event.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />

          <h2 className="mt-5 text-[34px] leading-[1.05] font-extrabold text-white drop-shadow-sm">
            {heroTitle}
          </h2>
          <p className="mt-2 text-sm text-white/85 leading-relaxed max-w-[16rem]">{heroSubtitle}</p>

          <Link to="/catalog" className="inline-block mt-5">
            <Button size="lg" tone="white" className="px-8 shadow-xl shadow-brand-700/30">
              Заказать воду
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* ===== Связаться ===== */}
      {settings.phone_main && (
        <div className="px-4 -mt-6 relative space-y-2.5">
          {messengers.map((messenger) => (
            <a key={messenger.key} href={messenger.href} target="_blank" rel="noreferrer">
              <Card className="p-3 flex items-center gap-3 backdrop-blur">
                <span
                  className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: messenger.color }}
                >
                  <MessengerMark kind={messenger.key} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink leading-tight">{messenger.label}</p>
                  <p className="text-sm text-ink-muted">{settings.phone_main}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-brand-500 shrink-0" />
              </Card>
            </a>
          ))}

          <a href={telHref(settings.phone_main)}>
            <Card className="p-3 flex items-center gap-3">
              <span className="w-11 h-11 shrink-0 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink leading-tight">Позвонить</p>
                <p className="text-sm text-ink-muted">{settings.phone_main}</p>
              </div>
              <ArrowRight className="w-5 h-5 text-brand-500 shrink-0" />
            </Card>
          </a>

          {/* Городской номер: мессенджеров на нём нет, только звонок */}
          {settings.phone_extra && !isMobile(settings.phone_extra) && (
            <a href={telHref(settings.phone_extra)}>
              <Card className="p-3 flex items-center gap-3">
                <span className="w-11 h-11 shrink-0 rounded-xl bg-surface-2 text-ink-soft flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink leading-tight">Городской</p>
                  <p className="text-sm text-ink-muted">{settings.phone_extra}</p>
                </div>
                <ArrowRight className="w-5 h-5 text-brand-500 shrink-0" />
              </Card>
            </a>
          )}
        </div>
      )}

      {/* ===== Условия ===== */}
      <div className="px-4 pt-5 grid grid-cols-3 gap-2">
        {[
          { icon: Truck, text: freeDelivery ? 'Доставка\nбесплатно' : 'Доставка\nпо городу' },
          { icon: Clock, text: minutes ? `Привезём\nза ${minutes} мин` : 'Привезём\nсегодня' },
          { icon: ShieldCheck, text: 'Оплата\nкурьеру' },
        ].map(({ icon: Icon, text }) => (
          <Card key={text} className="p-3 flex flex-col items-center text-center gap-1.5">
            <Icon className="w-5 h-5 text-brand-600" />
            <span className="text-[11px] font-semibold text-ink-soft leading-tight whitespace-pre-line">
              {text}
            </span>
          </Card>
        ))}
      </div>

      {/* ===== Предложение месяца, если админ его задал ===== */}
      {(promoTitle || promoText) && (
        <div className="px-4 pt-5">
          <Card className="p-4 border-brand-200 bg-brand-50/60">
            {promoTitle && <p className="font-bold text-brand-700">{promoTitle}</p>}
            {promoText && <p className="text-sm text-ink-soft mt-1 leading-relaxed">{promoText}</p>}
          </Card>
        </div>
      )}

      {/* ===== Разделы каталога ===== */}
      <div className="px-4 pt-6 pb-2">
        <SectionTitle
          action={
            <Link to="/catalog" className="text-sm font-semibold text-brand-600">
              Весь каталог
            </Link>
          }
        >
          Разделы
        </SectionTitle>

        {products === null ? (
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : categories.length === 0 ? (
          <Card className="p-4 text-sm text-ink-muted">
            Товары ещё не добавлены. Позвоните нам — примем заказ по телефону.
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {categories.map(([name, items]) => {
              const Icon = categoryIcon(name);
              return (
                <Link key={name} to={`/catalog?category=${encodeURIComponent(name)}`}>
                  <Card className="h-full overflow-hidden">
                    {/* Фотография товара: видно, что именно привозят */}
                    <div className="relative h-28 bg-brand-50 flex items-center justify-center">
                      <img
                        src={categoryPhoto(items)}
                        alt=""
                        className="w-full h-full object-contain p-2"
                        loading="lazy"
                        onError={(event) => {
                          (event.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
                        }}
                      />
                      <span className="absolute top-2 left-2 w-8 h-8 rounded-lg bg-surface/90 text-brand-600 flex items-center justify-center shadow-sm">
                        <Icon className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="p-3">
                      <p className="font-semibold text-ink leading-snug">{name}</p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {items.length} {plural(items.length, ['наименование', 'наименования', 'наименований'])}
                      </p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default Home;
