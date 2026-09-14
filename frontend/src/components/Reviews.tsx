import React, { useState, useEffect } from 'react';
import { Star, StarHalf, X, User, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface Review {
  id: number;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string;
  is_approved: boolean;
  created_at: string;
  product_name?: string;
}

interface ReviewsProps {
  productId?: number;
  orderId?: number;
  showForm?: boolean;
}

function Reviews({ productId, orderId, showForm = true }: ReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchReviews();
    fetchStats();
  }, [productId]);

  const fetchReviews = async () => {
    try {
      const url = productId 
        ? `/api/reviews?product_id=${productId}&approved_only=true`
        : '/api/reviews';
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setReviews(data);
      }
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const url = productId 
        ? `/api/reviews/stats?product_id=${productId}`
        : '/api/reviews/stats';
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Ошибка загрузки статистики:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast.error('❌ Войдите в систему, чтобы оставить отзыв');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: productId,
          order_id: orderId,
          rating: rating,
          comment: comment
        })
      });

      if (response.ok) {
        toast.success('✅ Отзыв отправлен на модерацию!');
        setComment('');
        setRating(5);
        fetchReviews();
        fetchStats();
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка отправки отзыва'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating: number, size: number = 16) => {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => {
          if (i < fullStars) {
            return <Star key={i} className={`w-${size/4} h-${size/4} text-yellow-400 fill-yellow-400`} />;
          } else if (i === fullStars && hasHalf) {
            return <StarHalf key={i} className={`w-${size/4} h-${size/4} text-yellow-400 fill-yellow-400`} />;
          } else {
            return <Star key={i} className={`w-${size/4} h-${size/4} text-gray-300`} />;
          }
        })}
      </div>
    );
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-500">Загрузка отзывов...</div>;
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      {/* Заголовок */}
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-gray-800">⭐ Отзывы</h3>
        {stats && stats.total > 0 && (
          <div className="flex items-center gap-4">
            <div className="text-2xl font-bold text-gray-800">{stats.average}</div>
            <div>
              {renderStars(stats.average, 20)}
              <div className="text-sm text-gray-500">{stats.total} отзывов</div>
            </div>
          </div>
        )}
      </div>

      {/* Форма отзыва */}
      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 bg-gray-50 rounded-xl p-4">
          <div className="flex items-center gap-4 mb-3">
            <span className="text-sm font-medium text-gray-700">Ваша оценка:</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="focus:outline-none"
                >
                  <Star 
                    className={`w-8 h-8 transition-colors ${
                      (hoverRating || rating) >= star 
                        ? 'text-yellow-400 fill-yellow-400' 
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-sm text-gray-500 ml-2">
              {rating === 5 ? 'Отлично!' : 
               rating === 4 ? 'Хорошо' : 
               rating === 3 ? 'Нормально' : 
               rating === 2 ? 'Плохо' : 
               rating === 1 ? 'Ужасно' : ''}
            </span>
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Расскажите о своем опыте..."
            className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            rows={3}
            required
          />

          <button
            type="submit"
            disabled={submitting}
            className="mt-3 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition disabled:opacity-50"
          >
            {submitting ? '⏳ Отправка...' : '✍️ Отправить отзыв'}
          </button>
          <p className="text-xs text-gray-400 mt-2">
            * Отзывы проходят модерацию перед публикацией
          </p>
        </form>
      )}

      {/* Список отзывов */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>Пока нет отзывов</p>
            <p className="text-sm">Будьте первым, кто оставит отзыв!</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="border-t border-gray-100 pt-4 first:border-t-0 first:pt-0">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800">{review.user_name}</span>
                    {renderStars(review.rating, 16)}
                  </div>
                  {review.product_name && (
                    <p className="text-sm text-gray-500">Товар: {review.product_name}</p>
                  )}
                </div>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(review.created_at)}
                </span>
              </div>
              {review.comment && (
                <p className="text-gray-600 mt-2">{review.comment}</p>
              )}
              {!review.is_approved && (
                <span className="text-xs text-yellow-600 mt-1 inline-block">⏳ На модерации</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Reviews;