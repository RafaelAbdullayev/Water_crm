import { useEffect, useState } from 'react';
import { MapPin, Clock, Mail } from 'lucide-react';

/**
 * Подвал сайта.
 *
 * Адрес, часы работы и почту берём из настроек магазина, чтобы их можно
 * было менять в админке, а не в коде. Пока ответ не пришёл — показываем
 * те же значения по умолчанию, что заданы на сервере: подвал не должен
 * мигать пустотой, если запрос задержался или не прошёл.
 */

const FALLBACK = {
  company_name: 'Грин Ворлд',
  address: 'г. Сургут, ул. Быстринская, д. 17, пом. 17',
  work_hours: 'Ежедневно с 09:00 до 21:00',
  email: '',
};

function SiteFooter({ dark = true }: { dark?: boolean }) {
  const [info, setInfo] = useState(FALLBACK);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/admin/settings/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setInfo({
          company_name: data.company_name || FALLBACK.company_name,
          address: data.address || FALLBACK.address,
          work_hours: data.work_hours || FALLBACK.work_hours,
          email: data.email || '',
        });
      })
      .catch(() => {
        // значения по умолчанию уже показаны — молча остаёмся с ними
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const muted = dark ? 'text-gray-400' : 'text-gray-500';
  const strong = dark ? 'text-gray-200' : 'text-gray-700';
  const line = dark ? 'border-white/10' : 'border-gray-200';

  return (
    <div className={`mt-10 pt-8 border-t ${line}`}>
      <div className="flex flex-col items-center gap-3 text-center">
        {info.address && (
          <p className={`flex items-start justify-center gap-2 text-sm ${strong}`}>
            <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{info.address}</span>
          </p>
        )}

        {info.work_hours && (
          <p className={`flex items-center justify-center gap-2 text-sm ${muted}`}>
            <Clock className="w-4 h-4 shrink-0" />
            <span>{info.work_hours}</span>
          </p>
        )}

        {info.email && (
          <a
            href={`mailto:${info.email}`}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl text-sm ${muted} hover:${strong} transition`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span className="break-all">{info.email}</span>
          </a>
        )}

        <p className={`text-xs ${muted}`}>
          © {new Date().getFullYear()} {info.company_name}. Все права защищены.
        </p>
      </div>
    </div>
  );
}

export default SiteFooter;
