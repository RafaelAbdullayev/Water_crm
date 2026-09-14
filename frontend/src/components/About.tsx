import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, Mail, Send } from 'lucide-react';
import SiteFooter from './SiteFooter';

/**
 * Команда. У основателя одна карточка с двумя способами связи:
 * раньше он занимал две плитки подряд — телефон и почту — и выглядело
 * это как два разных человека с одним именем.
 */
const team = [
  {
    role: 'Основатель',
    name: 'Эмин Халилов',
    color: 'from-green-500 to-emerald-600',
    icon: Phone,
    links: [
      { label: '+7 922 798 93 65', href: 'tel:+79227989365', icon: Phone, hint: 'Позвонить', external: false },
      { label: 'Emin.khalilov.89@mail.ru', href: 'mailto:Emin.khalilov.89@mail.ru', icon: Mail, hint: 'Написать', external: false },
    ],
  },
  {
    role: 'Разработчик',
    name: 'Рафаэль Абдуллаев',
    color: 'from-sky-500 to-blue-600',
    icon: Send,
    links: [
      { label: '@RafaelAbdullayev', href: 'https://t.me/RafaelAbdullayev', icon: Send, hint: 'Написать в Telegram', external: true },
    ],
  },
];

/** Текст на случай, если сервер не ответил — раздел не должен оказаться пустым. */
const FALLBACK_TEXT =
  'Приветствуем! Мы — служба доставки технологически чистой воды «Грин Ворлд».\n\n' +
  'Мы не просто привозим воду, мы ценим ваше время. Специально для этого мы разработали ' +
  'собственную CRM-систему и умный сайт. Теперь заказ оформляется всего в 3 клика, а система ' +
  'сама помнит ваш график, присылает вежливое напоминание в SMS и рассчитывает идеальное ' +
  'время прибытия курьера.\n\n' +
  'Никаких лишних звонков и опозданий — всё работает как часы, чтобы вы думали о здоровье, ' +
  'а не о логистике.';

function About() {
  // текст берётся из настроек, чтобы его можно было менять в админке
  const [aboutText, setAboutText] = useState(FALLBACK_TEXT);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/settings/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.about_text) setAboutText(data.about_text);
      })
      .catch(() => {
        // остаёмся с текстом по умолчанию
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // абзацы разделяются пустой строкой
  const paragraphs = aboutText.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="card-on-bg rounded-3xl border border-white/60 shadow-lg p-6 sm:p-10"
      >
        {paragraphs.map((text, index) => (
          <p
            key={index}
            className={
              index === 0
                ? 'text-lg text-gray-700 leading-relaxed'
                : 'text-gray-600 leading-relaxed mt-4'
            }
          >
            {text}
          </p>
        ))}
      </motion.div>

      <h3 className="text-center font-bold text-xl text-gray-800 mt-10 mb-5">Наша команда</h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {team.map((person, index) => (
          <motion.div
            key={person.name}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.08 }}
            className={`bg-gradient-to-br ${person.color} text-white rounded-2xl p-5 flex flex-col shadow-lg`}
          >
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-white/20 shrink-0">
                <person.icon className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <div className="text-xs opacity-80">{person.role}</div>
                <div className="font-semibold text-lg truncate">{person.name}</div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {person.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-3 min-h-[48px] px-3 rounded-xl bg-white/15 hover:bg-white/25 active:scale-[0.98] transition"
                >
                  <link.icon className="w-5 h-5 shrink-0" />
                  <span className="min-w-0 grow">
                    <span className="block text-sm font-medium break-all leading-tight">{link.label}</span>
                    <span className="block text-xs opacity-75">{link.hint}</span>
                  </span>
                  <span className="opacity-70 shrink-0">→</span>
                </a>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="card-on-bg rounded-3xl border border-white/60 shadow-lg px-6 pb-6 mt-8">
        <SiteFooter dark={false} />
      </div>
    </div>
  );
}

export default About;
