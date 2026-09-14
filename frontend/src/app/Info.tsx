import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, MessageCircle, MapPin, Clock, ChevronDown, Truck, Wallet, Droplet } from 'lucide-react';
import AppShell from './AppShell';
import { Card, SectionTitle } from './ui';
import { useSettings, telHref, messengersFor, isMobile } from './settings';
import Faq from '../components/Faq';

/**
 * Информация: о компании, условия доставки и оплаты, контакты, вопросы.
 *
 * Тексты берутся из настроек — их правит администратор в панели,
 * поэтому здесь их не дублируем и ничего не додумываем.
 */

function Info() {
  const settings = useSettings();
  const [openFaq, setOpenFaq] = useState(false);

  const phones = [settings.phone_main, settings.phone_extra].filter(Boolean) as string[];
  const about = (settings.about_text || '').split('\n\n').filter((part) => part.trim());

  const deliveryPrice = Number(settings.delivery_price || 0);
  const freeFrom = Number(settings.free_delivery_from || 0);
  const minutes = String(settings.delivery_time_minutes || '').trim();
  const minOrder = Number(settings.min_order_sum || 0);

  const deliveryLines = [
    deliveryPrice > 0
      ? `Доставка — ${deliveryPrice} ₽${freeFrom > 0 ? `, бесплатно от ${freeFrom} ₽` : ''}`
      : 'Доставка по городу бесплатная',
    minutes ? `Обычно привозим примерно за ${minutes} минут` : 'Заказ до 12:00 — привезём в тот же день',
    minOrder > 0 ? `Минимальная сумма заказа — ${minOrder} ₽` : null,
  ].filter(Boolean) as string[];

  return (
    <AppShell title="Информация" subtitle={settings.company_name}>
      <div className="px-4 py-4 space-y-4">
        {about.length > 0 && (
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Droplet className="w-5 h-5 text-brand-600" />
              <p className="font-bold text-ink">О нас</p>
            </div>
            <div className="space-y-2">
              {about.map((paragraph, index) => (
                <p key={index} className="text-sm text-ink-soft leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </Card>
        )}

        <div>
          <SectionTitle>Доставка и оплата</SectionTitle>
          <Card className="p-4 space-y-3">
            <div className="flex gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 flex items-center justify-center">
                <Truck className="w-5 h-5 text-brand-600" />
              </div>
              <ul className="text-sm text-ink-soft leading-relaxed space-y-1 list-disc pl-4 marker:text-brand-400">
                {deliveryLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="flex gap-3 pt-3 border-t border-line">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-brand-50 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-brand-600" />
              </div>
              <ul className="text-sm text-ink-soft leading-relaxed space-y-1 list-disc pl-4 marker:text-brand-400">
                <li>Оплата курьеру наличными или картой при получении</li>
                <li>Организациям — по договору и безналичному расчёту</li>
                <li>Залог за тару не берём, возврат залога не предусмотрен</li>
              </ul>
            </div>
          </Card>
        </div>

        <div>
          <SectionTitle>Контакты</SectionTitle>
          <div className="space-y-3">
            {phones.map((phone) => {
              const messengers = messengersFor(phone, settings.telegram);
              const mobile = isMobile(phone);
              return (
                <Card key={phone} className="p-4">
                  {/* Номер на своей строке: рядом с кнопками он не помещается
                      и обрезается многоточием — а звонить нужно по всему номеру */}
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-ink-muted">
                        {mobile ? 'Мобильный' : 'Городской номер'}
                      </p>
                      <p className="font-semibold text-ink">{phone}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <a
                      href={telHref(phone)}
                      aria-label={`Позвонить ${phone}`}
                      className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center active:bg-emerald-700"
                    >
                      Звонок
                    </a>
                    {/* На городскую линию мессенджеры не работают: кнопка
                        увела бы человека в пустой чат */}
                    {messengers
                      .filter((messenger) => messenger.key === 'whatsapp')
                      .map((messenger) => (
                        <a
                          key={messenger.key}
                          href={messenger.href}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Написать в WhatsApp"
                          className="flex-1 min-h-[44px] rounded-xl bg-emerald-500/10 text-emerald-600 font-semibold text-sm flex items-center justify-center gap-2 active:bg-emerald-500/20"
                        >
                          <MessageCircle className="w-4 h-4" />
                          WhatsApp
                        </a>
                      ))}
                  </div>

                  {!mobile && (
                    <p className="text-xs text-ink-muted mt-2 leading-snug">
                      Это стационарная линия — только звонок, без переписки.
                    </p>
                  )}
                </Card>
              );
            })}

            {settings.telegram && (
              <Card className="p-4">
                <a href={settings.telegram} target="_blank" rel="noreferrer" className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-ink-muted">Telegram</p>
                    <p className="font-semibold text-ink">Написать в чат</p>
                  </div>
                </a>
              </Card>
            )}

            {settings.work_hours && (
              <Card className="p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Режим работы</p>
                  <p className="font-semibold text-ink">{settings.work_hours}</p>
                </div>
              </Card>
            )}

            {settings.address && (
              <Card className="p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">Адрес</p>
                  <p className="font-semibold text-ink">{settings.address}</p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Вопросы прячем под заголовок: список длинный, а нужен не всем */}
        <Card className="overflow-hidden">
          <button
            type="button"
            onClick={() => setOpenFaq((value) => !value)}
            aria-expanded={openFaq}
            className="w-full min-h-[56px] px-4 flex items-center justify-between gap-3 text-left active:bg-surface-2"
          >
            <span className="font-semibold text-ink">Частые вопросы</span>
            <ChevronDown
              className={`w-5 h-5 text-ink-muted transition-transform ${openFaq ? 'rotate-180' : ''}`}
            />
          </button>
          {openFaq && (
            <div className="px-2 pb-4 pt-1">
              <Faq />
            </div>
          )}
        </Card>

        <p className="text-center text-sm text-ink-muted pt-2">
          Не нашли ответ?{' '}
          <Link to="/feedback" className="font-semibold text-brand-600">
            Напишите нам
          </Link>
        </p>
      </div>
    </AppShell>
  );
}

export default Info;
