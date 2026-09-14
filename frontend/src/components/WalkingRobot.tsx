import { useEffect, useRef, useState } from 'react';
import RobotIcon, { type RobotPose, type RobotFacing } from './RobotIcon';

/**
 * Робот, который живёт в нижней части страницы.
 *
 * Распорядок: стоит в углу лицом к посетителю около четырёх с половиной
 * минут, потом поворачивается боком, проходит один раз до другого края
 * и обратно и снова встаёт лицом. Изредка отпивает из бутылки — и стоя,
 * и на ходу, тогда шаг замирает.
 *
 * На ходу робот повёрнут туда, куда идёт: фигура отражается целиком,
 * поэтому он разворачивается, а не едет спиной вперёд. Стоя показываем
 * другой рисунок — анфас, его отражать не нужно.
 *
 * Три вещи, ради которых написано именно так:
 *
 * 1. Положение меняем напрямую в стиле узла, а не через состояние.
 *    Состояние вызывало бы перерисовку 60 раз в секунду.
 * 2. Полоса, вдоль которой он ходит, не ловит нажатия, иначе невидимая
 *    лента вдоль низа перехватывала бы клики по сайту. Ловит только
 *    сам робот.
 * 3. При скрытой вкладке цикл останавливается: незачем тратить заряд
 *    на анимацию, которую никто не видит.
 */

const REST_MS = 270_000; // сколько стоит в углу между обходами, около 4,5 минут
const FIRST_REST_MS = 6_000; // первый раз выходит быстрее, иначе посетитель его не застанет
const DRINK_EVERY_MS = 14_000;
const DRINK_MS = 2_600;
const SPEED = 0.034; // пикселей в миллисекунду, примерно 34 px/сек
const EDGE = 10;

type Mode = 'rest' | 'out' | 'back';

function WalkingRobot({ onOpen, hint }: { onOpen: (from: { x: number; y: number }) => void; hint?: string }) {
  const moverRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLSpanElement>(null);
  const shellRef = useRef<HTMLButtonElement>(null);

  const [pose, setPose] = useState<RobotPose>('idle');
  const poseRef = useRef<RobotPose>('idle');
  // стоя робот повёрнут к нам лицом, на ходу — боком
  const [facing, setFacing] = useState<RobotFacing>('front');
  const facingRef = useRef<RobotFacing>('front');

  useEffect(() => {
    const mover = moverRef.current;
    if (!mover) return;

    const homeX = () => {
      const width = shellRef.current?.offsetWidth ?? 64;
      return Math.max(EDGE, window.innerWidth - width - EDGE);
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // без движения робот просто стоит в углу
      mover.style.transform = `translateX(${homeX()}px)`;
      return;
    }

    let x = homeX();
    let dir = -1;
    let mode: Mode = 'rest';
    let modeSince = performance.now();
    let restFor = FIRST_REST_MS;

    mover.style.transform = `translateX(${x.toFixed(1)}px)`;
    if (flipRef.current) flipRef.current.style.transform = 'scaleX(1)';

    let frame = 0;
    let last = performance.now();
    const startedAt = last;

    const setPoseOnce = (next: RobotPose) => {
      if (poseRef.current !== next) {
        poseRef.current = next;
        setPose(next);
      }
    };

    const setFacingOnce = (next: RobotFacing) => {
      if (facingRef.current !== next) {
        facingRef.current = next;
        setFacing(next);
      }
    };

    const step = (now: number) => {
      const delta = Math.min(50, now - last); // после возврата во вкладку не прыгаем
      last = now;

      const drinking = (now - startedAt) % DRINK_EVERY_MS < DRINK_MS;

      if (mode === 'rest') {
        if (!drinking && now - modeSince >= restFor) {
          mode = 'out';
          dir = -1;
          restFor = REST_MS; // дальше отдыхает полным сроком
          if (flipRef.current) flipRef.current.style.transform = 'scaleX(-1)';
        }
      } else if (!drinking) {
        const limit = homeX();
        x += dir * SPEED * delta;

        if (mode === 'out' && x <= EDGE) {
          x = EDGE;
          dir = 1;
          mode = 'back';
          if (flipRef.current) flipRef.current.style.transform = 'scaleX(1)';
        } else if (mode === 'back' && x >= limit) {
          x = limit;
          mode = 'rest';
          modeSince = now;
          // встал отдыхать — показываем фигуру анфас, её отражать не нужно
          if (flipRef.current) flipRef.current.style.transform = 'scaleX(1)';
        }

        mover.style.transform = `translateX(${x.toFixed(1)}px)`;
      }

      setPoseOnce(drinking ? 'drink' : mode === 'rest' ? 'idle' : 'walk');
      // отдыхает — стоит к нам лицом; вышел на обход — повернулся боком
      setFacingOnce(mode === 'rest' ? 'front' : 'side');

      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // при смене размера окна угол сдвигается — не оставляем робота за краем
    const onResize = () => {
      const limit = homeX();
      if (x > limit) {
        x = limit;
        mover.style.transform = `translateX(${x.toFixed(1)}px)`;
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // передаём наверх точку, из которой должно вырасти окно переписки
  const handleClick = () => {
    const box = shellRef.current?.getBoundingClientRect();
    onOpen(box ? { x: box.left + box.width / 2, y: box.top + box.height * 0.3 } : { x: window.innerWidth, y: window.innerHeight });
  };

  return (
    <div
      ref={moverRef}
      className="walking-robot pointer-events-none fixed bottom-1 left-0 z-[60] will-change-transform"
      style={{ transform: 'translateX(24px)' }}
    >
      {hint && (
        <div
          className="pointer-events-none absolute bottom-full right-0 mb-1 w-max max-w-[220px] rounded-2xl rounded-br-sm
            bg-white px-3 py-2 text-sm text-gray-700 shadow-xl ring-1 ring-black/5"
        >
          {hint}
        </div>
      )}

      <button
        ref={shellRef}
        onClick={handleClick}
        aria-label="Открыть чат с помощником"
        title="Задайте вопрос помощнику"
        /*
          Две тени сразу — светлый контур вплотную и мягкая тёмная под ним.
          Одной тёмной мало: робот ходит и по светлым участкам страницы,
          и по тёмному подвалу, где синий корпус сливался.
        */
        className="pointer-events-auto block h-16 w-16 sm:h-20 sm:w-20 cursor-pointer
          text-blue-500 transition-transform hover:scale-110 active:scale-95
          [filter:drop-shadow(0_0_1.5px_rgba(255,255,255,0.65))_drop-shadow(0_3px_6px_rgba(0,0,0,0.4))]"
      >
        <span ref={flipRef} className="block origin-center">
          <RobotIcon className="h-full w-full" pose={pose} facing={facing} watch />
        </span>
      </button>

      {/* тень под ногами: подсказывает, что робот стоит на странице, а не висит */}
      <div className="mx-auto h-1.5 w-10 rounded-[50%] bg-black/25 blur-[2px] sm:w-12" />
    </div>
  );
}

export default WalkingRobot;
