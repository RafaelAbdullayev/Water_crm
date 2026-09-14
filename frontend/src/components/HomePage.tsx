import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Droplet,
  ChevronDown,
  ArrowRight,
  X,
  Menu
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import PhoneActions from './PhoneActions';
import ReviewsSlider from './ReviewsSlider';
import SiteFooter from './SiteFooter';
import AiAssistant from './AiAssistant';
import { iconByName, colorByIndex, parseAdvantages, DEFAULT_ADVANTAGES, type Advantage } from './advantageIcons';

function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [selectedType, setSelectedType] = useState<'individual' | 'legal' | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [reviewsList, setReviewsList] = useState<any[]>([]);

  // quantity хранится строкой: поле должно уметь быть пустым, пока идёт ввод
  const [orderForm, setOrderForm] = useState({
    name: '',
    phone: '',
    address: '',
    product: '1',
    quantity: '1'
  });

  // Число для расчётов: пустое поле или мусор считаем за 1
  const quantityNumber = Math.max(1, parseInt(orderForm.quantity, 10) || 1);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  // Одобренные отзывы для бегущей строки, обновляются в реальном времени
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const response = await fetch('/api/reviews?approved_only=true');
        if (response.ok) setReviewsList(await response.json());
      } catch {
        // сеть недоступна — просто оставляем текущий список
      }
    };

    fetchReviews();
    const interval = setInterval(fetchReviews, 15000);
    return () => clearInterval(interval);
  }, []);

  // Пока открыто меню или модалка: Escape закрывает, фон не прокручивается
  useEffect(() => {
    const anythingOpen = showMobileMenu || showModal || showTypeSelector || orderSuccess;
    if (!anythingOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setShowMobileMenu(false);
      setShowTypeSelector(false);
      setOrderSuccess(false);
      setShowModal(false);
      setSelectedType(null);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showMobileMenu, showModal, showTypeSelector, orderSuccess]);

  // ==================== ТОВАРЫ ====================
  // Берём из базы, чтобы каталог и форма заказа не расходились
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        setProducts(list);
        // подставляем первый доступный товар, если ничего не выбрано
        const first = list.find((p: any) => p.is_active && p.stock_quantity > 0);
        if (first) setOrderForm((f) => (f.product ? f : { ...f, product: String(first.id) }));
      })
      .catch(() => setProducts([]));
  }, []);

  const getProductPrice = (productId: number) => {
    const product = products.find((p: any) => p.id === productId);
    if (!product) return 0;
    // Индивидуальная цена юрлица договорная и касается только воды.
    // Кулеры, помпы и услуги по ней считать нельзя — у них своя цена.
    if (selectedType === 'legal' && user?.custom_price && product.volume_liters > 0) {
      return user.custom_price;
    }
    return product.price;
  };

  // Карточки берутся из настроек магазина, чтобы их можно было менять
  // в админке. До ответа сервера показываем набор по умолчанию —
  // блок не должен пропадать, пока идёт запрос.
  const [advantages, setAdvantages] = useState<Advantage[]>(DEFAULT_ADVANTAGES);

  /**
   * Картинка первого экрана. Раньше здесь стоял адрес /background.jpg,
   * а в проекте лежит background.png — картинка не загружалась, и вместо
   * неё оставалась одна тёмная накладка. Теперь картинку задаёт админка,
   * а запасной вариант указывает на файл, который действительно есть.
   */
  const [hero, setHero] = useState({ image: '/background.png', dim: 50 });
  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/settings/public')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setSettings(data);
        setAdvantages(parseAdvantages(data.advantages));

        // В режиме «целиком в углу» картинку рисует общий слой на всех
        // страницах — здесь она не нужна, иначе на главной бутыль
        // оказывалась бы сразу в двух местах.
        const chosen = (data.background_image || '').trim();
        if (chosen && data.background_mode !== 'corner') {
          const dim = Number(data.background_dim ?? 50);
          setHero({ image: chosen, dim: Number.isFinite(dim) ? dim : 50 });
        }
      })
      .catch(() => {
        // остаёмся с набором по умолчанию
      });
    return () => {
      cancelled = true;
    };
  }, []);


  // Переход со страницы товаров: сразу открываем оформление с выбранным товаром
  useEffect(() => {
    const state = location.state as { openOrder?: boolean; productId?: number } | null;
    if (!state?.openOrder) return;

    if (state.productId) {
      setOrderForm((f) => ({ ...f, product: String(state.productId) }));
    }
    handleOpenOrder();
    // убираем признак из истории, иначе форма откроется снова при возврате назад
    navigate('.', { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // ==================== ОТКРЫТИЕ ЗАКАЗА ====================
  const handleOpenOrder = () => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      const user = JSON.parse(userData);
      if (user.role === 'legal' || user.role === 'admin') {
        setSelectedType('legal');
        setShowModal(true);
        return;
      }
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
        const user = JSON.parse(userData);
        if (user.role === 'legal' || user.role === 'admin') {
          setShowModal(true);
          return;
        }
      }
      toast('🏢 Для заказа как юрлицо необходимо войти в аккаунт');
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
      
      const price = getProductPrice(Number(orderForm.product));
      
      const body: any = {
        product_id: Number(orderForm.product),
        quantity: quantityNumber,
        total_price: price * quantityNumber,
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
          quantity: '1'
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

  const selectedProduct = products.find((p: any) => p.id === Number(orderForm.product));
  const productPrice = getProductPrice(Number(orderForm.product));
  const totalPrice = productPrice * quantityNumber;

  // Десктопное меню — компактное, мобильное дополнено «Главная» и кабинетом
  const navItems = [
    { label: 'Товары', href: '/products' },
    { label: 'Наши услуги', href: '/services' },
    { label: 'Преимущества', href: '#преимущества' },
    { label: 'Отзывы', href: '/reviews' },
    { label: 'Блог', href: '/blog' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Кто мы', href: '/about' },
    { label: 'Контакты', href: '#контакты' },
  ];

  const mobileNavItems = [
    { label: 'Главная', href: '/' },
    ...navItems,
    ...(user ? [{ label: '👤 Личный кабинет', href: '/profile' }] : []),
  ];

  return (
    <div className="min-h-screen app-bg">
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
            <span className={`font-bold text-xl ${scrolled ? 'text-gray-800' : 'text-white'}`}>
              Грин Ворлд
            </span>
          </motion.div>

          <div className="hidden min-[769px]:flex items-center gap-4">
            {navItems.map((item) => (
              <a key={item.label} href={item.href} className={`text-sm font-medium transition ${scrolled ? 'text-gray-600 hover:text-green-500' : 'text-white/80 hover:text-white'}`}>
                {item.label}
              </a>
            ))}

            {user ? (
              <>
                <a
                  href="/profile"
                  className={`flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-full transition ${
                    scrolled ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'
                  }`}
                  title="Личный кабинет"
                >
                  <span className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-green-500 text-white text-xs font-bold shrink-0">
                    {(user.full_name || user.company_name || 'П').charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[140px] truncate">
                    {user.full_name || user.company_name}
                  </span>
                </a>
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

          {/* Кнопка-бургер для мобильных (48px — удобно для пальца) */}
          <button
            onClick={() => setShowMobileMenu(true)}
            className={`min-[769px]:hidden flex items-center justify-center w-12 h-12 rounded-xl transition active:scale-95 ${
              scrolled ? 'text-gray-800 hover:bg-gray-100' : 'text-white hover:bg-white/10'
            }`}
            aria-label="Открыть меню"
            aria-expanded={showMobileMenu}
          >
            <Menu className="w-7 h-7" />
          </button>
        </div>
      </motion.nav>

      {/* ==================== МОБИЛЬНОЕ МЕНЮ (выезжает справа) ==================== */}
      <AnimatePresence>
        {showMobileMenu && (
          <div className="min-[769px]:hidden fixed inset-0 z-[60]">
            {/* Затемнение: клик вне меню закрывает его */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowMobileMenu(false)}
            />

            {/* Панель меню */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', ease: 'easeInOut', duration: 0.3 }}
              className="absolute top-0 right-0 h-full w-[85%] max-w-sm bg-white shadow-2xl flex flex-col"
            >
              {/* Шапка меню с крестиком */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <span className="font-bold text-lg text-gray-800">Меню</span>
                <button
                  onClick={() => setShowMobileMenu(false)}
                  className="flex items-center justify-center w-12 h-12 rounded-xl text-gray-500 hover:bg-gray-100 active:scale-95 transition"
                  aria-label="Закрыть меню"
                >
                  <X className="w-7 h-7" />
                </button>
              </div>

              {/* Пункты меню */}
              <div className="flex-1 overflow-y-auto px-5 py-2">
                {mobileNavItems.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setShowMobileMenu(false)}
                    className="flex items-center min-h-[52px] text-gray-700 font-medium border-b border-gray-100 active:bg-gray-50"
                  >
                    {item.label}
                  </a>
                ))}

                {user ? (
                  <>
                    <a
                      href="/profile"
                      onClick={() => setShowMobileMenu(false)}
                      className="flex items-center gap-3 min-h-[56px] border-b border-gray-100 active:bg-gray-50"
                    >
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-green-500 text-white font-bold shrink-0">
                        {(user.full_name || user.company_name || 'П').charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-gray-800 truncate">
                          {user.full_name || user.company_name}
                        </span>
                        <span className="block text-xs text-gray-500">Открыть личный кабинет</span>
                      </span>
                    </a>
                    <button
                      onClick={() => { setShowMobileMenu(false); handleLogout(); }}
                      className="flex items-center w-full min-h-[52px] text-left text-red-500 font-medium active:bg-gray-50"
                    >
                      Выйти
                    </button>
                  </>
                ) : (
                  <>
                    <a
                      href="/login"
                      onClick={() => setShowMobileMenu(false)}
                      className="flex items-center min-h-[52px] text-gray-700 font-medium border-b border-gray-100 active:bg-gray-50"
                    >
                      Войти
                    </a>
                    <a
                      href="/register"
                      onClick={() => setShowMobileMenu(false)}
                      className="flex items-center min-h-[52px] text-green-600 font-medium active:bg-gray-50"
                    >
                      Регистрация
                    </a>
                  </>
                )}
              </div>

              {/* Кнопка заказа закреплена внизу */}
              <div className="px-5 py-4 border-t border-gray-100">
                <button
                  onClick={() => { setShowMobileMenu(false); handleOpenOrder(); }}
                  className="w-full min-h-[52px] bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-full font-semibold shadow-lg active:scale-[0.98] transition"
                >
                  {settings.hero_button_text || 'Заказать воду'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== ГЕРОЙ-СЕКЦИЯ ==================== */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* bg-fixed включаем только на устройствах с мышью: Safari на iPhone и iPad
            не поддерживает background-attachment: fixed и просто не рисует фон */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-scroll [@media(hover:hover)]:bg-fixed"
          style={{ backgroundImage: `url(${hero.image})` }}
        >
          {/* Затемнение делает белый текст читаемым поверх любой картинки.
              Его силу задаёт админка: светлой картинке нужно больше. */}
          <div
            className="absolute inset-0"
            style={{ background: `rgba(0, 0, 0, ${Math.min(85, Math.max(0, hero.dim)) / 100})` }}
          ></div>
        </div>

        <div className="relative z-10 container mx-auto px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <motion.h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <span className="bg-gradient-to-r from-green-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">Грин Ворлд</span>
            </motion.h1>

            <motion.p className="text-2xl md:text-3xl text-white/90 mb-3 font-light" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
              {settings.hero_badge || 'Доставка воды'}
            </motion.p>
            
            <motion.p className="text-xl text-white/60 mb-10 max-w-2xl mx-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
              {settings.hero_description || 'Кристальная чистота в каждой капле. Заботимся о вашем здоровье с 2015 года.'}
            </motion.p>

            <motion.div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-20" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleOpenOrder}
                className="bg-gradient-to-r from-green-500 to-blue-500 text-white px-10 py-4 rounded-full text-lg font-semibold shadow-2xl hover:shadow-3xl transition-all flex items-center gap-2"
              >
                <Droplet className="w-5 h-5" />
                {settings.hero_button_text || 'Заказать воду'}
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              
              <a href="/products" className="inline-flex items-center gap-2 min-h-[44px] px-3 text-white/70 hover:text-white transition">
                {settings.hero_link_text || 'Посмотреть товары и услуги'}
                <ChevronDown className="w-4 h-4" />
              </a>
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* ==================== ПРЕИМУЩЕСТВА ==================== */}
      <section id="преимущества" className="py-16 md:py-24 section-bg-soft">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-sm font-semibold text-blue-500 tracking-wider">ПОЧЕМУ МЫ</span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Наши <span className="text-transparent bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text">преимущества</span>
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {advantages.map((adv, index) => {
              const Icon = iconByName(adv.icon);
              return (
                <motion.div
                  key={`${adv.title}-${index}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                  className="card-on-bg rounded-2xl p-6 sm:p-8 shadow-lg hover:shadow-2xl transition-all duration-300 text-center group"
                >
                  <div className={`${colorByIndex(index)} mb-4 flex justify-center`}>
                    <Icon className="w-12 h-12" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">{adv.title}</h3>
                  {adv.desc && <p className="text-gray-500 text-sm">{adv.desc}</p>}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== ОТЗЫВЫ (слайдер) ==================== */}
      <section id="отзывы" className="py-14 md:py-20 section-bg-soft">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8 md:mb-12"
          >
            <span className="text-sm font-semibold text-yellow-500 tracking-wider">⭐ ОТЗЫВЫ</span>
            <h2 className="text-3xl md:text-5xl font-bold text-gray-800 mt-2">
              Что говорят <span className="text-transparent bg-gradient-to-r from-yellow-500 to-orange-500 bg-clip-text">клиенты</span>
            </h2>
          </motion.div>

          <div className="max-w-6xl mx-auto px-2 sm:px-6">
            <ReviewsSlider reviews={reviewsList} />
          </div>

          {reviewsList.length > 0 && (
            <div className="text-center mt-8">
              <a
                href="/reviews"
                className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border-2 border-yellow-500 text-yellow-600 font-semibold hover:bg-yellow-50 active:scale-95 transition"
              >
                Все отзывы и оставить свой
                <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </div>
          )}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <PhoneActions
                label="Мобильный — звонок и мессенджеры"
                display="+7 (922) 791-42-56"
                raw="79227914256"
                className="bg-gradient-to-r from-green-500 to-blue-500"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <PhoneActions
                display="8 (3462) 380-363"
                raw="73462380363"
                messengers={false}
                className="bg-gradient-to-r from-orange-500 to-amber-500"
              />
            </motion.div>
          </div>

          <div className="max-w-3xl mx-auto">
            <SiteFooter />
          </div>
        </div>
      </section>

      {/* ==================== МОДАЛКА ВЫБОРА ТИПА КЛИЕНТА ==================== */}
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
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Кто вы?</h2>
                <button onClick={() => setShowTypeSelector(false)} className="flex items-center justify-center w-11 h-11 shrink-0 hover:bg-gray-100 rounded-full active:scale-95 transition">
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

      {/* ==================== МОДАЛКА ЗАКАЗА ==================== */}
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
              className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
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
                <button onClick={() => { setShowModal(false); setSelectedType(null); }} className="flex items-center justify-center w-11 h-11 shrink-0 hover:bg-gray-100 rounded-full active:scale-95 transition">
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
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500"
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
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500"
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
                        className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500"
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Выберите товар</label>
                  <select
                    value={orderForm.product}
                    onChange={(e) => setOrderForm({...orderForm, product: e.target.value})}
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 min-h-[44px] focus:ring-2 focus:ring-blue-500"
                  >
                    {products.filter((p: any) => p.is_active && p.stock_quantity > 0).map((p: any) => {
                      // Цену берём из общего расчёта, чтобы список
                      // и итог заказа не разошлись
                      const price = getProductPrice(p.id);
                      return (
                        <option key={p.id} value={p.id}>
                          {p.name} - {price} ₽
                          {price !== p.price && ' (инд. цена)'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Количество</label>
                  <div className="flex items-stretch gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderForm({ ...orderForm, quantity: String(Math.max(1, quantityNumber - 1)) })}
                      className="w-12 h-12 shrink-0 rounded-xl border border-gray-300 text-xl font-semibold text-gray-600 hover:bg-gray-50 active:scale-95 transition"
                      aria-label="Уменьшить количество"
                    >
                      −
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={orderForm.quantity}
                      onChange={(e) => {
                        // разрешаем пустую строку, пока пользователь стирает и набирает заново
                        const digits = e.target.value.replace(/\D/g, '');
                        setOrderForm({ ...orderForm, quantity: digits });
                      }}
                      onBlur={() => {
                        // нормализуем только когда пользователь ушёл из поля
                        if (orderForm.quantity === '' || quantityNumber < 1) {
                          setOrderForm({ ...orderForm, quantity: '1' });
                        }
                      }}
                      className="flex-1 min-w-0 h-12 text-center border border-gray-300 rounded-xl px-4 focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setOrderForm({ ...orderForm, quantity: String(quantityNumber + 1) })}
                      className="w-12 h-12 shrink-0 rounded-xl border border-gray-300 text-xl font-semibold text-gray-600 hover:bg-gray-50 active:scale-95 transition"
                      aria-label="Увеличить количество"
                    >
                      +
                    </button>
                  </div>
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

      {/* ==================== НАКЛАДНАЯ ДЛЯ ЮРЛИЦА ==================== */}
      <AnimatePresence>
        {orderSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setOrderSuccess(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end -mt-1 -mr-1 mb-1">
                <button
                  onClick={() => setOrderSuccess(false)}
                  aria-label="Закрыть"
                  className="flex items-center justify-center w-11 h-11 rounded-xl text-gray-400 hover:bg-gray-100 active:scale-95 transition"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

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
                      <span className="text-gray-500 text-sm ml-2">× {quantityNumber} шт.</span>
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
                className="w-full bg-gradient-to-r from-blue-500 to-blue-700 text-white py-3 min-h-[48px] rounded-xl font-semibold hover:shadow-lg transition"
              >
                Закрыть
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AiAssistant />
    </div>
  );
}

export default HomePage;
