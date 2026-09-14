import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

/** Частые вопросы клиентов, сгруппированные по темам */
const faqGroups = [
  {
    group: 'Заказ и доставка',
    items: [
      {
        q: 'Каков минимальный объем заказа?',
        a: 'Доставляем от 2 бутылей объемом 19 литров или от 1 упаковки мелкой тары.',
      },
      {
        q: 'Сколько стоит доставка?',
        a: 'В пределах города доставка бесплатная. За город — согласно тарифам на странице «Доставка».',
      },
      {
        q: 'Как быстро вы привозите воду?',
        a: 'При заказе до 12:00 привезем в тот же день. После 12:00 — на следующий день или в выбранный вами интервал.',
      },
      {
        q: 'Возможна ли бесконтактная доставка?',
        a: 'Да, вы можете оплатить заказ онлайн, а курьер оставит бутыли у двери и пришлет фотоотчет.',
      },
    ],
  },
  {
    group: 'Тара',
    items: [
      {
        q: 'Нужно ли платить за бутыли?',
        a: 'Если у вас есть своя тара — привезём воду в неё, платить за бутыль не нужно. Если своей тары нет, бутыль покупается у нас один раз и остаётся вашей.',
      },
      {
        q: 'Берёте ли вы залог за тару?',
        a: 'Нет, залога у нас нет. Бутыль вы либо приносите свою, либо покупаете — и она сразу ваша. Возвратом тары и выкупом бутылей обратно мы не занимаемся.',
      },
    ],
  },
  {
    group: 'Качество воды',
    items: [
      {
        q: 'Откуда ваша вода и как она очищается?',
        a: 'Мы очищаем воду сами. Она проходит многоступенчатую систему фильтрации: удаляются хлор, тяжёлые металлы, механические примеси и посторонний запах. Сертификаты качества пришлём по запросу в мессенджер.',
      },
      {
        q: 'Можно ли пить воду без кипячения?',
        a: 'Да, наша вода полностью безопасна для питья в сыром виде и рекомендована для ежедневного употребления.',
      },
    ],
  },
  {
    group: 'Оборудование и сервис',
    items: [
      {
        q: 'Предоставляете ли вы кулеры в аренду?',
        a: 'Да, у нас есть аренда настольных и напольных кулеров, а также помп при заказе от X бутылей в месяц.',
      },
      {
        q: 'Как часто нужно чистить кулер?',
        a: 'Мы рекомендуем проводить санитарную обработку кулера раз в 6 месяцев. Вы можете заказать эту услугу у нас.',
      },
    ],
  },
];

function Faq() {
  const [openKey, setOpenKey] = useState<string | null>(null);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {faqGroups.map((group) => (
        <div key={group.group}>
          <h3 className="text-sm font-semibold text-blue-500 tracking-wider uppercase mb-3">
            {group.group}
          </h3>

          <div className="space-y-3">
            {group.items.map((item) => {
              const key = `${group.group}:${item.q}`;
              const isOpen = openKey === key;

              return (
                <div
                  key={key}
                  className="card-on-bg rounded-2xl border border-white/60 shadow-sm overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    aria-expanded={isOpen}
                    className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-left active:bg-black/5 transition"
                  >
                    <span className="font-semibold text-gray-800">{item.q}</span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.25 }}
                      className="shrink-0 text-blue-500"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-gray-600 leading-relaxed">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Faq;
