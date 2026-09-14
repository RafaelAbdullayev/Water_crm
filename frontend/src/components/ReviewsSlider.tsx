import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Слайдер отзывов.
 * Автопрокрутка раз в 5 секунд, пауза при наведении мыши и при открытой карточке.
 * Показывает 1 отзыв на телефоне, 2 на планшете и 3 на десктопе.
 */

export interface Review {
  id?: number;
  user_name?: string;
  comment?: string;
  rating: number;
  created_at?: string;
}

const AUTOPLAY_MS = 5000;

/** Сколько карточек помещается на текущей ширине экрана */
function usePerPage() {
  const [perPage, setPerPage] = useState(1);

  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      setPerPage(w >= 1024 ? 3 : w >= 768 ? 2 : 1);
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);

  return perPage;
}

function Stars({ rating, size = 'w-4 h-4' }: { rating: number; size?: string }) {
  return (
    <div className="flex gap-0.5" aria-label={`Оценка ${rating} из 5`}>
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`${size} ${i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
        />
      ))}
    </div>
  );
}

function ReviewsSlider({ reviews }: { reviews: Review[] }) {
  const perPage = usePerPage();
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState<Review | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Страховка от дублей: один и тот же отзыв не должен попасть в список дважды
  const uniqueReviews = useMemo(() => {
    const seen = new Set<string>();
    return reviews.filter((r, i) => {
      const key = r.id != null ? `id:${r.id}` : `i:${i}:${r.user_name}:${r.comment}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [reviews]);

  const pageCount = Math.max(1, Math.ceil(uniqueReviews.length / perPage));

  // Если экран стал шире и страниц теперь меньше — не зависаем на несуществующей
  useEffect(() => {
    setPage((p) => (p >= pageCount ? 0 : p));
  }, [pageCount]);

  const goTo = useCallback((next: number, dir: number) => {
    setDirection(dir);
    setPage(((next % pageCount) + pageCount) % pageCount);
  }, [pageCount]);

  const next = useCallback(() => goTo(page + 1, 1), [goTo, page]);
  const prev = useCallback(() => goTo(page - 1, -1), [goTo, page]);

  // Автопрокрутка: стоит на паузе при наведении и когда открыт полный текст
  useEffect(() => {
    if (paused || expanded || pageCount <= 1) return;

    timerRef.current = setInterval(() => {
      setDirection(1);
      setPage((p) => (p + 1) % pageCount);
    }, AUTOPLAY_MS);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused, expanded, pageCount]);

  // Escape закрывает раскрытый отзыв
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  if (uniqueReviews.length === 0) {
    return (
      <div className="text-center py-10">
        <div className="text-4xl mb-3">💬</div>
        <p className="text-gray-600 font-medium">Пока нет отзывов. Будьте первым!</p>
        <a
          href="/reviews"
          className="inline-flex items-center justify-center min-h-[48px] px-6 mt-4 rounded-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold shadow-lg active:scale-95 transition"
        >
          Оставить отзыв
        </a>
      </div>
    );
  }

  const visible = uniqueReviews.slice(page * perPage, page * perPage + perPage);

  const formatDate = (value?: string) =>
    value ? new Date(value).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

  return (
    <>
      <div
        className="relative"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Полоса карточек */}
        <div className="overflow-hidden px-1 py-2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={page}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${perPage}, minmax(0, 1fr))` }}
            >
              {visible.map((review, i) => {
                const long = (review.comment || '').length > 140;
                return (
                  <button
                    key={review.id ?? `${page}-${i}`}
                    type="button"
                    onClick={() => long && setExpanded(review)}
                    className={`text-left bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-md border border-white/60 flex flex-col min-h-[180px] transition ${
                      long ? 'hover:shadow-xl active:scale-[0.99] cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white font-bold shrink-0">
                        {review.user_name?.charAt(0)?.toUpperCase() || 'А'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-gray-800 truncate">
                          {review.user_name || 'Аноним'}
                        </div>
                        <Stars rating={review.rating} />
                      </div>
                    </div>

                    {review.comment && (
                      <p className="text-gray-600 mt-3 text-sm leading-relaxed line-clamp-4 flex-1">
                        {review.comment}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <span className="text-xs text-gray-400">{formatDate(review.created_at)}</span>
                      {long && <span className="text-xs font-semibold text-blue-600">Читать целиком</span>}
                    </div>
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Стрелки — только когда есть что листать */}
        {pageCount > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Предыдущие отзывы"
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 sm:-translate-x-4 flex items-center justify-center w-11 h-11 rounded-full bg-white shadow-lg text-gray-600 hover:text-gray-900 active:scale-90 transition"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Следующие отзывы"
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1 sm:translate-x-4 flex items-center justify-center w-11 h-11 rounded-full bg-white shadow-lg text-gray-600 hover:text-gray-900 active:scale-90 transition"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Индикаторы и счётчик */}
      {pageCount > 1 && (
        <div className="flex flex-col items-center gap-2 mt-6">
          <div className="flex items-center gap-2">
            {[...Array(pageCount)].map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i, i > page ? 1 : -1)}
                aria-label={`Перейти к странице ${i + 1}`}
                // сама точка маленькая, но нажимаемая область — 44px,
                // иначе в неё трудно попасть пальцем
                className="flex items-center justify-center w-11 h-11 -mx-2"
              >
                <span
                  className={`block rounded-full transition-all ${
                    i === page ? 'w-6 h-2 bg-yellow-500' : 'w-2 h-2 bg-gray-300 hover:bg-gray-400'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-500">
            {page + 1} из {pageCount} · всего отзывов: {uniqueReviews.length}
          </span>
        </div>
      )}

      {/* Полный текст отзыва */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[70] flex items-center justify-center p-4"
            onClick={() => setExpanded(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white font-bold shrink-0">
                    {expanded.user_name?.charAt(0)?.toUpperCase() || 'А'}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-gray-800 truncate">{expanded.user_name || 'Аноним'}</div>
                    <Stars rating={expanded.rating} />
                  </div>
                </div>
                <button
                  onClick={() => setExpanded(null)}
                  aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-gray-400 hover:bg-gray-100 active:scale-95 transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <p className="text-gray-700 leading-relaxed whitespace-pre-line">{expanded.comment}</p>
              <p className="text-xs text-gray-400 mt-4">{formatDate(expanded.created_at)}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default ReviewsSlider;
