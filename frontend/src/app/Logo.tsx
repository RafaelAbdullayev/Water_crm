import { useEffect, useState } from 'react';
import { useSettings } from './settings';

/**
 * Знак компании: бутыль и фура на фоне города.
 *
 * Рисуется вектором, а не картинкой: остаётся чётким на любом экране,
 * фон прозрачный по определению, а цвет берётся от текста — значит,
 * знак одинаково читается и на синей шапке, и на светлой карточке,
 * и в тёмной теме.
 *
 * Если администратор загрузил свой логотип, приложение показывает его,
 * а этот остаётся запасным — смотрите AppLogo ниже.
 */

function LogoMark({ className = 'w-28 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 132 62"
      className={className}
      fill="none"
      role="img"
      aria-label="Доставка воды"
    >
      {/* Город позади. Дома заканчиваются на уровне крыши прицепа, поэтому
          не просвечивают сквозь фуру и не превращаются в полосы. */}
      <g opacity="0.14" fill="currentColor">
        <rect x="50" y="13" width="9" height="7" />
        <rect x="61" y="9" width="7" height="11" />
        <rect x="70" y="15" width="10" height="5" />
        <rect x="82" y="12" width="7" height="8" />
      </g>

      {/* ===== Бутыль ===== */}
      <g fill="currentColor">
        {/* пробка и горлышко */}
        <rect x="15" y="2" width="12" height="6" rx="1.5" />
        <rect x="17.5" y="8" width="7" height="4" />
        {/* Корпус собран из трёх поясов с просветами между ними: просвет
            показывает фон и читается как ребро жёсткости при любом цвете.
            Линией того же цвета поверх корпуса ребро видно не было бы. */}
        <path d="M17.5 12h7c4.4 0 8 3.3 8 7.4V24H9.5v-4.6c0-4.1 3.6-7.4 8-7.4z" />
        <rect x="9.5" y="27" width="23" height="11" />
        <path d="M9.5 41h23v8.4c0 2.5-2 4.6-4.6 4.6H14.1c-2.5 0-4.6-2-4.6-4.6V41z" />
      </g>

      {/* ===== Фура ===== */}
      <g fill="currentColor">
        {/* Полуприцеп */}
        <rect x="44" y="20" width="50" height="24" rx="2" />
        {/* Кабина: крыша выше прицепа, капот со скосом */}
        <path d="M97 15h15.5c1.7 0 3.2.9 4 2.4l5.5 9.6v17H97V15z" />
        {/* Сцепка между прицепом и кабиной */}
        <rect x="94" y="30" width="3" height="8" />
      </g>

      {/* Лобовое стекло */}
      <path
        d="M100 18h11.6c.8 0 1.5.4 1.9 1.1l4 7H100V18z"
        fill="currentColor"
        opacity="0.32"
      />
      {/* Полоса по борту прицепа */}
      <rect x="44" y="29" width="50" height="4" fill="currentColor" opacity="0.3" />

      {/* Колёса: наполовину утоплены под кузов, стоят на дороге */}
      <g fill="currentColor">
        <circle cx="57" cy="47" r="6" />
        <circle cx="71" cy="47" r="6" />
        <circle cx="110" cy="47" r="6.5" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="2.2" opacity="0.3">
        <circle cx="57" cy="47" r="2.6" />
        <circle cx="71" cy="47" r="2.6" />
        <circle cx="110" cy="47" r="2.8" />
      </g>

      {/* Дорога */}
      <path
        d="M6 54h120"
        stroke="currentColor"
        strokeWidth="2.4"
        opacity="0.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Логотип приложения: сначала тот, что загрузил администратор,
 * иначе нарисованный знак.
 *
 * Загруженная картинка может не загрузиться — тогда молча показываем
 * запасной знак, а не пустое место на видном экране.
 */
export function AppLogo({ className = 'h-12 w-auto' }: { className?: string }) {
  const settings = useSettings();
  const [broken, setBroken] = useState(false);
  const uploaded = (settings.app_logo || '').trim();

  useEffect(() => setBroken(false), [uploaded]);

  if (!uploaded || broken) {
    return <LogoMark className={className} />;
  }

  return (
    <img
      src={uploaded}
      alt={settings.company_name || 'Логотип'}
      className={`${className} object-contain`}
      onError={() => setBroken(true)}
    />
  );
}

export default LogoMark;
