import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import BackClose from '../components/BackClose';

function Reviews() {
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    fetchReviews();
    const interval = setInterval(fetchReviews, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchReviews = async () => {
    try {
      const response = await fetch('/api/reviews?approved_only=true');
      if (response.ok) {
        const data = await response.json();
        setReviewsList(data);
      }
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('❌ Войдите в систему, чтобы оставить отзыв');
      return;
    }

    if (reviewRating === 0) {
      toast.error('❌ Поставьте оценку');
      return;
    }

    setReviewSubmitting(true);

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: reviewRating,
          comment: reviewComment,
          product_id: null,
          order_id: null
        })
      });

      if (response.ok) {
        toast.success('✅ Отзыв отправлен на модерацию!');
        setReviewRating(0);
        setReviewComment('');
        fetchReviews();
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка отправки отзыва'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen app-bg">
      <nav className="bg-white/95 backdrop-blur-md shadow-lg sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 min-h-[44px]">
            <span className="font-bold text-xl text-gray-800">Грин Ворлд</span>
          </Link>
          <BackClose compact />
        </div>
      </nav>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="text-sm font-semibold text-yellow-500 tracking-wider">⭐ ОТЗЫВЫ</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Что говорят <span className="text-transparent bg-gradient-to-r from-yellow-500 to-orange-500 bg-clip-text">клиенты</span>
            </h1>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
              Ваше мнение важно для нас
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl mx-auto card-on-bg rounded-2xl shadow-lg p-6 mb-12"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="text-2xl">✍️</div>
              <div>
                <h3 className="font-semibold text-gray-800">Оставить отзыв</h3>
                <p className="text-sm text-gray-500">Поделитесь своим опытом</p>
              </div>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Ваша оценка</label>
                <div className="flex gap-2 flex-wrap">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHover(star)}
                      onMouseLeave={() => setReviewHover(0)}
                      className="flex items-center justify-center w-11 h-11 focus:outline-none active:scale-90 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-10 h-10 transition-colors ${
                          (reviewHover || reviewRating) >= star
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm text-gray-500 ml-2 self-center">
                    {reviewRating === 5 ? '⭐ Отлично!' :
                     reviewRating === 4 ? '👍 Хорошо' :
                     reviewRating === 3 ? '😐 Нормально' :
                     reviewRating === 2 ? '😕 Плохо' :
                     reviewRating === 1 ? '😡 Ужасно' : 'Выберите оценку'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ваш отзыв</label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Расскажите о своем опыте с нами..."
                  required
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitting || reviewRating === 0}
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white py-3 min-h-[48px] rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
              >
                {reviewSubmitting ? '⏳ Отправка...' : '✍️ Отправить отзыв'}
              </button>
              <p className="text-xs text-gray-400 text-center">
                * Отзывы проходят модерацию перед публикацией
              </p>
            </form>
          </motion.div>

          {reviewsList.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Пока нет отзывов</p>
              <p className="text-sm">Будьте первым!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {reviewsList.map((review, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: (index % 9) * 0.05 }}
                  className="card-on-bg rounded-2xl p-6 shadow-sm border border-white/60 hover:shadow-md transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-yellow-400 to-orange-400 flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {review.user_name?.charAt(0) || 'А'}
                    </div>
                    <div>
                      <div className="font-medium text-gray-800">{review.user_name || 'Аноним'}</div>
                      <div className="flex gap-0.5 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                  </div>
                  {review.comment && (
                    <p className="text-gray-600 mt-3 text-sm">{review.comment}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    {review.created_at ? new Date(review.created_at).toLocaleDateString('ru-RU') : 'Недавно'}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default Reviews;

