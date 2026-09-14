import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import BackClose from '../components/BackClose';
import AiAssistant from '../components/AiAssistant';

interface Product {
  id: number;
  name: string;
  description?: string | null;
  volume_liters: number;
  price: number;
  stock_quantity: number;
  image_url?: string | null;
  is_active: boolean;
  category?: string | null;
}

function Services() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoomed, setZoomed] = useState<Product | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const all = await res.json();
          // Показываем только услуги
          const onlyServices = all.filter((p: Product) => p.category === 'Услуги' && p.is_active);
          console.log('Все продукты:', all);
          console.log('Услуги:', onlyServices);
          setServices(onlyServices);
        }
      } catch {
        toast.error('❌ Не удалось загрузить услуги');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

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

  const order = (service: Product) => {
    navigate('/', { state: { openOrder: true, productId: service.id } });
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
            <span className="text-sm font-semibold text-purple-500 tracking-wider">СЕРВИС</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Наши <span className="text-transparent bg-gradient-to-r from-purple-500 to-blue-500 bg-clip-text">услуги</span>
            </h1>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
              Профессиональное обслуживание вашего оборудования
            </p>
          </motion.div>

          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto" />
              <p className="mt-4 text-gray-500">Загрузка услуг...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="card-on-bg rounded-2xl border border-white/60 shadow-sm p-10 text-center max-w-md mx-auto">
              <Wrench className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">Услуги пока не добавлены</p>
              <p className="text-sm text-gray-500 mt-1">Загляните чуть позже</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {services.map((service, index) => (
                <motion.div
                  key={service.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="card-on-bg rounded-3xl overflow-hidden shadow-lg border border-white/60 flex flex-col hover:shadow-2xl transition-all"
                >
                  {service.image_url ? (
                    <div className="relative aspect-[4/3] bg-gradient-to-br from-purple-50 to-blue-50">
                      <img
                        src={service.image_url}
                        alt={service.name}
                        loading="lazy"
                        onClick={() => setZoomed(service)}
                        className="w-full h-full object-cover cursor-zoom-in"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center">
                      <Wrench className="w-20 h-20 text-purple-300" />
                    </div>
                  )}

                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="text-xl font-bold text-gray-800">{service.name}</h3>
                    {service.description && (
                      <p className="text-gray-500 text-sm mt-2">{service.description}</p>
                    )}

                    <div className="mt-auto pt-4">
                      <div className="p-3 bg-purple-50 rounded-xl mb-3">
                        <p className="text-sm text-purple-700">
                          <span className="font-semibold">Стоимость:</span>{' '}
                          {service.price > 0 ? `${service.price.toLocaleString()} ₽` : 'по запросу'}
                        </p>
                      </div>

                      <button
                        onClick={() => order(service)}
                        className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-full font-semibold shadow-lg hover:shadow-xl active:scale-[0.98] transition"
                      >
                        Заказать услугу
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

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

export default Services;
