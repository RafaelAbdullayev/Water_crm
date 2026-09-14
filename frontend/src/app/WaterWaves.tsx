import { useMemo } from 'react';

/**
 * Живая вода: несколько волн, плывущих с разной скоростью.
 *
 * Волна — обычная синусоида, нарисованная дважды подряд. Дорожка едет
 * ровно на половину своей ширины, поэтому кадр стыкуется сам с собой
 * и шва не видно, сколько бы волна ни шла.
 *
 * Всё рисуется средствами браузера: ни картинок, ни сценариев в кадре.
 * Двигаются только трансформации — телефон это тянет без нагрева.
 */

const WIDTH = 400;
const HEIGHT = 60;

/** Синусоида от 0 до двух ширин, замкнутая вниз — получается волна с заливкой */
function wavePath(base: number, amplitude: number, phase: number): string {
  const points: string[] = [];
  for (let x = 0; x <= WIDTH * 2; x += 8) {
    const y = base + amplitude * Math.sin((2 * Math.PI * x) / WIDTH + phase);
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M${points.join(' L')} L${WIDTH * 2},${HEIGHT} L0,${HEIGHT} Z`;
}

/** Слои: дальние медленнее и бледнее — так видно глубину */
const LAYERS = [
  { base: 26, amplitude: 6, phase: 4.2, seconds: 19, className: 'opacity-25' },
  { base: 30, amplitude: 8, phase: 2.1, seconds: 13, className: 'opacity-40' },
  { base: 32, amplitude: 11, phase: 0, seconds: 9, className: 'opacity-70' },
];

/** Пузырьки: разный размер, место и задержка — иначе они идут строем */
const BUBBLES = [
  { left: '12%', size: 6, delay: 0 },
  { left: '28%', size: 4, delay: 2.6 },
  { left: '54%', size: 7, delay: 1.3 },
  { left: '71%', size: 5, delay: 4.1 },
  { left: '88%', size: 4, delay: 3.2 },
];

function WaterWaves({
  className = '',
  /** Цвет волн. По умолчанию — цвет страницы, чтобы волна «вырезала» край блока */
  tone = 'text-page',
  height = 'h-16',
}: {
  className?: string;
  tone?: string;
  height?: string;
}) {
  const paths = useMemo(
    () => LAYERS.map((layer) => ({ ...layer, d: wavePath(layer.base, layer.amplitude, layer.phase) })),
    [],
  );

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 ${height} overflow-hidden ${tone} ${className}`}
      aria-hidden="true"
    >
      {paths.map((layer) => (
        <svg
          key={layer.seconds}
          className={`water-wave absolute inset-y-0 left-0 h-full ${layer.className}`}
          style={{ animationDuration: `${layer.seconds}s`, width: '200%' }}
          viewBox={`0 0 ${WIDTH * 2} ${HEIGHT}`}
          preserveAspectRatio="none"
        >
          <path d={layer.d} fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

/**
 * Пузырьки, всплывающие по всей высоте блока.
 *
 * Отдельно от волн: волны обрезаны нижней полосой, а пузырьки должны
 * подниматься через всю картинку.
 */
export function WaterBubbles({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {BUBBLES.map((bubble) => (
        <span
          key={bubble.left}
          className="water-bubble absolute bottom-4 rounded-full bg-white/40"
          style={{
            left: bubble.left,
            width: bubble.size,
            height: bubble.size,
            animationDelay: `${bubble.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export default WaterWaves;
