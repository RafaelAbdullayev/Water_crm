import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Droplet, 
  Truck, 
  Shield, 
  Star, 
  Phone, 
  MessageCircle, 
  Send,
  ChevronDown,
  Leaf,
  Sparkles,
  Clock,
  Award,
  Users,
  ArrowRight,
  X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

function HomePage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [selectedType, setSelectedType] = useState<'individual' | 'legal' | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [activeProduct, setActiveProduct] = useState(0);

  const [orderForm, setOrderForm] = useState({
    name: '',
    phone: '',
    address: '',
    product: '1',
    quantity: 1
  });

  // ==================== ОТЗЫВЫ ====================
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        console.error('Ошибка парсинга user:', e);
      }
    }
    fetchReviews();
  }, []);

  // ==================== ЗАГРУЗКА ОТЗЫВОВ ====================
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

  // ==================== ОТПРАВКА ОТЗЫВА ====================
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

  // ==================== ТОВАРЫ ====================
  const products = [
    { 
      id: 1,
      name: 'Вода 18.9л', 
      price: 350, 
      volume: '18.9 л',
      desc: 'Для кулеров и офисов',
      icon: '💧',
      badge: 'В наличии',
      color: 'from-blue-400 to-blue-600',
      available: true
    },
    { 
      id: 2,
      name: 'Вода 11л', 
      price: 250, 
      volume: '11 л',
      desc: 'Для дома и семьи',
      icon: '💎',
      badge: 'Скоро',
      color: 'from-gray-400 to-gray-500',
      available: false
    },
    { 
      id: 3,
      name: 'Вода 5л', 
      price: 150, 
      volume: '5 л',
      desc: 'Для путешествий',
      icon: '🌟',
      badge: 'Скоро',
      color: 'from-gray-400 to-gray-500',
      available: false
    },
  ];

  const getProductPrice = (productId: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return 0;
    if (selectedType === 'legal' && user?.custom_price) {
      return user.custom_price;
    }
    return product.price;
  };

  const advantages = [
    { icon: Droplet, title: 'Кристальная чистота', desc: 'Многоступенчатая система фильтрации', color: 'text-blue-400' },
    { icon: Truck, title: 'Быстрая доставка', desc: 'Доставка в день заказа', color: 'text-green-400' },
    { icon: Shield, title: 'Гарантия качества', desc: 'Сертифицированная вода', color: 'text-purple-400' },
    { icon: Star, title: 'Лучшие цены', desc: 'Прямые поставки от производителя', color: 'text-yellow-400' },
    { icon: Clock, title: 'Круглосуточно', desc: 'Работаем без выходных', color: 'text-orange-400' },
    { icon: Users, title: '10 000+ клиентов', desc: 'Доверяют нам каждый день', color: 'text-pink-400' },
  ];

  const stats = [
    { number: '10K+', label: 'Довольных клиентов' },
    { number: '50+', label: 'Городов доставки' },
    { number: '99%', label: 'Положительных отзывов' },
    { number: '5⭐', label: 'Средняя оценка' },
  ];

  // ==================== ОТКРЫТИЕ ЗАКАЗА ====================
  const handleOpenOrder = () => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        const user = JSON.parse(userData);
        if (user.role === 'legal' || user.role === 'admin') {
          setSelectedType('legal');
          setShowModal(true);
          return;
        }
      } catch (e) {}
    }
    setShowTypeSelector(true);
  };

  const handleTypeSelect = (type: 'individual' | 'legal') => {
    setSelectedType(type);
    setShowTypeSelector(false);
    
    if (type === 'individual') {
      setShowModal(true);
    } else {
      const token = localStorage.getItem('access_token');
      const userData = localStorage.getItem('user');
      
      if (token && userData) {
        try {
          const user = JSON.parse(userData);
          if (user.role === 'legal' || user.role === 'admin') {
            setShowModal(true);
            return;
          }
        } catch (e) {}
      }
      toast.info('🏢 Для заказа как юрлицо необходимо войти в аккаунт');
      navigate('/login');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
    toast.success('👋 Вы вышли из системы');
    navigate('/');
  };

  // ==================== СОЗДАНИЕ ЗАКАЗА ====================
  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('access_token');
      const userData = localStorage.getItem('user');
      const user = userData ? JSON.parse(userData) : null;
      
      const headers: any = { 'Content-Type': 'application/json' };
      if (selectedType === 'legal' && token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const product = products.find(p => p.id === Number(orderForm.product));
      const price = getProductPrice(Number(orderForm.product));
      
      let body: any = {
        product_id: Number(orderForm.product),
        quantity: Number(orderForm.quantity),
        total_price: price * Number(orderForm.quantity),
        city: 'Москва'
      };

      if (selectedType === 'legal' && user) {
        body.customer_name = user.full_name || 'Юрлицо';
        body.customer_phone = user.phone || '';
        body.delivery_address = user.delivery_address || '';
      } else {
        body.customer_name = orderForm.name;
        body.customer_phone = orderForm.phone;
        body.delivery_address = orderForm.address;
      }

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      });

      if (response.ok) {
        const order = await response.json();
        setOrderNumber(order.id);
        
        if (selectedType === 'legal') {
          toast.success('✅ Накладная готова!');
          setOrderSuccess(true);
        } else {
          toast.success('✅ Заказ создан! Переходим к оплате...');
          navigate(`/payment/${order.id}`);
        }
        
        setShowModal(false);
        setOrderForm({
          name: '',
          phone: '',
          address: '',
          product: '1',
          quantity: 1
        });
        setSelectedType(null);
      } else {
        const error = await response.json();
        if (response.status === 401) {
          toast.error('❌ Сессия истекла. Войдите заново');
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          navigate('/login');
        } else {
          toast.error('❌ ' + (error.detail || 'Ошибка создания заказа'));
        }
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find(p => p.id === Number(orderForm.product));
  const productPrice = getProductPrice(Number(orderForm.product));
  const totalPrice = productPrice * Number(orderForm.quantity);

  return (
    <div className="min-h-screen bg-white">
      {/* ==================== НАВИГАЦИЯ ==================== */}
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6 }}
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? 'bg-white/95 backdrop-blur-md shadow-lg' : 'bg-transparent'
        }`}
      >
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <motion.div className="flex items-center gap-2" whileHover={{ scale: 1.05 }}>
            <Leaf className="w-8 h-8 text-green-500" />
            <span className={`font-bold text-xl ${scrolled ? 'text-gray-800' : 'text-white'}`}>
              Green World
            </span>
          </motion.div>
          
          <div className="hidden md:flex items-center gap-4">
            {['Товары', 'Преимущества', 'Отзывы', 'Контакты'].map((item) => (
              <a key={item} href={`#${item.toLowerCase()}`} className={`text-sm font-medium transition ${scrolled ? 'text-gray-600 hover:text-green-500' : 'text-white/80 hover:text-white'}`}>
                {item}
              </a>
            ))}
            
            <a
              href="/admin-login"
              className={`text-sm font-medium transition ${
                scrolled ? 'text-blue-600 hover:text-blue-800' : 'text-white/80 hover:text-white'
              }`}
            >
              👨‍💼 Админ
            </a>
            
            {user ? (
              <>
                <span className="text-sm text-green-600 font-semibold">
                  👋 {user.full_name || user.company_name}
                </span>
                <button onClick={handleLogout} className="text-sm text-red-500 hover:text-red-700 transition font-medium">
                  Выйти
                </button>
              </>
            ) : (
              <>
                <a href="/login" className={`text-sm font-medium transition ${scrolled ? 'text-gray-600 hover:text-green-500' : 'text-white/80 hover:text-white'}`}>
                  Войти
                </a>
                <a href="/register" className={`text-sm font-medium transition px-3 py-1 rounded-full border ${scrolled ? 'border-green-500 text-green-600 hover:bg-green-50' : 'border-white/30 text-white hover:bg-white/10'}`}>
                  Регистрация
                </a>
              </>
            )}
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleOpenOrder}
              className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-6 py-2 rounded-full text-sm font-semibold shadow-lg hover:shadow-xl transition"
            >
              Заказать
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* ==================== ГЕРОЙ-СЕКЦИЯ ==================== */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center bg-fixed" style={{ backgroundImage: 'url(/background.png)' }}>
          <div className="absolute inset-0 bg-black/50"></div>
        </div>

        <div className="absolute inset-0 z-1 pointer-events-none">
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute text-white/10"
              style={{ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, fontSize: `${Math.random() * 40 + 20}px` }}
              animate={{ y: [0, -50, 0], x: [0, 30, -30, 0], rotate: [0, 180, 360], opacity: [0.1, 0.3, 0.1] }}
              transition={{ duration: Math.random() * 6 + 4, repeat: Infinity, ease: "easeInOut", delay: Math.random() * 4 }}
            >
              {['💧', '✨', '🌟', '💎'][i % 4]}
            </motion.div>
          ))}
        </div>

        <div className="relative z-10 container mx-auto px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.div className="inline-block mb-6" animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <div className="bg-white/10 backdrop-blur-sm rounded-full p-4 border border-white/20">
                <Leaf className="w-16 h-16 text-green-400" />
              </div>
            </motion.div>
            
            <motion.h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <span className="bg-gradient-to-r from-green-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">Green World</span>
            </motion.h1>
            
            <motion.p className="text-2xl md:text-3xl text-white/90 mb-3 font-light" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
              Доставка чистейшей воды
            </motion.p>
            
            <motion.p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              Кристальная чистота в каждой капле. Заботимся о вашем здоровье с 2015 года.
            </motion.p>

            <motion.div className="flex flex-col sm:flex-row gap-4 justify-center items-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleOpenOrder}
                className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-10 py-4 rounded-full text-lg font-semibold shadow-2xl hover:shadow-3xl transition-all flex items-center gap-2"
              >
                <Droplet className="w-5 h-5" />
                Заказать воду
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              
              <a href="#products" className="text-white/70 hover:text-white transition flex items-center gap-2">
                Посмотреть товары
                <ChevronDown className="w-4 h-4" />
              </a>
            </motion.div>

            <motion.div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto mt-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-2xl md:text-3xl font-bold text-white">{stat.number}</div>
                  <div className="text-sm text-white/50">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ==================== ТОВАРЫ ==================== */}
      <section id="products" className="py-24 bg-gradient-to-b from-white to-gray-50">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-sm font-semibold text-green-500 tracking-wider">ТОВАРЫ</span>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Выберите <span className="text-transparent bg-gradient-to-r from-green-500 to-blue-500 bg-clip-text">свою воду</span>
            </h2>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
              Качественная вода в удобной для вас таре
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {products.map((product, index) => {
              const displayPrice = selectedType === 'legal' && user?.custom_price 
                ? user.custom_price 
                : product.price;
              
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.15 }}
                  whileHover={product.available ? { y: -10 } : {}}
                  className={`group relative bg-white rounded-3xl p-8 shadow-xl transition-all duration-500 ${
                    product.available 
                      ? 'hover:shadow-2xl' 
                      : 'opacity-60 grayscale'
                  }`}
                >
                  {product.badge && (
                    <div className={`absolute -top-3 right-6 text-white text-xs font-bold px-4 py-1 rounded-full ${
                      product.available 
                        ? 'bg-gradient-to-r from-green-500 to-blue-500' 
                        : 'bg-gray-500'
                    }`}>
                      {product.badge}
                    </div>
                  )}
                  
                  <div className="text-6xl mb-4">{product.icon}</div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-1">{product.name}</h3>
                  <p className="text-gray-400 text-sm mb-2">{product.volume}</p>
                  <p className="text-gray-500 text-sm mb-4">{product.desc}</p>
                  <p className="text-3xl font-bold text-gray-800 mb-6">
                    {displayPrice} ₽
                    {selectedType === 'legal' && user?.custom_price && (
                      <span className="text-sm text-green-500 font-normal ml-2">(индивидуальная цена)</span>
                    )}
                  </p>
                  
                  {product.available ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleOpenOrder}
                      className={`w-full bg-gradient-to-r ${product.color} text-white py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition`}
                    >
                      Заказать
                    </motion.button>
                  ) : (
                    <button
                      disabled
                      className="w-full bg-gray-300 text-gray-500 py-3 rounded-full font-semibold cursor-not-allowed"
                    >
                      ⏳ Скоро
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== ПРЕИМУЩЕСТВА ==================== */}
      <section id="преимущества" className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-sm font-semibold text-blue-500 tracking-wider">ПОЧЕМУ МЫ</span>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Наши <span className="text-transparent bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text">преимущества</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {advantages.map((adv, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 text-center group"
              >
                <div className={`${adv.color} mb-4 flex justify-center`}>
                  <adv.icon className="w-12 h-12" />
                </div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">{adv.title}</h3>
                <p className="text-gray-500 text-sm">{adv.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== ОТЗЫВЫ ==================== */}
      <section id="отзывы" className="py-16 bg-gray-50">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <span className="text-sm font-semibold text-yellow-500 tracking-wider">⭐ ОТЗЫВЫ</span>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Что говорят <span className="text-transparent bg-gradient-to-r from-yellow-500 to-orange-500 bg-clip-text">клиенты</span>
            </h2>
            <p className="text-gray-500 mt-4 max-w-2xl mx-auto">
              Ваше мнение важно для нас
            </p>
          </motion.div>

          {/* Форма отзыва */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg p-6 mb-8"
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
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHover(star)}
                      onMouseLeave={() => setReviewHover(0)}
                      className="focus:outline-none transition-transform hover:scale-110"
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
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  rows={3}
                  placeholder="Расскажите о своем опыте с нами..."
                  required
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitting || reviewRating === 0}
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50"
              >
                {reviewSubmitting ? '⏳ Отправка...' : '✍️ Отправить отзыв'}
              </button>
              <p className="text-xs text-gray-400 text-center">
                * Отзывы проходят модерацию перед публикацией
              </p>
            </form>
          </motion.div>

          {/* Список отзывов */}
          <div className="max-w-3xl mx-auto">
            {reviewsList.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>Пока нет отзывов</p>
                <p className="text-sm">Будьте первым!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviewsList.map((review, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-r from-yellow-400 to-orange-400 flex items-center justify-center text-white font-bold text-sm">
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
                          <p className="text-gray-600 mt-3">{review.comment}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-2">
                          {review.created_at ? new Date(review.created_at).toLocaleDateString('ru-RU') : 'Недавно'}
                        </p>
                      </div>
                      {review.is_approved === false && (
                        <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full">
                          ⏳ На модерации
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== КОНТАКТЫ ==================== */}
      <section id="контакты" className="py-16 bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              Свяжитесь с <span className="text-transparent bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text">нами</span>
            </h2>
            <p className="text-gray-400 mt-2">Мы всегда на связи</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {[
              { icon: MessageCircle, name: 'Telegram', value: '+7(922)791-42-56', color: 'from-blue-500 to-blue-600' },
              { icon: MessageCircle, name: 'WhatsApp', value: '+7(922)791-42-56', color: 'from-green-500 to-green-600' },
              { icon: Phone, name: 'Max', value: '+7(922)791-42-56', color: 'from-purple-500 to-purple-600' },
            ].map((contact, index) => (
              <motion.a
                key={index}
                href={`tel:${contact.value.replace(/[^+\d]/g, '')}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
                className={`bg-gradient-to-r ${contact.color} text-white rounded-2xl p-6 flex items-center justify-between shadow-xl hover:shadow-2xl transition-all`}
              >
                <div className="flex items-center gap-3">
                  <contact.icon className="w-6 h-6" />
                  <div>
                    <div className="text-sm opacity-80">{contact.name}</div>
                    <div className="font-semibold">{contact.value}</div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5" />
              </motion.a>
            ))}
          </div>

          <div className="text-center mt-16">
            <p className="text-gray-500 text-sm">
              © 2024 Green World. Все права защищены.
            </p>
          </div>
        </div>
      </section>

      {/* ==================== МОДАЛКИ ==================== */}
      {/* Модалка выбора типа клиента */}
      <AnimatePresence>
        {showTypeSelector && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setShowTypeSelector(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Кто вы?</h2>
                <button onClick={() => setShowTypeSelector(false)} className="p-2 hover:bg-gray-100 rounded-full transition">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="space-y-4">
                <button
                  onClick={() => handleTypeSelect('individual')}
                  className="w-full p-6 border-2 border-gray-200 rounded-2xl hover:border-blue-500 hover:bg-blue-50 transition-all group text-left flex items-center gap-4"
                >
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl group-hover:bg-blue-200 transition">👤</div>
                  <div>
                    <div className="font-bold text-gray-800 text-lg">Частное лицо</div>
                    <div className="text-sm text-gray-500">Быстрый заказ с оплатой</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 ml-auto group-hover:text-blue-500 transition" />
                </button>

                <button
                  onClick={() => handleTypeSelect('legal')}
                  className="w-full p-6 border-2 border-gray-200 rounded-2xl hover:border-purple-500 hover:bg-purple-50 transition-all group text-left flex items-center gap-4"
                >
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center text-2xl group-hover:bg-purple-200 transition">🏢</div>
                  <div>
                    <div className="font-bold text-gray-800 text-lg">Юридическое лицо</div>
                    <div className="text-sm text-gray-500">Заказ с накладной</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 ml-auto group-hover:text-purple-500 transition" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Модалка заказа */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => {
              setShowModal(false);
              setSelectedType(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">
                    {selectedType === 'legal' ? '📄 Заказ для юрлица' : '📝 Оформление заказа'}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {selectedType === 'legal' ? '🏢 Юридическое лицо' : '👤 Частное лицо'}
                  </p>
                </div>
                <button onClick={() => { setShowModal(false); setSelectedType(null); }} className="p-2 hover:bg-gray-100 rounded-full transition">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleOrderSubmit} className="space-y-4">
                {selectedType === 'individual' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ваше имя *</label>
                      <input
                        type="text"
                        required
                        value={orderForm.name}
                        onChange={(e) => setOrderForm({...orderForm, name: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                        placeholder="Иван Иванов"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Номер телефона *</label>
                      <input
                        type="tel"
                        required
                        value={orderForm.phone}
                        onChange={(e) => setOrderForm({...orderForm, phone: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                        placeholder="+7 (999) 123-45-67"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Адрес доставки *</label>
                      <input
                        type="text"
                        required
                        value={orderForm.address}
                        onChange={(e) => setOrderForm({...orderForm, address: e.target.value})}
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                        placeholder="г. Москва, ул. Примерная, д. 1"
                      />
                    </div>
                  </>
                )}

                {selectedType === 'legal' && user && (
                  <div className="bg-gray-50 p-4 rounded-xl text-sm space-y-1">
                    <p><span className="text-gray-500">Компания:</span> <strong>{user.company_name}</strong></p>
                    <p><span className="text-gray-500">Контакт:</span> {user.full_name}</p>
                    <p><span className="text-gray-500">Телефон:</span> {user.phone}</p>
                    <p><span className="text-gray-500">ИНН:</span> {user.inn}</p>
                    <p><span className="text-gray-500">Адрес:</span> {user.delivery_address}</p>
                    {user.custom_price && (
                      <p><span className="text-green-500">💰 Индивидуальная цена:</span> <strong>{user.custom_price} ₽</strong></p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Выберите воду</label>
                  <select
                    value={orderForm.product}
                    onChange={(e) => setOrderForm({...orderForm, product: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                  >
                    {products.filter(p => p.available).map((p) => {
                      const price = selectedType === 'legal' && user?.custom_price 
                        ? user.custom_price 
                        : p.price;
                      return (
                        <option key={p.id} value={p.id}>
                          {p.name} - {price} ₽
                          {selectedType === 'legal' && user?.custom_price && ' (инд. цена)'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Количество</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={orderForm.quantity}
                    onChange={(e) => setOrderForm({...orderForm, quantity: Number(e.target.value)})}
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="bg-blue-50 p-4 rounded-xl">
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Итого:</span>
                    <span className="text-blue-600">{totalPrice} ₽</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 ${
                    selectedType === 'legal' 
                      ? 'bg-gradient-to-r from-purple-500 to-purple-700 text-white'
                      : 'bg-gradient-to-r from-blue-500 to-blue-700 text-white'
                  }`}
                >
                  {loading ? '⏳ Обработка...' : selectedType === 'legal' ? '📄 Оформить накладную' : '💳 Оплатить'}
                </button>

                <p className="text-center text-xs text-gray-400">
                  {selectedType === 'legal' 
                    ? 'Будет выставлен счет для безналичной оплаты'
                    : 'После оплаты с вами свяжется оператор'
                  }
                </p>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Накладная для юрлица */}
      <AnimatePresence>
        {orderSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-8 shadow-2xl"
            >
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">📄</div>
                <h2 className="text-2xl font-bold text-gray-800">Накладная #{orderNumber}</h2>
                <p className="text-green-600 font-semibold">✅ Заказ успешно оформлен</p>
              </div>

              <div className="border-t border-b border-gray-200 py-4 mb-4">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-gray-500">Компания:</div>
                  <div className="font-semibold">{user?.company_name || 'Юрлицо'}</div>
                  <div className="text-gray-500">Контактное лицо:</div>
                  <div className="font-semibold">{user?.full_name || '-'}</div>
                  <div className="text-gray-500">Телефон:</div>
                  <div className="font-semibold">{user?.phone || '-'}</div>
                  <div className="text-gray-500">ИНН:</div>
                  <div className="font-semibold">{user?.inn || '-'}</div>
                  <div className="text-gray-500">Адрес доставки:</div>
                  <div className="font-semibold">{user?.delivery_address || '-'}</div>
                  {user?.custom_price && (
                    <>
                      <div className="text-gray-500">Индивидуальная цена:</div>
                      <div className="font-semibold text-green-600">{user.custom_price} ₽</div>
                    </>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold text-gray-700 mb-2">📦 Товары:</h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-bold">{selectedProduct?.name}</span>
                      <span className="text-gray-500 text-sm ml-2">× {orderForm.quantity} шт.</span>
                    </div>
                    <span className="font-bold text-blue-600">{totalPrice} ₽</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center border-t border-gray-200 pt-4 mb-4">
                <span className="text-lg font-bold">Итого:</span>
                <span className="text-2xl font-bold text-blue-600">{totalPrice} ₽</span>
              </div>

              <div className="bg-green-50 p-4 rounded-xl text-sm text-green-700 mb-4">
                ✅ Счет выставлен. Оплата будет произведена по безналичному расчету.
              </div>

              <button
                onClick={() => setOrderSuccess(false)}
                className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition"
              >
                Закрыть
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default HomePage;
