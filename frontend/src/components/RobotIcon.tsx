import { useEffect, useRef } from 'react';

/**
 * Робот-помощник в двух видах.
 *
 * АНФАС — когда стоит: два глаза, улыбка, повёрнут к посетителю.
 * ПРОФИЛЬ — когда идёт: анфас шагать нельзя, при отзеркаливании
 * получалось, будто фигура едет боком.
 *
 * Походка: ноги качаются от бедра в противофазе, руки — навстречу
 * ногам, корпус подпрыгивает дважды за шаг. Шаг длится 0,7 секунды,
 * поэтому движение непрерывное.
 *
 * Стоя робот тоже живой: дышит, переступает, оглядывается и моргает.
 * Полностью замерший на пару минут, он читался как картинка.
 *
 * Что делать и куда смотреть, задаётся снаружи через pose и facing.
 */

export type RobotPose = 'walk' | 'drink' | 'idle';
export type RobotFacing = 'front' | 'side';

function RobotIcon({
  className = '',
  pose = 'idle',
  facing = 'side',
  watch = false,
}: {
  className?: string;
  /** что робот делает: идёт, пьёт или просто стоит */
  pose?: RobotPose;
  /** повёрнут к нам лицом или боком; лицом он стоит, боком идёт */
  facing?: RobotFacing;
  /** следить ли зрачком за указателем */
  watch?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const pupilRef = useRef<SVGGElement>(null);
  const pupilFrontRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (!watch) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;

    const aim = (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;

      const box = svg.getBoundingClientRect();
      if (!box.width) return;

      const dx = clientX - (box.left + box.width / 2);
      const dy = clientY - (box.top + box.height * 0.35);
      const distance = Math.hypot(dx, dy) || 1;

      // чем ближе указатель, тем меньше смещение: рядом с роботом
      // зрачок иначе дёргается в крайние положения
      const strength = Math.min(1, distance / 200);
      const shift = `translate(${((dx / distance) * 1.2 * strength).toFixed(2)}px, ${((dy / distance) * 1.1 * strength).toFixed(2)}px)`;

      // на экране видна только одна фигура, но зрачки двигаем у обеих:
      // так при смене вида взгляд уже стоит в нужную сторону
      if (pupilRef.current) pupilRef.current.style.transform = shift;
      if (pupilFrontRef.current) pupilFrontRef.current.style.transform = shift;
    };

    // обрабатываем не чаще кадра отрисовки, иначе на каждый пиксель
    // пути указателя шли бы лишние вычисления
    const onMove = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        aim(event.clientX, event.clientY);
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [watch]);

  const walking = pose === 'walk';
  const drinking = pose === 'drink';
  // лицом робот стоит, боком — идёт. На ходу разворот к нам был бы странным
  const front = facing === 'front' && pose !== 'walk';

  return (
    <svg ref={svgRef} viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <style>{`
        /* ШАГ. Ноги качаются от бедра навстречу друг другу */
        @keyframes rbs-leg-near {
          0%, 100% { transform: rotate(24deg); }
          50%      { transform: rotate(-24deg); }
        }
        @keyframes rbs-leg-far {
          0%, 100% { transform: rotate(-24deg); }
          50%      { transform: rotate(24deg); }
        }
        /* Руки идут навстречу ногам — так ходят на самом деле */
        @keyframes rbs-arm-near {
          0%, 100% { transform: rotate(-18deg); }
          50%      { transform: rotate(18deg); }
        }
        @keyframes rbs-arm-far {
          0%, 100% { transform: rotate(18deg); }
          50%      { transform: rotate(-18deg); }
        }
        /* Корпус подпрыгивает дважды за шаг: по разу на каждую ногу */
        @keyframes rbs-bob {
          0%, 50%, 100% { transform: translateY(0); }
          25%, 75%      { transform: translateY(-1.3px); }
        }

        /* ПИТЬЁ. Рука поднимается, бутылка приходит ко рту */
        @keyframes rbs-drink-arm {
          0%        { transform: rotate(0deg); }
          25%, 80%  { transform: rotate(-118deg); }
          100%      { transform: rotate(0deg); }
        }
        @keyframes rbs-drink-head {
          0%        { transform: rotate(0deg); }
          25%, 80%  { transform: rotate(-12deg); }
          100%      { transform: rotate(0deg); }
        }
        @keyframes rbs-drink-water {
          0%, 20%   { transform: scaleY(1); }
          75%       { transform: scaleY(0.18); }
          100%      { transform: scaleY(1); }
        }
        @keyframes rbs-drink-eye {
          0%, 18%   { transform: scaleY(1); }
          28%, 78%  { transform: scaleY(0.15); }
          92%, 100% { transform: scaleY(1); }
        }

        /*
          СТОЯНКА в профиль. Нужна на случай, когда робот остановился
          попить по дороге: разворачивать его к нам на полсекунды было бы
          дёрганьем. Полностью замереть тоже нельзя — фигура выглядит
          картинкой, поэтому он дышит, переступает и оглядывается.
        */
        @keyframes rbs-breathe {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-1px); }
        }
        @keyframes rbs-shift-near {
          0%, 62%, 100% { transform: rotate(0deg); }
          70%, 82%      { transform: rotate(7deg); }
        }
        @keyframes rbs-shift-far {
          0%, 62%, 100% { transform: rotate(0deg); }
          70%, 82%      { transform: rotate(-5deg); }
        }
        @keyframes rbs-look {
          0%, 30%, 100% { transform: rotate(0deg); }
          38%, 50%      { transform: rotate(-9deg); }
          64%, 74%      { transform: rotate(5deg); }
        }
        @keyframes rbs-sway {
          0%, 100% { transform: rotate(0deg); }
          50%      { transform: rotate(-6deg); }
        }

        @keyframes rbs-blink {
          0%, 94%, 100% { transform: scaleY(1); }
          97%           { transform: scaleY(0.1); }
        }
        @keyframes rbs-antenna {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0.35; }
        }

        .rbs-dot { animation: rbs-antenna 2s ease-in-out infinite; }

        /* походка включается только когда робот идёт */
        .rbs-walk .rbs-leg-near { animation: rbs-leg-near .7s ease-in-out infinite; }
        .rbs-walk .rbs-leg-far  { animation: rbs-leg-far  .7s ease-in-out infinite; }
        .rbs-walk .rbs-arm-near { animation: rbs-arm-near .7s ease-in-out infinite; }
        .rbs-walk .rbs-arm-far  { animation: rbs-arm-far  .7s ease-in-out infinite; }
        .rbs-walk .rbs-bob      { animation: rbs-bob      .7s ease-in-out infinite; }
        .rbs-walk .rbs-eye      { animation: rbs-blink    5s ease-in-out infinite; }

        /* при питье походка замирает, работает только рука с бутылкой */
        .rbs-drink .rbs-arm-near { animation: rbs-drink-arm   2.6s ease-in-out infinite; }
        .rbs-drink .rbs-head     { animation: rbs-drink-head  2.6s ease-in-out infinite; }
        .rbs-drink .rbs-water    { animation: rbs-drink-water 2.6s ease-in-out infinite; }
        .rbs-drink .rbs-eye      { animation: rbs-drink-eye   2.6s ease-in-out infinite; }

        /* стоя робот дышит, переступает и оглядывается — иначе выглядит картинкой */
        .rbs-idle .rbs-bob      { animation: rbs-breathe    3.4s ease-in-out infinite; }
        .rbs-idle .rbs-head     { animation: rbs-look       11s  ease-in-out infinite; }
        .rbs-idle .rbs-leg-near { animation: rbs-shift-near 7s   ease-in-out infinite; }
        .rbs-idle .rbs-leg-far  { animation: rbs-shift-far  7s   ease-in-out infinite; }
        .rbs-idle .rbs-arm-far  { animation: rbs-sway       5.2s ease-in-out infinite; }
        .rbs-idle .rbs-eye      { animation: rbs-blink      3.5s ease-in-out infinite; }

        .rbs-leg-near { transform-origin: 33px 45px; }
        .rbs-leg-far  { transform-origin: 29px 45px; }
        .rbs-arm-near { transform-origin: 34px 34px; }
        .rbs-arm-far  { transform-origin: 30px 34px; }
        .rbs-bob      { transform-origin: 32px 45px; }
        .rbs-head     { transform-origin: 30px 32px; }
        .rbs-water    { transform-origin: 36px 56px; }
        .rbs-eye      { transform-origin: 41px 22px; }
        .rbs-pupil    { transition: transform .12s ease-out; }

        /* ===== ФИГУРА АНФАС: робот стоит лицом к посетителю ===== */
        @keyframes rbf-breathe {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-1px); }
        }
        @keyframes rbf-tilt {
          0%, 34%, 100% { transform: rotate(0deg); }
          42%, 54%      { transform: rotate(-6deg); }
          68%, 80%      { transform: rotate(5deg); }
        }
        @keyframes rbf-arm-l {
          0%, 100% { transform: rotate(0deg); }
          50%      { transform: rotate(7deg); }
        }
        @keyframes rbf-arm-r {
          0%, 100% { transform: rotate(0deg); }
          50%      { transform: rotate(-7deg); }
        }
        @keyframes rbf-blink {
          0%, 92%, 100% { transform: scaleY(1); }
          96%           { transform: scaleY(0.1); }
        }
        /* Питьё анфас: бутылка приходит ко рту в середине лица */
        @keyframes rbf-drink-arm {
          0%        { transform: translate(0, 0) rotate(0deg); }
          25%, 80%  { transform: translate(-12px, -19px) rotate(-150deg); }
          100%      { transform: translate(0, 0) rotate(0deg); }
        }
        @keyframes rbf-drink-head {
          0%        { transform: rotate(0deg) translateY(0); }
          25%, 80%  { transform: rotate(0deg) translateY(-1.5px); }
          100%      { transform: rotate(0deg) translateY(0); }
        }

        .rbf-idle .rbf-body  { animation: rbf-breathe 3.4s ease-in-out infinite; }
        .rbf-idle .rbf-head  { animation: rbf-tilt    12s  ease-in-out infinite; }
        .rbf-idle .rbf-arm-l { animation: rbf-arm-l   4.6s ease-in-out infinite; }
        .rbf-idle .rbf-arm-r { animation: rbf-arm-r   4.6s ease-in-out infinite; }
        .rbf-idle .rbf-eyes  { animation: rbf-blink   3.6s ease-in-out infinite; }

        .rbf-drink .rbf-arm-r { animation: rbf-drink-arm  2.6s ease-in-out infinite; }
        .rbf-drink .rbf-head  { animation: rbf-drink-head 2.6s ease-in-out infinite; }
        .rbf-drink .rbf-water { animation: rbs-drink-water 2.6s ease-in-out infinite; }
        .rbf-drink .rbf-eyes  { animation: rbs-drink-eye   2.6s ease-in-out infinite; }

        .rbf-body  { transform-origin: 32px 50px; }
        .rbf-head  { transform-origin: 32px 36px; }
        .rbf-arm-l { transform-origin: 22px 38px; }
        .rbf-arm-r { transform-origin: 44.5px 49px; }
        .rbf-eyes  { transform-origin: 32px 23px; }
        .rbf-water { transform-origin: 44.5px 58px; }

        @media (prefers-reduced-motion: reduce) {
          svg * { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* ===== АНФАС: так робот стоит, когда отдыхает ===== */}
      {front && (
        <g className={drinking ? 'rbf-drink' : 'rbf-idle'}>
          {/* ноги */}
          <rect x="25" y="49" width="6" height="9" rx="3" fill="currentColor" opacity="0.8" />
          <rect x="33" y="49" width="6" height="9" rx="3" fill="currentColor" opacity="0.8" />
          <rect x="23.5" y="56" width="9" height="4" rx="2" fill="currentColor" opacity="0.8" />
          <rect x="31.5" y="56" width="9" height="4" rx="2" fill="currentColor" opacity="0.8" />

          <g className="rbf-body">
            {/* левая рука */}
            <g className="rbf-arm-l">
              <rect x="19.5" y="37" width="4.6" height="12" rx="2.3" fill="currentColor" opacity="0.8" />
            </g>

            {/* корпус */}
            <rect x="23" y="35" width="18" height="15" rx="6" fill="currentColor" opacity="0.92" />

            {/* голова анфас */}
            <g className="rbf-head">
              <line x1="32" y1="12" x2="32" y2="8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
              <circle className="rbs-dot" cx="32" cy="6" r="2.8" fill="#4ade80" />

              <rect x="17" y="11" width="30" height="24" rx="9" fill="currentColor" opacity="0.96" />
              <rect x="21" y="15" width="22" height="16" rx="6" fill="#0f172a" opacity="0.88" />

              {/* два глаза — робот смотрит прямо на посетителя */}
              <g className="rbf-eyes">
                <circle cx="27" cy="22.5" r="3.2" fill="#4ade80" />
                <circle cx="37" cy="22.5" r="3.2" fill="#4ade80" />
                <g className="rbs-pupil" ref={pupilFrontRef}>
                  <circle cx="27" cy="22.5" r="1.4" fill="#0f172a" />
                  <circle cx="37" cy="22.5" r="1.4" fill="#0f172a" />
                </g>
              </g>

              <path d="M28.5 27.5 Q32 29.8 35.5 27.5" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.75" />

              {/* уши-наушники по бокам */}
              <rect x="13.5" y="17" width="4" height="10" rx="2" fill="currentColor" opacity="0.7" />
              <rect x="46.5" y="17" width="4" height="10" rx="2" fill="currentColor" opacity="0.7" />
            </g>
          </g>

          {/* правая рука с бутылкой — она поднимается ко рту */}
          <g className="rbf-arm-r">
            <rect x="40" y="37" width="4.6" height="12" rx="2.3" fill="currentColor" opacity="0.85" />
            <rect x="40" y="48" width="8.5" height="12.5" rx="2.8" fill="#ffffff" opacity="0.96" />
            <rect className="rbf-water" x="41" y="49.1" width="6.5" height="10.3" rx="2.2" fill="#0284c7" />
            <rect x="42.2" y="45.1" width="4.2" height="3.4" rx="1.1" fill="#f59e0b" />
          </g>
        </g>
      )}

      {/* ===== ПРОФИЛЬ: так робот идёт ===== */}
      {/* прячем через display, а не размонтированием: так при смене вида
          не пересоздаются узлы и анимации не начинаются с нуля */}
      <g
        className={drinking ? 'rbs-drink' : walking ? 'rbs-walk' : 'rbs-idle'}
        style={front ? { display: 'none' } : undefined}
      >
        {/* ДАЛЬНЯЯ нога и рука — темнее, они за корпусом */}
        <g className="rbs-leg-far">
          <rect x="26.5" y="44" width="5" height="13" rx="2.5" fill="currentColor" opacity="0.45" />
          <rect x="25.5" y="54.5" width="8" height="4" rx="2" fill="currentColor" opacity="0.45" />
        </g>

        <g className="rbs-bob">
          <g className="rbs-arm-far">
            <rect x="28" y="33" width="4.2" height="12" rx="2.1" fill="currentColor" opacity="0.5" />
          </g>

          {/* КОРПУС */}
          <rect x="24" y="31" width="16" height="16" rx="6" fill="currentColor" opacity="0.92" />

          {/* ГОЛОВА в профиль: козырёк-визор смотрит вперёд, вправо */}
          <g className="rbs-head">
            <line x1="27" y1="12" x2="27" y2="8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
            <circle className="rbs-dot" cx="27" cy="6" r="2.8" fill="#4ade80" />

            <rect x="21" y="11" width="24" height="21" rx="8" fill="currentColor" opacity="0.96" />
            {/* визор смещён к лицевой стороне */}
            <rect x="30" y="15" width="14" height="13" rx="5" fill="#0f172a" opacity="0.88" />

            {/* один глаз — мы смотрим на робота сбоку */}
            <g className="rbs-eye">
              <circle cx="38.5" cy="21.5" r="3.2" fill="#4ade80" />
              <g className="rbs-pupil" ref={pupilRef}>
                <circle cx="39.2" cy="21.5" r="1.4" fill="#0f172a" />
              </g>
            </g>

            {/* рот у переднего края визора — к нему и приходит бутылка */}
            <path d="M41.5 26.5 Q43 27.6 44 26.6" stroke="#4ade80" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.75" />

            {/* ухо-наушник на дальней стороне головы */}
            <rect x="18.5" y="17" width="4" height="9" rx="2" fill="currentColor" opacity="0.7" />
          </g>
        </g>

        {/* БЛИЖНЯЯ нога — светлее и поверх корпуса */}
        <g className="rbs-leg-near">
          <rect x="30.5" y="44" width="5.5" height="13" rx="2.7" fill="currentColor" opacity="0.85" />
          <rect x="29.5" y="54.5" width="9" height="4.5" rx="2.2" fill="currentColor" opacity="0.85" />
        </g>

        {/* БЛИЖНЯЯ рука с бутылкой — она же поднимается при питье */}
        <g className="rbs-arm-near">
          <rect x="32" y="33" width="4.6" height="12" rx="2.3" fill="currentColor" opacity="0.85" />

          {/*
            Бутылка. Белый корпус, насыщенно-синяя вода, оранжевая крышка:
            робот ходит и по светлым участкам страницы, и по тёмному
            подвалу, а бледная бутылка терялась на обоих.
          */}
          <rect x="31" y="44.5" width="8.5" height="12.5" rx="2.8" fill="#ffffff" opacity="0.96" />
          <rect className="rbs-water" x="32" y="45.6" width="6.5" height="10.3" rx="2.2" fill="#0284c7" />
          <rect x="33.2" y="41.6" width="4.2" height="3.4" rx="1.1" fill="#f59e0b" />
        </g>
      </g>
    </svg>
  );
}

export default RobotIcon;
