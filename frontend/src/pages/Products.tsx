import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Droplet, Heart, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import BackClose from '../components/BackClose';
import AiAssistant from '../components/AiAssistant';

interface Product {
  id: number;
  name: string;
  volume_liters: number;
  price: number;
  stock_quantity: number;
  image_url?: string | null;
  is_active: boolean;
  category?: string | null;
}

function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  // Какую фотографию показываем во весь экран. null — ни одной.
  const [zoomed, setZoomed] = useState<Product | null>(null);

  const isLoggedIn = !!localStorage.getItem('access_token');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const all = await res.json();
          // Показываем только товары (без услуг)
          const onlyProducts = all.filter((p: Product) => p.category !== 'Услуги');
          setProducts(onlyProducts);
        }
      } catch {
        toast.error('❌ Не удалось загрузить товары');
      } finally {
        setLoading(false);
      }

      // избранное подгружаем только для вошедших
      const token = localStorage.getItem('access_token');
      if (!token) return;
      try {
        const res = await fetch('/api/profile/favorites', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const list = await res.json();
          setFavorites(list.map((f: any) => f.product_id));
        }
      } catch {
        // избранное не критично — молча пропускаем
      }
    };
    load();
  }, []);

  // Пока фотография развёрнута: закрываем по Esc и придерживаем
  // страницу, чтобы она не прокручивалась под просмотром.
  useEffect(() => {
    if (!zoomed) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomed(null);
    };

    const wasOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = wasOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [zoomed]);

  const toggleFavorite = async (productId: number) => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      toast('Войдите, чтобы сохранять товары в избранное');
      navigate(`/login?next=${encodeURIComponent('/products')}`);
      return;
    }

    const inFavorites = favorites.includes(productId);
    // сразу меняем вид, не дожидаясь сервера
    setFavorites((list) => (inFavorites ? list.filter((id) => id !== productId) : [...list, productId]));

    try {
      const res = inFavorites
        ? await fetch(`/api/profile/favorites/${productId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
        : await fetch('/api/profile/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ product_id: productId }),
          });

      if (!res.ok) throw new Error();
      toast.success(inFavorites ? 'Убрано из избранного' : '❤️ Добавлено в избранное');
    } catch {
      // сервер отказал — возвращаем как было
      setFavorites((list) => (inFavorites ? [...list, productId] : list.filter((id) => id !== productId)));
      toast.error('❌ Не удалось изменить избранное');
    }
  };

  const order = (product: Product) => {
    // оформление живёт на главной — переносим туда выбранный товар
    navigate('/', { state: { openOrder: true, productId: product.id } });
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

      <section className="py-14 md:py-20">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8 md:mb-12"
          >
            <span className="text-sm font-semibold text-green-500 tracking-wider">ТОВАРЫ</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Вода и <span className="text-transparent bg-gradient-to-r from-green-500 to-blue-500 bg-clip-text">всё для неё</span>
            </h1>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
              Вода, кулеры, помпы, стаканчики и фильтры
            </p>
          </motion.div>

          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto" />
              <p className="mt-4 text-gray-500">Загрузка товаров...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-10 text-center max-w-md mx-auto">
              <Droplet className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">Товары пока не добавлены</p>
              <p className="text-sm text-gray-500 mt-1">Загляните чуть позже</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {products.map((product, index) => {
                const inStock = product.is_active && product.stock_quantity > 0;
                const isFavorite = favorites.includes(product.id);

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.08 }}
                    className={`card-on-bg rounded-3xl overflow-hidden shadow-lg border border-white/60 flex flex-col transition-all ${
                      inStock ? 'hover:shadow-2xl' : 'opacity-70'
                    }`}
                  >
                    {/* Фото товара: пропорции держим одинаковыми, чтобы карточки не прыгали */}
                    <div className="relative aspect-[4/3] bg-gradient-to-br from-blue-50 to-green-50 overflow-hidden">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          loading="lazy"
                          onClick={() => setZoomed(product)}
                          className="w-full h-full object-cover cursor-zoom-in"
                          onError={(e) => {
                            // битая ссылка не должна оставлять пустую дыру
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-7xl">{product.volume_liters > 0 ? '💧' : '📦'}</div>
                      )}

                      <span
                        className={`absolute top-3 left-3 text-white text-xs font-bold px-3 py-1 rounded-full shadow ${
                          inStock ? 'bg-gradient-to-r from-green-500 to-blue-500' : 'bg-gray-500'
                        }`}
                      >
                        {inStock ? 'В наличии' : 'Нет в наличии'}
                      </span>

                      <button
                        onClick={() => toggleFavorite(product.id)}
                        aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
                        className="absolute top-2 right-2 flex items-center justify-center w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm shadow hover:bg-white active:scale-90 transition"
                      >
                        <Heart
                          className={`w-5 h-5 transition-colors ${
                            isFavorite ? 'text-red-500 fill-red-500' : 'text-gray-400'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="p-5 flex flex-col flex-1">
                      <h3 className="text-xl font-bold text-gray-800">{product.name}</h3>
                      {/* Литры есть только у воды: у кулера или услуги их показывать нечего */}
                      {product.volume_liters > 0 && (
                        <p className="text-gray-400 text-sm mt-1">{product.volume_liters} л</p>
                      )}

                      <p className="text-3xl font-bold text-gray-800 mt-3 mb-4">
                        {product.price.toLocaleString()} ₽
                      </p>

                      <div className="mt-auto">
                        {inStock ? (
                          <button
                            onClick={() => order(product)}
                            className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl active:scale-[0.98] transition"
                          >
                            Заказать
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            disabled
                            className="w-full min-h-[48px] bg-gray-200 text-gray-500 rounded-full font-semibold cursor-not-allowed"
                          >
                            ⏳ Скоро в продаже
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {!isLoggedIn && products.length > 0 && (
            <p className="text-center text-sm text-gray-500 mt-8">
              <Link
                to="/login"
                className="inline-flex items-center min-h-[44px] px-1 text-blue-600 font-semibold hover:underline"
              >
                Войдите
              </Link>
              , чтобы сохранять товары в избранное
            </p>
          )}
        </div>
      </section>

      {/* Фотография во весь экран: закрывается нажатием в любом месте */}
      {zoomed && (
        <div
          role="dialog"
          aria-label={zoomed.name}
          onClick={() => setZoomed(null)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => setZoomed(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/20 text-white text-3xl leading-none flex items-center justify-center hover:bg-white/30 transition"
          >
            ×
          </button>

          <img
            src={zoomed.image_url || ''}
            alt={zoomed.name}
            className="max-w-full max-h-[78vh] object-contain rounded-2xl"
          />

          <p className="text-white text-lg font-semibold text-center mt-4 px-4">
            {zoomed.name}
          </p>
        </div>
      )}

      <AiAssistant />
    </div>
  );
}

export default Products;
