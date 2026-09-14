import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Settings as SettingsIcon,
  LogOut,
  Edit,
  Trash2,
  BarChart3,
  Activity,
  Sun,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Download,
  Star,
  X,
  Lock,
  Unlock,
  Menu,
  AlertTriangle,
  KeyRound,
  MessageSquare,
  Smartphone,
  Truck,
  Phone,
  FileText,
  CheckCircle2,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Award,
  Bot,
  Sparkles,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Area, AreaChart } from 'recharts';
import BackClose from '../components/BackClose';
import {
  iconByName,
  ICON_NAMES,
  ADVANTAGE_ICONS,
  parseAdvantages,
  type Advantage,
} from '../components/advantageIcons';
import {
  makeSkin,
  Badge,
  orderTone,
  paymentTone,
  Panel,
  StatCard,
  Row,
  Empty,
  TabHead,
  Btn,
  IconBtn,
  Field,
  inputClass,
  Modal,
} from './admin/ui';

/** Что сервер рассказывает о подключении языковой модели */
interface AssistantStatus {
  provider: string;
  model: string;
  key_set: boolean;
  scope: string;
  ca_bundle: string;
  ca_bundle_found: boolean;
  working: boolean;
  answer: string;
  error: string;
}

function Admin() {
  const navigate = useNavigate();

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('admin_dark') === '1');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  const [users, setUsers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [editingReview, setEditingReview] = useState<any>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState('Все');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [reviewFilter, setReviewFilter] = useState('Все');

  // Общий поиск из шапки — ищет сразу по заказам, клиентам и товарам
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalOpen, setGlobalOpen] = useState(false);

  // Финансы
  const [balances, setBalances] = useState<any[]>([]);
  const [financeReport, setFinanceReport] = useState<any>(null);
  const [reportPeriod, setReportPeriod] = useState('month');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [balanceModal, setBalanceModal] = useState<any>(null);
  const [selectedCourierDetail, setSelectedCourierDetail] = useState<any>(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [courierInfoModal, setCourierInfoModal] = useState<any>(null);
  const [courierHistory, setCourierHistory] = useState<any[]>([]);
  const [viewingHistoryFor, setViewingHistoryFor] = useState<any>(null);
  const [showCourierModal, setShowCourierModal] = useState(false);
  const [courierForm, setCourierForm] = useState({ username: '', password: '', full_name: '', phone: '' });
  const [activeManagementTab, setActiveManagementTab] = useState('shifts');
  const [courierShifts, setCourierShifts] = useState<any[]>([]);
  const [courierComparison, setCourierComparison] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [salaryPeriod, setSalaryPeriod] = useState('today');
  const [forceTick, setForceTick] = useState(0);
  const [courierSearch, setCourierSearch] = useState('');
  const [balanceDescription, setBalanceDescription] = useState('');
  const [balanceType, setBalanceType] = useState('add');

  // Настройки магазина
  const [shopSettings, setShopSettings] = useState<Record<string, string>>({});
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  // Проверка подключения языковой модели. Держим отдельно от настроек:
  // это не сохраняемое значение, а результат разовой проверки.
  const [backgroundUploading, setBackgroundUploading] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);
  const [assistantStatus, setAssistantStatus] = useState<AssistantStatus | null>(null);
  const [assistantChecking, setAssistantChecking] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  // Карточки преимуществ правим списком, а в настройки они уходят строкой JSON
  const [advantages, setAdvantages] = useState<Advantage[]>([]);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', repeat: '' });

  // Модалка клиента
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userForm, setUserForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    company_name: '',
    inn: '',
    delivery_address: '',
    custom_price: '',
    password: '',
  });

  // Модалка товара
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    // Короткое описание под названием в каталоге у клиента
    description: '',
    volume_liters: '',
    price: '',
    stock_quantity: '',
    // Оптовая цена и количество, с которого она действует
    wholesale_price: '',
    wholesale_min_qty: '',
    image_url: '',
    // Раздел каталога в приложении клиента
    category: 'Вода',
  });

  const skin = makeSkin(darkMode);

  useEffect(() => {
    localStorage.setItem('admin_dark', darkMode ? '1' : '0');
  }, [darkMode]);

  useEffect(() => {
    const timer = setInterval(() => setForceTick((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // ==================== ЗАПРОСЫ ====================
  /**
   * Запрос с токеном. Если сервер ответил 401, значит срок токена вышел:
   * раньше в этом случае панель молча оставалась пустой, а в консоли
   * копились ошибки. Теперь сразу отправляем на страницу входа.
   */
  const formatTimer = (acceptedAt: string) => {
    if (!acceptedAt) return '—';
    const diff = Math.floor((Date.now() - new Date(acceptedAt).getTime()) / 1000);
    if (diff < 0) return '00:00';
    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);
    const seconds = diff % 60;
    return (hours > 0 ? hours + ':' : '') + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
  };

  const fetchCouriers = async () => {
    try {
      const response = await authFetch('/api/admin/couriers/list');
      if (response.ok) {
        const data = await response.json();
        setCouriers(Array.isArray(data) ? data : []);
      }
    } catch {}
  };

  const updateBalance = async () => {
    if (!balanceModal || !balanceAmount) return;
    try {
      const response = await authFetch('/api/admin/courier-management/balance/update', {
        method: 'POST',
        body: JSON.stringify({ courier_id: balanceModal.courier_id, amount: Number(balanceAmount), type: balanceType }),
      });
      if (response.ok) {
        const data = await response.json();
        toast.success(data.message);
        setBalanceModal(null);
        setBalanceAmount('');
        fetchCouriers();
      }
    } catch {}
  };

  const toggleCourierActive = async (courierId: number, isActive: boolean) => {
    try {
      const response = await authFetch(`/api/admin/couriers/courier/${courierId}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !isActive }),
      });
      if (response.ok) {
        toast.success(isActive ? 'Курьер деактивирован' : 'Курьер активирован');
        fetchCouriers();
      }
    } catch {}
  };

  const showCourierInfo = (courier: any) => {
    setCourierInfoModal(courier);
  };

  const viewCourierHistory = async (courierId: number, courierName: string) => {
    try {
      const response = await authFetch(`/api/admin/couriers/${courierId}/orders`);
      if (response.ok) {
        const data = await response.json();
        setCourierHistory(data.orders || []);
        setViewingHistoryFor({ id: courierId, name: courierName });
      }
    } catch {}
  };

  const createCourier = async () => {
    try {
      const response = await authFetch('/api/admin/couriers/create', {
        method: 'POST',
        body: JSON.stringify(courierForm),
      });
      if (response.ok) {
        toast.success('Курьер создан');
        setShowCourierModal(false);
        setCourierForm({ username: '', password: '', full_name: '', phone: '' });
        fetchCouriers();
      }
    } catch {}
  };

  const changeOrderStatus = async (orderId: number, status: string) => {
    try {
      await authFetch(`/api/admin/couriers/orders/${orderId}/status?status=${status}`, { method: 'POST' });
      toast.success('Статус изменён');
      fetchCouriers();
    } catch {}
  };

  const unassignOrder = async (orderId: number) => {
    try {
      await authFetch(`/api/admin/couriers/orders/${orderId}/unassign`, { method: 'POST' });
      toast.success('Заказ снят');
      fetchCouriers();
    } catch {}
  };

  const assignOrderToCourier = async (orderId: number, courierId: number) => {
    try {
      await authFetch(`/api/admin/couriers/orders/${orderId}/assign`, {
        method: 'POST',
        body: JSON.stringify({ courier_id: courierId }),
      });
      toast.success('Заказ назначен');
      fetchCouriers();
    } catch {}
  };

  const updateShift = async (courierId: number, shift: string) => {
    try {
      await authFetch(`/api/admin/courier-management/courier/${courierId}/shift`, {
        method: 'PUT',
        body: JSON.stringify({ shift }),
      });
      toast.success('Смена обновлена');
      fetchShifts();
    } catch {}
  };

  const fetchShifts = async () => {
    try {
      const response = await authFetch('/api/admin/courier-management/shifts');
      if (response.ok) setCourierShifts(await response.json());
    } catch {}
  };

  const fetchComparison = async () => {
    try {
      const response = await authFetch('/api/admin/courier-management/compare');
      if (response.ok) setCourierComparison(await response.json());
    } catch {}
  };

  const fetchAnalytics = async (period: string = 'week') => {
    try {
      const response = await authFetch(`/api/admin/courier-management/analytics?period=${period}`);
      if (response.ok) setAnalytics(await response.json());
    } catch {}
  };

  const fetchSalaries = async (period: string = 'today') => {
    try {
      const response = await authFetch(`/api/admin/courier-management/salary/all?period=${period}`);
      if (response.ok) setSalaries(await response.json());
    } catch {}
  };

  const paySalary = async (courierId: number, amount: number) => {
    try {
      await authFetch('/api/admin/courier-management/salary/pay', {
        method: 'POST',
        body: JSON.stringify({ courier_id: courierId, amount, period: salaryPeriod }),
      });
      toast.success('Выплата зафиксирована');
      fetchSalaries(salaryPeriod);
    } catch {}
  };

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('access_token');
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      toast.error('Сессия истекла — войдите заново');
      navigate('/admin/login');
    }

    return response;
  };

  /**
   * Загрузка картинки фона.
   *
   * Файл уходит на сервер как есть, обратно приходит ссылка — её и
   * сохраняем в настройках. Пока не нажата кнопка сохранения, картинка
   * только показывается в предпросмотре.
   */
  const uploadBackground = async (file: File) => {
    setBackgroundUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);

      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/uploads/image', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Не удалось загрузить картинку');
        return;
      }

      const data = await response.json();
      setSettingsForm((form) => ({
        ...form,
        background_image: data.url,
        background_mode: form.background_mode || 'hero',
        background_dim: form.background_dim || '55',
      }));
      toast.success('Картинка загружена — не забудьте сохранить настройки');
    } catch {
      toast.error('Сервер не отвечает');
    } finally {
      setBackgroundUploading(false);
    }
  };

  /**
   * Загрузка фотографии для первого экрана приложения.
   *
   * Это та картинка, поверх которой у клиента написано «Доставка воды».
   * Отдельно от фона сайта: там подложка целой страницы, здесь — витрина.
   */
  const uploadHero = async (file: File) => {
    setHeroUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);

      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/uploads/image', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Не удалось загрузить фотографию');
        return;
      }

      const data = await response.json();
      setSettingsForm((form) => ({ ...form, hero_image: data.url }));
      toast.success('Фотография загружена — не забудьте сохранить настройки');
    } catch {
      toast.error('Сервер не отвечает');
    } finally {
      setHeroUploading(false);
    }
  };

  /**
   * Сколько блоков базы знаний готово к работе.
   *
   * Незаполненным считается блок, в котором осталась метка ___ —
   * ровно так же, как считает сервер, иначе счётчик врал бы.
   * Строки-подсказки в счёт не идут.
   */
  const knowledgeCounts = useMemo(() => {
    const body = (block: string) =>
      block
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('#'))
        .join('\n');

    const blocks = (settingsForm.assistant_knowledge || '')
      .split(/\n\s*\n/)
      .filter((b) => b.trim() && body(b).trim());
    const unfilled = blocks.filter((b) => body(b).includes('___')).length;
    return { total: blocks.length, unfilled, ready: blocks.length - unfilled };
  }, [settingsForm.assistant_knowledge]);

  /** Вставить пустой шаблон — с подтверждением, если текст уже написан */
  const insertKnowledgeTemplate = async () => {
    const current = (settingsForm.assistant_knowledge || '').trim();
    if (current && !window.confirm('Заменить текущий текст пустым шаблоном? Написанное будет потеряно.')) {
      return;
    }
    try {
      const response = await authFetch('/api/admin/knowledge-template');
      if (!response.ok) {
        toast.error('Не удалось получить шаблон');
        return;
      }
      const data = await response.json();
      setSettingsForm({ ...settingsForm, assistant_knowledge: data.template });
      toast.success('Шаблон вставлен — заполните места с ___ и сохраните');
    } catch {
      toast.error('Сервер не отвечает');
    }
  };

  /**
   * Разовая проверка модели: сервер делает настоящий запрос и возвращает,
   * что вышло. Ошибку показываем целиком — по ней сразу видно, ключ ли
   * не тот, сертификат ли не найден или кончился лимит.
   */
  const checkAssistant = async () => {
    setAssistantChecking(true);
    try {
      const response = await authFetch('/api/assistant/status');
      if (!response.ok) {
        toast.error('Не удалось проверить помощника');
        return;
      }
      const data: AssistantStatus = await response.json();
      setAssistantStatus(data);
      if (data.working) toast.success('Модель отвечает');
    } catch {
      toast.error('Сервер не отвечает');
    } finally {
      setAssistantChecking(false);
    }
  };

  /**
   * Уменьшить снимок перед отправкой.
   *
   * Фотография с телефона весит 3-5 МБ, а в карточке товара занимает
   * от силы 400 точек: без уменьшения и загрузка долгая, и страница
   * товаров потом тяжёлая. Небольшие файлы отдаём как есть.
   */
  const shrinkPhoto = (file: File): Promise<Blob> =>
    new Promise((resolve) => {
      const LIMIT = 1400;
      if (file.size <= 400 * 1024) return resolve(file);

      const image = new Image();
      const objectUrl = URL.createObjectURL(file);

      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, LIMIT / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext('2d');
        if (!context) return resolve(file);

        // Прозрачный фон в JPEG становится чёрным — подкладываем белый
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.85);
      };

      // Не разобрали картинку — пусть решает сервер
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };

      image.src = objectUrl;
    });

  const handlePhotoPick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    // Сбрасываем, иначе повторный выбор того же файла не сработает
    input.value = '';

    setUploadingPhoto(true);
    try {
      const prepared = await shrinkPhoto(file);
      const body = new FormData();
      body.append('file', prepared, file.name);

      // Content-Type здесь не ставим: браузер сам допишет границу частей.
      // Поэтому обычный authFetch не подходит — он навязывает JSON.
      const response = await fetch('/api/products/upload-image', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` },
        body,
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.detail || 'Сервер не принял файл');
      }

      const { url } = await response.json();
      setProductForm((form) => ({ ...form, image_url: url }));
      toast.success('Фотография загружена');
    } catch (error: any) {
      toast.error(error?.message || 'Не удалось загрузить фотографию');
    } finally {
      setUploadingPhoto(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');

    if (!token) {
      navigate('/admin/login');
      return;
    }

    try {
      const user = JSON.parse(userData || '{}');
      if (user.role !== 'admin') {
        navigate('/admin/login');
        return;
      }
    } catch {
      navigate('/admin/login');
      return;
    }

    fetchAllData();
    // счётчик непрочитанных обращений должен гореть сразу, а не после
    // захода на вкладку — иначе сообщение можно неделю не заметить
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'finance') fetchFinanceData();
    if (activeTab === 'reviews') fetchReviews();
    if (activeTab === 'messages') fetchMessages();
    if (activeTab === 'couriers') fetchCouriers();
    if (activeTab === 'courier-management') { fetchShifts(); fetchComparison(); fetchSalaries(); }
    if (activeTab === 'settings') fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, reportPeriod]);

  // закрываем меню при переходе на другую вкладку
  useEffect(() => {
    setMenuOpen(false);
  }, [activeTab]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [usersRes, ordersRes, productsRes, statsRes] = await Promise.all([
        authFetch('/api/auth/users'),
        authFetch('/api/orders'),
        fetch('/api/products'),
        authFetch('/api/orders/statistics'),
      ]);

      if (usersRes.ok) setUsers(await usersRes.json());
      if (ordersRes.ok) setOrders(await ordersRes.json());
      if (productsRes.ok) setProducts(await productsRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch {
      toast.error('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  // ==================== ОТЗЫВЫ ====================
  const fetchReviews = async () => {
    try {
      const response = await authFetch('/api/reviews/admin');
      if (response.ok) setReviews(await response.json());
    } catch {
      /* отзывы не критичны для остальной панели */
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await authFetch('/api/feedback');
      if (response.ok) setMessages(await response.json());
    } catch {
      /* обращения не критичны для остальной панели */
    }
  };

  const markMessageRead = async (messageId: number) => {
    try {
      const response = await authFetch(`/api/feedback/${messageId}/read`, { method: 'POST' });
      if (response.ok) {
        // обновляем на месте: перезагружать весь список ради одной отметки незачем
        setMessages((current) =>
          current.map((m: any) => (m.id === messageId ? { ...m, is_read: true } : m)),
        );
      }
    } catch {
      toast.error('Не удалось отметить обращение');
    }
  };

  const handleApproveReview = async (reviewId: number) => {
    try {
      const response = await authFetch(`/api/reviews/${reviewId}/approve`, { method: 'PUT' });
      if (response.ok) {
        toast.success('Отзыв опубликован');
        fetchReviews();
      }
    } catch {
      toast.error('Ошибка одобрения отзыва');
    }
  };

  const handleRejectReview = async (reviewId: number) => {
    try {
      const response = await authFetch(`/api/reviews/${reviewId}/reject`, { method: 'PUT' });
      if (response.ok) {
        toast.success('Отзыв снят с публикации');
        fetchReviews();
      } else {
        toast.error('Не удалось отклонить отзыв');
      }
    } catch {
      toast.error('Ошибка отклонения отзыва');
    }
  };

  const handleSaveReview = async () => {
    if (!editingReview) return;
    try {
      const response = await authFetch(`/api/reviews/${editingReview.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          rating: editingReview.rating,
          comment: editingReview.comment,
          is_approved: editingReview.is_approved,
        }),
      });
      if (response.ok) {
        toast.success('Отзыв сохранён');
        setEditingReview(null);
        fetchReviews();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Не удалось сохранить отзыв');
      }
    } catch {
      toast.error('Ошибка сохранения отзыва');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm('Удалить этот отзыв? Отменить будет нельзя.')) return;
    try {
      const response = await authFetch(`/api/reviews/${reviewId}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Отзыв удалён');
        fetchReviews();
      }
    } catch {
      toast.error('Ошибка удаления отзыва');
    }
  };

  // ==================== ФИНАНСЫ ====================
  const fetchFinanceData = async () => {
    try {
      const [balancesRes, reportRes] = await Promise.all([
        authFetch('/api/auth/balances/all'),
        authFetch(`/api/finance/report?period=${reportPeriod}`),
      ]);
      if (balancesRes.ok) setBalances(await balancesRes.json());
      if (reportRes.ok) setFinanceReport(await reportRes.json());
    } catch {
      /* отчёт подгрузится при следующем обновлении */
    }
  };

  const handleBalanceUpdate = async (userId: number, amount: number, description: string, type: string) => {
    try {
      const response = await authFetch('/api/auth/update-balance', {
        method: 'POST',
        body: JSON.stringify({
          user_id: userId,
          amount: type === 'subtract' ? -amount : amount,
          description: description || (type === 'add' ? 'Пополнение баланса' : 'Списание с баланса'),
        }),
      });

      if (response.ok) {
        toast.success(`Баланс ${type === 'add' ? 'пополнен' : 'уменьшен'} на ${amount.toLocaleString('ru-RU')} ₽`);
        setShowBalanceModal(false);
        setBalanceAmount('');
        setBalanceDescription('');
        await fetchAllData();
        await fetchFinanceData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка изменения баланса');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  // ==================== НАСТРОЙКИ МАГАЗИНА ====================
  const fetchSettings = async () => {
    try {
      const response = await authFetch('/api/admin/settings');
      if (response.ok) {
        const data = await response.json();
        setShopSettings(data);
        setSettingsForm(data);
        setAdvantages(parseAdvantages(data.advantages));
      }
    } catch {
      /* настройки подгрузятся при следующем открытии вкладки */
    }
  };

  const updateAdvantage = (index: number, patch: Partial<Advantage>) => {
    setAdvantages(advantages.map((a, i) => (i === index ? { ...a, ...patch } : a)));
  };

  const removeAdvantage = (index: number) => {
    setAdvantages(advantages.filter((_, i) => i !== index));
  };

  const addAdvantage = () => {
    setAdvantages([...advantages, { icon: 'droplet', title: '', desc: '' }]);
  };

  const moveAdvantage = (index: number, shift: number) => {
    const next = index + shift;
    if (next < 0 || next >= advantages.length) return;
    const copy = [...advantages];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setAdvantages(copy);
  };

  const handleSaveSettings = async () => {
    // сервер отклонит карточку без заголовка — ловим это заранее,
    // чтобы не терять остальные правки из-за одной пустой строки
    const emptyCard = advantages.findIndex((a) => !a.title.trim());
    if (emptyCard >= 0) {
      toast.error(`У карточки ${emptyCard + 1} не заполнен заголовок`);
      return;
    }

    setSavingSettings(true);
    try {
      const response = await authFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          settings: { ...settingsForm, advantages: JSON.stringify(advantages) },
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setShopSettings(data.settings);
        setSettingsForm(data.settings);
        setAdvantages(parseAdvantages(data.settings.advantages));
        toast.success('Настройки сохранены');
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Не удалось сохранить настройки');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.next !== passwordForm.repeat) {
      toast.error('Новый пароль и повтор не совпадают');
      return;
    }
    if (passwordForm.next.length < 8) {
      toast.error('Новый пароль должен быть не короче 8 символов');
      return;
    }

    try {
      const response = await authFetch('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: passwordForm.current,
          new_password: passwordForm.next,
        }),
      });

      if (response.ok) {
        toast.success('Пароль изменён. Войдите заново.');
        setShowPasswordModal(false);
        setPasswordForm({ current: '', next: '', repeat: '' });
        setTimeout(() => {
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          navigate('/admin/login');
        }, 1500);
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Не удалось сменить пароль');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  /** Массовое изменение цен из настроек — раньше кнопка только показывала уведомление. */
  const handleSavePrices = async () => {
    const changed = products.filter((p: any) => {
      const draft = priceDrafts[p.id];
      return draft !== undefined && draft !== '' && parseFloat(draft) !== p.price;
    });

    if (changed.length === 0) {
      toast.error('Ни одна цена не изменена');
      return;
    }

    const wrong = changed.find((p: any) => !(parseFloat(priceDrafts[p.id]) > 0));
    if (wrong) {
      toast.error(`Цена для «${wrong.name}» указана неверно`);
      return;
    }

    let saved = 0;
    for (const product of changed) {
      const response = await authFetch(`/api/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: product.name,
          volume_liters: product.volume_liters,
          price: parseFloat(priceDrafts[product.id]),
          stock_quantity: product.stock_quantity,
          image_url: product.image_url || '',
        }),
      });
      if (response.ok) saved += 1;
    }

    if (saved === changed.length) {
      toast.success(`Цены обновлены: ${saved}`);
    } else {
      toast.error(`Сохранено ${saved} из ${changed.length} — остальные не удалось обновить`);
    }

    setShowPriceModal(false);
    setPriceDrafts({});
    await fetchAllData();
  };

  // ==================== КЛИЕНТЫ ====================
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userForm.company_name || !userForm.full_name || !userForm.phone || !userForm.inn) {
      toast.error('Заполните название компании, имя, телефон и ИНН');
      return;
    }

    try {
      const url = editingUser ? `/api/auth/users/${editingUser.id}` : '/api/auth/register';
      const response = await authFetch(url, {
        method: editingUser ? 'PUT' : 'POST',
        body: JSON.stringify({
          username: userForm.phone,
          phone: userForm.phone,
          full_name: userForm.full_name,
          email: userForm.email || '',
          company_name: userForm.company_name,
          inn: userForm.inn,
          delivery_address: userForm.delivery_address || '',
          custom_price: userForm.custom_price ? parseFloat(userForm.custom_price) : null,
          password: userForm.password || '123456',
          role: 'legal',
        }),
      });

      if (response.ok) {
        toast.success(editingUser ? 'Данные обновлены' : 'Юрлицо добавлено');
        setShowUserModal(false);
        setEditingUser(null);
        setUserForm({ full_name: '', phone: '', email: '', company_name: '', inn: '', delivery_address: '', custom_price: '', password: '' });
        await fetchAllData();
        setActiveTab('users');
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка операции');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleToggleUserBlock = async (user: any) => {
    const willBlock = user.is_active !== false;
    const action = willBlock ? 'Заблокировать' : 'Разблокировать';
    if (!confirm(`${action} ${user.full_name || user.username}?\n\n${willBlock ? 'Клиент не сможет войти.' : 'Доступ вернётся.'}`)) return;

    try {
      const response = await authFetch(`/api/auth/users/${user.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !willBlock }),
      });
      if (response.ok) {
        toast.success(willBlock ? 'Клиент заблокирован' : 'Клиент разблокирован');
        fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Не удалось изменить статус');
      }
    } catch {
      toast.error('Ошибка изменения статуса');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm('Удалить этого клиента? Отменить будет нельзя.')) return;
    try {
      const response = await authFetch(`/api/auth/users/${userId}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Клиент удалён');
        await fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка удаления');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleDeleteUserOrders = async (userId: number) => {
    try {
      const response = await authFetch(`/api/auth/user-orders/${userId}`, { method: 'DELETE' });
      if (response.ok) {
        const data = await response.json();
        toast.success(data.message);
        await fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка удаления заказов');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleDownloadPDF = (orderId: number) => {
    const token = localStorage.getItem('access_token');
    window.open(`/api/invoices/download/${orderId}?token=${token}`, '_blank');
  };

  // ==================== ТОВАРЫ ====================
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!productForm.name || !productForm.volume_liters || !productForm.price || productForm.stock_quantity === '') {
      toast.error('Заполните название, объём, цену и остаток');
      return;
    }

    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const response = await authFetch(url, {
        method: editingProduct ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: productForm.name,
          description: productForm.description || '',
          volume_liters: parseFloat(productForm.volume_liters),
          price: parseFloat(productForm.price),
          stock_quantity: parseInt(productForm.stock_quantity, 10),
          // Пустое поле означает «опта нет», поэтому шлём null, а не ноль
          wholesale_price: productForm.wholesale_price ? parseFloat(productForm.wholesale_price) : null,
          wholesale_min_qty: productForm.wholesale_min_qty ? parseInt(productForm.wholesale_min_qty, 10) : null,
          image_url: productForm.image_url || '',
          category: productForm.category || 'Вода',
        }),
      });

      if (response.ok) {
        toast.success(editingProduct ? 'Товар обновлён' : 'Товар добавлен');
        setShowProductModal(false);
        setEditingProduct(null);
        setProductForm({ name: '', description: '', volume_liters: '', price: '', stock_quantity: '', wholesale_price: '', wholesale_min_qty: '', image_url: '', category: 'Вода' });
        await fetchAllData();
        setActiveTab('products');
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка операции');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm('Удалить этот товар?')) return;
    try {
      const response = await authFetch(`/api/products/${productId}`, { method: 'DELETE' });
      if (response.ok) {
        toast.success('Товар удалён');
        await fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка удаления');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  // ==================== ЗАКАЗЫ ====================
  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const response = await authFetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (response.ok) {
        toast.success(`Заказ №${orderId}: ${status}`);
        await fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка обновления');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleConfirmPayment = async (orderId: number) => {
    try {
      const response = await authFetch(`/api/orders/${orderId}/confirm-payment`, { method: 'POST' });
      if (response.ok) {
        toast.success(`Оплата заказа №${orderId} подтверждена`);
        await fetchAllData();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Ошибка подтверждения оплаты');
      }
    } catch {
      toast.error('Ошибка подключения к серверу');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    if (activeTab === 'finance') await fetchFinanceData();
    if (activeTab === 'reviews') await fetchReviews();
    if (activeTab === 'messages') await fetchMessages();
    if (activeTab === 'couriers') await fetchCouriers();
    if (activeTab === 'courier-management') { await fetchShifts(); await fetchComparison(); await fetchSalaries(); }
    if (activeTab === 'settings') await fetchSettings();
    setRefreshing(false);
    toast.success('Данные обновлены');
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    navigate('/admin/login');
  };

  // ==================== ВЫГРУЗКА В ТАБЛИЦУ ====================
  /**
   * Разделитель «;» и метка BOM обязательны: без них Excel показывает
   * кириллицу кракозябрами и не разносит данные по колонкам.
   */
  const downloadCsv = (filename: string, headers: string[], rows: any[][]) => {
    const escape = (v: any) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = '﻿' + [headers, ...rows].map((r) => r.map(escape).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const today = () => new Date().toISOString().slice(0, 10);

  // ==================== ПРОИЗВОДНЫЕ ДАННЫЕ ====================
  const visibleOrders = useMemo(
    () =>
      orders.filter((o: any) => {
        if (orderStatusFilter !== 'Все' && o.status !== orderStatusFilter) return false;

        const query = orderSearch.trim().toLowerCase();
        if (query) {
          const haystack = [String(o.id), o.customer_name, o.customer_phone, o.delivery_address, o.product_name]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }

        if (orderDateFrom || orderDateTo) {
          const created = new Date(o.created_at);
          if (orderDateFrom && created < new Date(orderDateFrom + 'T00:00:00')) return false;
          if (orderDateTo && created > new Date(orderDateTo + 'T23:59:59')) return false;
        }

        return true;
      }),
    [orders, orderStatusFilter, orderSearch, orderDateFrom, orderDateTo],
  );

  const visibleRevenue = visibleOrders.reduce((sum: number, o: any) => sum + (o.total_price || 0), 0);

  const customers = useMemo(() => users.filter((u: any) => u.role !== 'admin'), [users]);

  const filteredUsers = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();
    if (!search) return customers;
    return customers.filter((u: any) =>
      [u.company_name, u.full_name, u.phone, u.inn, u.email].filter(Boolean).join(' ').toLowerCase().includes(search),
    );
  }, [customers, searchTerm]);

  const filteredProducts = useMemo(() => {
    const search = productSearch.trim().toLowerCase();
    if (!search) return products;
    return products.filter((p: any) => (p.name || '').toLowerCase().includes(search));
  }, [products, productSearch]);

  const filteredReviews = useMemo(() => {
    if (reviewFilter === 'Опубликованные') return reviews.filter((r: any) => r.is_approved);
    if (reviewFilter === 'На модерации') return reviews.filter((r: any) => !r.is_approved);
    return reviews;
  }, [reviews, reviewFilter]);

  const lowStockThreshold = parseInt(shopSettings.low_stock_threshold || '10', 10) || 10;
  const lowStockProducts = useMemo(
    () => products.filter((p: any) => (p.stock_quantity ?? 0) <= lowStockThreshold),
    [products, lowStockThreshold],
  );

  const startOfDay = (shift = 0) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - shift);
    return d;
  };

  /** Заказы за последние 7 дней — из настоящих данных, а не из примера. */
  const dailySeries = useMemo(() => {
    const days: { name: string; orders: number; revenue: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const from = startOfDay(i);
      const to = startOfDay(i - 1);
      const inDay = orders.filter((o: any) => {
        const created = new Date(o.created_at);
        return created >= from && created < to;
      });
      days.push({
        name: from.toLocaleDateString('ru-RU', { weekday: 'short' }),
        orders: inDay.length,
        revenue: inDay.reduce((sum: number, o: any) => sum + (o.total_price || 0), 0),
      });
    }
    return days;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  /**
   * Рост выручки: неделя к предыдущей неделе.
   * Если сравнивать не с чем, показываем это прямо, а не выдуманный процент.
   */
  const revenueTrend = useMemo(() => {
    const day = 86400000;
    const now = Date.now();
    const sumBetween = (from: number, to: number) =>
      orders
        .filter((o: any) => {
          const t = new Date(o.created_at).getTime();
          return t >= from && t < to;
        })
        .reduce((sum: number, o: any) => sum + (o.total_price || 0), 0);

    const current = sumBetween(now - 7 * day, now);
    const previous = sumBetween(now - 14 * day, now - 7 * day);
    if (previous === 0) return null;
    return ((current - previous) / previous) * 100;
  }, [orders]);

  const todayOrders = useMemo(() => {
    const from = startOfDay(0);
    return orders.filter((o: any) => new Date(o.created_at) >= from);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  const todayRevenue = todayOrders.reduce((sum: number, o: any) => sum + (o.total_price || 0), 0);
  const newOrders = orders.filter((o: any) => o.status === 'Новый');
  const unpaidOrders = orders.filter((o: any) => o.payment_status !== 'Оплачен');
  const pendingReviews = reviews.filter((r: any) => !r.is_approved);
  const unreadMessages = messages.filter((m: any) => !m.is_read);

  const statusData = [
    { name: 'Новые', value: orders.filter((o: any) => o.status === 'Новый').length, color: '#3b82f6' },
    { name: 'В пути', value: orders.filter((o: any) => o.status === 'В пути').length, color: '#f59e0b' },
    { name: 'Доставлены', value: orders.filter((o: any) => o.status === 'Доставлен').length, color: '#10b981' },
    { name: 'Отменены', value: orders.filter((o: any) => o.status === 'Отменен').length, color: '#ef4444' },
  ].filter((s) => s.value > 0);

  // Общий поиск из шапки
  const globalResults = useMemo(() => {
    const query = globalSearch.trim().toLowerCase();
    if (query.length < 2) return null;

    return {
      orders: orders
        .filter((o: any) =>
          [String(o.id), o.customer_name, o.customer_phone, o.delivery_address].filter(Boolean).join(' ').toLowerCase().includes(query),
        )
        .slice(0, 5),
      users: customers
        .filter((u: any) => [u.full_name, u.company_name, u.phone, u.inn].filter(Boolean).join(' ').toLowerCase().includes(query))
        .slice(0, 5),
      products: products.filter((p: any) => (p.name || '').toLowerCase().includes(query)).slice(0, 5),
    };
  }, [globalSearch, orders, customers, products]);

  const globalTotal = globalResults
    ? globalResults.orders.length + globalResults.users.length + globalResults.products.length
    : 0;

  const tabs = [
    { id: 'dashboard', icon: BarChart3, label: 'Обзор' },
    { id: 'orders', icon: ShoppingCart, label: 'Заказы', badge: newOrders.length },
    { id: 'users', icon: Users, label: 'Клиенты' },
    { id: 'products', icon: Package, label: 'Товары', badge: lowStockProducts.length },
    { id: 'reviews', icon: Star, label: 'Отзывы', badge: pendingReviews.length },
    { id: 'messages', icon: MessageSquare, label: 'Сообщения', badge: unreadMessages.length },
    { id: 'finance', icon: DollarSign, label: 'Финансы' },
    { id: 'couriers', icon: Truck, label: 'Курьеры' },
    { id: 'courier-management', icon: BarChart3, label: 'Управление' },
    { id: 'settings', icon: SettingsIcon, label: 'Настройки' },
  ];

  const orderStatuses = ['Новый', 'В пути', 'Доставлен', 'Отменен'];
  const currentTab = tabs.find((t) => t.id === activeTab);

  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <div className={skin.muted}>Загружаем данные…</div>
        </div>
      </div>
    );
  }

  const money = (v: number) => `${Math.round(v).toLocaleString('ru-RU')} ₽`;
  const dateTime = (v: string) =>
    new Date(v).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

  // ==================== МЕНЮ ====================
  const navList = (
    <nav className="flex flex-col gap-1">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => {
              // закрываем меню здесь, а не по смене вкладки: иначе повторное
              // нажатие на уже открытый раздел оставляло бы меню висеть
              setActiveTab(tab.id);
              setMenuOpen(false);
            }}
            className={`flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium transition
              ${active
                ? 'bg-blue-600 text-white shadow-sm'
                : darkMode
                  ? 'text-gray-300 hover:bg-gray-700'
                  : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <tab.icon className="w-5 h-5 shrink-0" />
            <span className="grow text-left">{tab.label}</span>
            {!!tab.badge && (
              <span
                className={`min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold flex items-center justify-center
                  ${active ? 'bg-white/25 text-white' : 'bg-red-500 text-white'}`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-gray-900' : 'bg-gray-50'} transition-colors`}>
      {/* ===== БОКОВАЯ ПАНЕЛЬ, ТОЛЬКО НА БОЛЬШОМ ЭКРАНЕ ===== */}
      <aside
        className={`hidden lg:flex fixed left-0 top-0 h-full w-64 flex-col p-4 border-r z-40
          ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
      >
        <div className="flex items-center gap-2 px-2 mb-6">
          <span className="text-2xl">💧</span>
          <div className="min-w-0">
            <div className={`font-bold leading-tight truncate ${skin.text}`}>Панель управления</div>
            <div className={`text-xs truncate ${skin.muted}`}>{shopSettings.company_name || 'Грин Ворлд'}</div>
          </div>
        </div>

        {navList}

        <div className="mt-auto flex flex-col gap-1 pt-4">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium transition
              ${darkMode ? 'text-amber-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {darkMode ? 'Светлая тема' : 'Тёмная тема'}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition"
          >
            <LogOut className="w-5 h-5" />
            Выйти
          </button>
        </div>
      </aside>

      {/* ===== ВЫДВИЖНОЕ МЕНЮ НА ТЕЛЕФОНЕ ===== */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)}>
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            className={`h-full w-[82%] max-w-xs p-4 flex flex-col overflow-y-auto
              ${darkMode ? 'bg-gray-800' : 'bg-white'}`}
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl">💧</span>
                <div className={`font-bold truncate ${skin.text}`}>Меню</div>
              </div>
              <IconBtn onClick={() => setMenuOpen(false)} title="Закрыть меню" className={skin.muted}>
                <X className="w-6 h-6" />
              </IconBtn>
            </div>

            {navList}

            <div className="mt-auto flex flex-col gap-1 pt-4">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className={`flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium
                  ${darkMode ? 'text-amber-300 hover:bg-gray-700' : 'text-gray-600 hover:bg-gray-100'}`}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                {darkMode ? 'Светлая тема' : 'Тёмная тема'}
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 min-h-[48px] px-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10"
              >
                <LogOut className="w-5 h-5" />
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== ОСНОВНАЯ ЧАСТЬ ===== */}
      <div className="lg:ml-64">
        {/* Липкая шапка */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur
            ${darkMode ? 'bg-gray-900/90 border-gray-700' : 'bg-gray-50/90 border-gray-200'}`}
        >
          <div className="flex items-center gap-2 px-3 sm:px-6 py-2.5">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Открыть меню"
              className={`lg:hidden inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-xl
                ${darkMode ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-200'}`}
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="min-w-0 grow">
              <h1 className={`text-base sm:text-xl font-bold truncate ${skin.text}`}>{currentTab?.label}</h1>
            </div>

            <button
              onClick={() => setGlobalOpen(true)}
              aria-label="Поиск"
              className={`inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-xl
                ${darkMode ? 'text-gray-200 hover:bg-gray-700' : 'text-gray-700 hover:bg-gray-200'}`}
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Обновить данные"
              className={`inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-xl disabled:opacity-50
                ${darkMode ? 'text-blue-300 hover:bg-gray-700' : 'text-blue-600 hover:bg-gray-200'}`}
            >
              <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <div className={`hidden md:flex items-center gap-2 px-3 h-11 rounded-xl ${skin.card} border`}>
              <Activity className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-emerald-500">Онлайн</span>
            </div>
          </div>
        </header>

        <main className="px-3 sm:px-6 py-4 sm:py-6 max-w-[1400px]">
          <div className="mb-4">
            <BackClose dark={darkMode} />
          </div>

          {/* ===== ОБЗОР ===== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <StatCard
                  skin={skin}
                  label="Выручка всего"
                  value={money(stats.total_revenue || 0)}
                  icon={<DollarSign className="w-5 h-5" />}
                  tint="blue"
                  hint={
                    revenueTrend === null ? (
                      <span className={skin.muted}>не с чем сравнить</span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 ${revenueTrend >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                        {revenueTrend >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                        {revenueTrend >= 0 ? '+' : ''}
                        {revenueTrend.toFixed(1)}% за неделю
                      </span>
                    )
                  }
                />
                <StatCard
                  skin={skin}
                  label="Заказов всего"
                  value={orders.length}
                  icon={<ShoppingCart className="w-5 h-5" />}
                  tint="purple"
                  hint={<span className={skin.muted}>сегодня: {todayOrders.length}</span>}
                />
                <StatCard
                  skin={skin}
                  label="Клиентов"
                  value={customers.length}
                  icon={<Users className="w-5 h-5" />}
                  tint="green"
                  hint={<span className={skin.muted}>юрлиц: {customers.filter((u: any) => u.role === 'legal').length}</span>}
                />
                <StatCard
                  skin={skin}
                  label="Выручка за сегодня"
                  value={money(todayRevenue)}
                  icon={<TrendingUp className="w-5 h-5" />}
                  tint="yellow"
                  hint={<span className={skin.muted}>заказов: {todayOrders.length}</span>}
                />
              </div>

              {/* Требует внимания */}
              {(newOrders.length > 0 || unpaidOrders.length > 0 || pendingReviews.length > 0 || lowStockProducts.length > 0) && (
                <Panel skin={skin} className="p-4 sm:p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    <h3 className={`font-semibold ${skin.text}`}>Требует внимания</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {newOrders.length > 0 && (
                      <button
                        onClick={() => {
                          setOrderStatusFilter('Новый');
                          setActiveTab('orders');
                        }}
                        className={`flex items-center justify-between gap-2 min-h-[52px] px-4 rounded-xl text-left transition
                          ${darkMode ? 'bg-blue-900/30 hover:bg-blue-900/50' : 'bg-blue-50 hover:bg-blue-100'}`}
                      >
                        <span className={`text-sm ${skin.text}`}>Новых заказов: {newOrders.length}</span>
                        <ChevronRight className="w-4 h-4 text-blue-500 shrink-0" />
                      </button>
                    )}
                    {unpaidOrders.length > 0 && (
                      <button
                        onClick={() => setActiveTab('orders')}
                        className={`flex items-center justify-between gap-2 min-h-[52px] px-4 rounded-xl text-left transition
                          ${darkMode ? 'bg-amber-900/30 hover:bg-amber-900/50' : 'bg-amber-50 hover:bg-amber-100'}`}
                      >
                        <span className={`text-sm ${skin.text}`}>Ждут оплаты: {unpaidOrders.length}</span>
                        <ChevronRight className="w-4 h-4 text-amber-500 shrink-0" />
                      </button>
                    )}
                    {pendingReviews.length > 0 && (
                      <button
                        onClick={() => setActiveTab('reviews')}
                        className={`flex items-center justify-between gap-2 min-h-[52px] px-4 rounded-xl text-left transition
                          ${darkMode ? 'bg-purple-900/30 hover:bg-purple-900/50' : 'bg-purple-50 hover:bg-purple-100'}`}
                      >
                        <span className={`text-sm ${skin.text}`}>Отзывов на модерации: {pendingReviews.length}</span>
                        <ChevronRight className="w-4 h-4 text-purple-500 shrink-0" />
                      </button>
                    )}
                    {lowStockProducts.length > 0 && (
                      <button
                        onClick={() => setActiveTab('products')}
                        className={`flex items-center justify-between gap-2 min-h-[52px] px-4 rounded-xl text-left transition
                          ${darkMode ? 'bg-red-900/30 hover:bg-red-900/50' : 'bg-red-50 hover:bg-red-100'}`}
                      >
                        <span className={`text-sm ${skin.text}`}>Заканчивается товар: {lowStockProducts.length}</span>
                        <ChevronRight className="w-4 h-4 text-red-500 shrink-0" />
                      </button>
                    )}
                  </div>
                </Panel>
              )}

              {/* Графики */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <Panel skin={skin} className="p-4 sm:p-5 xl:col-span-2">
                  <h3 className={`font-semibold mb-1 ${skin.text}`}>Заказы за 7 дней</h3>
                  <p className={`text-xs mb-4 ${skin.muted}`}>По датам оформления заказов</p>
                  {orders.length === 0 ? (
                    <Empty skin={skin}>Заказов пока нет — график появится после первого заказа</Empty>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={dailySeries} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                        <XAxis dataKey="name" stroke={darkMode ? '#9ca3af' : '#6b7280'} fontSize={12} />
                        <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} fontSize={12} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            background: darkMode ? '#1f2937' : '#fff',
                            border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                            borderRadius: 12,
                            color: darkMode ? '#fff' : '#111',
                          }}
                          formatter={(value: any, name: any) => [name === 'revenue' ? money(value) : value, name === 'revenue' ? 'Выручка' : 'Заказов']}
                        />
                        <Area type="monotone" dataKey="orders" stroke="#3b82f6" strokeWidth={2} fill="url(#ordersFill)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </Panel>

                <Panel skin={skin} className="p-4 sm:p-5">
                  <h3 className={`font-semibold mb-4 ${skin.text}`}>Статусы заказов</h3>
                  {statusData.length === 0 ? (
                    <Empty skin={skin}>Пока нечего показать</Empty>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value" paddingAngle={3}>
                            {statusData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              background: darkMode ? '#1f2937' : '#fff',
                              border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                              borderRadius: 12,
                              color: darkMode ? '#fff' : '#111',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-1.5 mt-2">
                        {statusData.map((s) => (
                          <div key={s.name} className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2">
                              <span className="w-3 h-3 rounded-full shrink-0" style={{ background: s.color }} />
                              <span className={skin.muted}>{s.name}</span>
                            </span>
                            <span className={`font-semibold ${skin.text}`}>{s.value}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </Panel>
              </div>

              {/* Последние заказы */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h3 className={`font-semibold ${skin.text}`}>Последние заказы</h3>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="inline-flex items-center min-h-[44px] px-3 -mr-3 rounded-xl text-sm text-blue-500 hover:underline"
                  >
                    Все заказы
                  </button>
                </div>
                {orders.length === 0 ? (
                  <Empty skin={skin}>Заказов пока нет</Empty>
                ) : (
                  <div className="space-y-2">
                    {orders.slice(0, 5).map((order: any) => (
                      <div
                        key={order.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}
                      >
                        <div className="min-w-0">
                          <div className={`text-sm font-medium truncate ${skin.text}`}>
                            №{order.id} · {order.customer_name}
                          </div>
                          <div className={`text-xs truncate ${skin.muted}`}>{dateTime(order.created_at)}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-sm font-bold ${skin.text}`}>{money(order.total_price)}</span>
                          <Badge tone={orderTone(order.status)}>{order.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            </div>
          )}

          {/* ===== ЗАКАЗЫ ===== */}
          {activeTab === 'orders' && (
            <div>
              <TabHead
                skin={skin}
                title="Заказы"
                subtitle={
                  <>
                    Показано {visibleOrders.length} из {orders.length} · на сумму{' '}
                    <span className="font-semibold text-emerald-600">{money(visibleRevenue)}</span>
                  </>
                }
              >
                <Btn
                  skin={skin}
                  tone="green"
                  onClick={() => {
                    if (visibleOrders.length === 0) {
                      toast.error('Под фильтр не попал ни один заказ');
                      return;
                    }
                    downloadCsv(
                      `zakazy-${today()}.csv`,
                      ['Номер', 'Дата', 'Клиент', 'Телефон', 'Товар', 'Кол-во', 'Сумма', 'Статус', 'Оплата', 'Адрес'],
                      visibleOrders.map((o: any) => [
                        o.id,
                        new Date(o.created_at).toLocaleString('ru-RU'),
                        o.customer_name,
                        o.customer_phone,
                        o.product_name || 'Вода',
                        o.quantity,
                        o.total_price,
                        o.status,
                        o.payment_status,
                        o.delivery_address,
                      ]),
                    );
                    toast.success(`Выгружено заказов: ${visibleOrders.length}`);
                  }}
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden sm:inline">Выгрузить в таблицу</span>
                  <span className="sm:hidden">Выгрузить</span>
                </Btn>
              </TabHead>

              {/* Фильтры */}
              <Panel skin={skin} className="p-4 mb-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <Field skin={skin} label="Поиск">
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Телефон, имя, номер или адрес"
                        className={inputClass(skin)}
                      />
                    </Field>
                  </div>
                  <Field skin={skin} label="С даты">
                    <input type="date" value={orderDateFrom} onChange={(e) => setOrderDateFrom(e.target.value)} className={inputClass(skin)} />
                  </Field>
                  <Field skin={skin} label="По дату">
                    <input type="date" value={orderDateTo} onChange={(e) => setOrderDateTo(e.target.value)} className={inputClass(skin)} />
                  </Field>
                </div>

                <div className="flex flex-wrap gap-2 mt-3">
                  {[
                    { label: 'Сегодня', days: 0 },
                    { label: 'Неделя', days: 7 },
                    { label: 'Месяц', days: 30 },
                  ].map((period) => (
                    <Btn
                      key={period.label}
                      skin={skin}
                      onClick={() => {
                        const to = new Date();
                        const from = new Date();
                        from.setDate(from.getDate() - period.days);
                        setOrderDateFrom(from.toISOString().slice(0, 10));
                        setOrderDateTo(to.toISOString().slice(0, 10));
                      }}
                    >
                      {period.label}
                    </Btn>
                  ))}
                  {(orderSearch || orderDateFrom || orderDateTo || orderStatusFilter !== 'Все') && (
                    <Btn
                      skin={skin}
                      onClick={() => {
                        setOrderSearch('');
                        setOrderDateFrom('');
                        setOrderDateTo('');
                        setOrderStatusFilter('Все');
                      }}
                      className="!text-red-500"
                    >
                      Сбросить
                    </Btn>
                  )}
                </div>

                {/* Статусы — прокручиваемая лента, чтобы не ломать узкий экран */}
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1">
                  {['Все', ...orderStatuses].map((s) => {
                    const count = s === 'Все' ? orders.length : orders.filter((o: any) => o.status === s).length;
                    const active = orderStatusFilter === s;
                    return (
                      <button
                        key={s}
                        onClick={() => setOrderStatusFilter(s)}
                        className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-medium border transition
                          ${active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : darkMode
                              ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                              : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                      >
                        {s === 'Все' ? 'Все' : s} ({count})
                      </button>
                    );
                  })}
                </div>
              </Panel>

              {visibleOrders.length === 0 ? (
                <Panel skin={skin}>
                  <Empty skin={skin}>
                    {orders.length === 0
                      ? 'Заказов пока нет'
                      : 'Под выбранные условия не попал ни один заказ — измените поиск, период или статус'}
                  </Empty>
                </Panel>
              ) : (
                <>
                  {/* Карточки на телефоне */}
                  <div className="lg:hidden space-y-3">
                    {visibleOrders.map((order: any) => (
                      <Panel key={order.id} skin={skin} className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="min-w-0">
                            <div className={`font-bold ${skin.text}`}>№{order.id}</div>
                            <div className={`text-xs ${skin.muted}`}>{dateTime(order.created_at)}</div>
                          </div>
                          <div className={`text-lg font-bold shrink-0 ${skin.text}`}>{money(order.total_price)}</div>
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          <Badge tone={orderTone(order.status)}>{order.status}</Badge>
                          <Badge tone={paymentTone(order.payment_status)}>{order.payment_status}</Badge>
                          <Badge tone={order.is_guest ? 'gray' : 'purple'}>{order.is_guest ? 'Гость' : 'Клиент'}</Badge>
                        </div>

                        <div className={`space-y-0.5 pb-3 mb-3 border-b ${skin.border}`}>
                          <Row skin={skin} label="Клиент">{order.customer_name}</Row>
                          <Row skin={skin} label="Телефон">
                            {/* высота 44px: по номеру звонят пальцем прямо отсюда */}
                            <a href={`tel:${order.customer_phone}`} className="inline-flex items-center min-h-[44px] text-blue-500">
                              {order.customer_phone}
                            </a>
                          </Row>
                          <Row skin={skin} label="Товар">
                            {order.product_name || 'Вода'} × {order.quantity}
                          </Row>
                          <Row skin={skin} label="Адрес">{order.delivery_address || '—'}</Row>
                        </div>

                        <div className="space-y-2">
                          <select
                            value={order.status}
                            onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                            className={inputClass(skin)}
                            aria-label={`Статус заказа ${order.id}`}
                          >
                            {orderStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>

                          <div className="flex gap-2">
                            {order.payment_status !== 'Оплачен' && (
                              <Btn skin={skin} tone="green" onClick={() => handleConfirmPayment(order.id)} className="grow">
                                <CheckCircle2 className="w-4 h-4" />
                                Оплачен
                              </Btn>
                            )}
                            <Btn skin={skin} onClick={() => handleDownloadPDF(order.id)} className="grow">
                              <FileText className="w-4 h-4" />
                              Накладная
                            </Btn>
                          </div>
                        </div>
                      </Panel>
                    ))}
                  </div>

                  {/* Таблица на большом экране */}
                  <Panel skin={skin} className="hidden lg:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className={darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}>
                          <tr className={skin.muted}>
                            {['№', 'Дата', 'Клиент', 'Товар', 'Сумма', 'Статус', 'Оплата', 'Действия'].map((h) => (
                              <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {visibleOrders.map((order: any) => (
                            <tr key={order.id} className={`border-t ${skin.border}`}>
                              <td className={`px-4 py-3 font-semibold ${skin.text}`}>{order.id}</td>
                              <td className={`px-4 py-3 whitespace-nowrap ${skin.muted}`}>{dateTime(order.created_at)}</td>
                              <td className="px-4 py-3">
                                <div className={skin.text}>{order.customer_name}</div>
                                <a href={`tel:${order.customer_phone}`} className="text-xs text-blue-500">
                                  {order.customer_phone}
                                </a>
                              </td>
                              <td className={`px-4 py-3 ${skin.text}`}>
                                {order.product_name || 'Вода'} × {order.quantity}
                              </td>
                              <td className={`px-4 py-3 font-bold whitespace-nowrap ${skin.text}`}>{money(order.total_price)}</td>
                              <td className="px-4 py-3">
                                <select
                                  value={order.status}
                                  onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                                  className={`min-h-[40px] px-2 rounded-lg border text-sm ${skin.input}`}
                                  aria-label={`Статус заказа ${order.id}`}
                                >
                                  {orderStatuses.map((status) => (
                                    <option key={status} value={status}>
                                      {status}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-3">
                                <Badge tone={paymentTone(order.payment_status)}>{order.payment_status}</Badge>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex gap-1">
                                  {order.payment_status !== 'Оплачен' && (
                                    <IconBtn onClick={() => handleConfirmPayment(order.id)} title="Подтвердить оплату" className="text-emerald-500">
                                      <CheckCircle2 className="w-5 h-5" />
                                    </IconBtn>
                                  )}
                                  <IconBtn onClick={() => handleDownloadPDF(order.id)} title="Скачать накладную" className="text-blue-500">
                                    <FileText className="w-5 h-5" />
                                  </IconBtn>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                </>
              )}
            </div>
          )}

          {/* ===== КЛИЕНТЫ ===== */}
          {activeTab === 'users' && (
            <div>
              <TabHead skin={skin} title="Клиенты" subtitle={`Всего: ${customers.length}`}>
                <Btn
                  skin={skin}
                  onClick={() => {
                    if (customers.length === 0) {
                      toast.error('Клиентов пока нет');
                      return;
                    }
                    downloadCsv(
                      `klienty-${today()}.csv`,
                      ['ID', 'Имя', 'Компания', 'Телефон', 'ИНН', 'E-mail', 'Адрес', 'Тип', 'Баланс', 'Своя цена', 'Статус'],
                      customers.map((u: any) => [
                        u.id,
                        u.full_name,
                        u.company_name,
                        u.phone,
                        u.inn,
                        u.email,
                        u.delivery_address,
                        u.role === 'legal' ? 'Юрлицо' : 'Частное лицо',
                        u.balance ?? 0,
                        u.custom_price ?? '',
                        u.is_active === false ? 'Заблокирован' : 'Активен',
                      ]),
                    );
                    toast.success(`Выгружено клиентов: ${customers.length}`);
                  }}
                >
                  <Download className="w-4 h-4" />
                  Выгрузить
                </Btn>
                <Btn
                  skin={skin}
                  tone="primary"
                  onClick={() => {
                    setEditingUser(null);
                    setUserForm({ full_name: '', phone: '', email: '', company_name: '', inn: '', delivery_address: '', custom_price: '', password: '' });
                    setShowUserModal(true);
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Добавить юрлицо
                </Btn>
              </TabHead>

              <Panel skin={skin} className="p-4 mb-4">
                <Field skin={skin} label="Поиск по клиентам">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Имя, компания, телефон, ИНН"
                    className={inputClass(skin)}
                  />
                </Field>
              </Panel>

              {filteredUsers.length === 0 ? (
                <Panel skin={skin}>
                  <Empty skin={skin}>{searchTerm ? 'По этому запросу никого не нашлось' : 'Клиентов пока нет'}</Empty>
                </Panel>
              ) : (
                <>
                  <div className="lg:hidden space-y-3">
                    {filteredUsers.map((user: any) => (
                      <Panel key={user.id} skin={skin} className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="min-w-0">
                            <div className={`font-semibold truncate ${skin.text}`}>{user.full_name || user.username}</div>
                            {user.company_name && <div className={`text-xs truncate ${skin.muted}`}>{user.company_name}</div>}
                          </div>
                          <span className={`font-bold shrink-0 ${(user.balance || 0) > 0 ? 'text-emerald-500' : skin.muted}`}>
                            {money(user.balance || 0)}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 mb-3">
                          <Badge tone={user.role === 'legal' ? 'purple' : 'blue'}>{user.role === 'legal' ? 'Юрлицо' : 'Частное лицо'}</Badge>
                          <Badge tone={user.is_active === false ? 'red' : 'green'}>
                            {user.is_active === false ? 'Заблокирован' : 'Активен'}
                          </Badge>
                        </div>

                        <div className={`space-y-0.5 pb-3 mb-3 border-b ${skin.border}`}>
                          <Row skin={skin} label="Телефон">
                            <a href={`tel:${user.phone}`} className="inline-flex items-center min-h-[44px] text-blue-500">
                              {user.phone}
                            </a>
                          </Row>
                          {user.inn && <Row skin={skin} label="ИНН">{user.inn}</Row>}
                          {user.custom_price != null && <Row skin={skin} label="Своя цена">{money(user.custom_price)}</Row>}
                          {user.delivery_address && <Row skin={skin} label="Адрес">{user.delivery_address}</Row>}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Btn
                            skin={skin}
                            onClick={() => {
                              setEditingUser(user);
                              setUserForm({
                                full_name: user.full_name || '',
                                phone: user.phone || '',
                                email: user.email || '',
                                company_name: user.company_name || '',
                                inn: user.inn || '',
                                delivery_address: user.delivery_address || '',
                                custom_price: user.custom_price?.toString() || '',
                                password: '',
                              });
                              setShowUserModal(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                            Изменить
                          </Btn>
                          <Btn
                            skin={skin}
                            tone="green"
                            onClick={() => {
                              setSelectedUser(user);
                              setBalanceType('add');
                              setShowBalanceModal(true);
                            }}
                          >
                            <DollarSign className="w-4 h-4" />
                            Баланс
                          </Btn>
                          <Btn skin={skin} tone="yellow" onClick={() => handleToggleUserBlock(user)}>
                            {user.is_active === false ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                            {user.is_active === false ? 'Разблокировать' : 'Заблокировать'}
                          </Btn>
                          <Btn skin={skin} tone="red" onClick={() => handleDeleteUser(user.id)}>
                            <Trash2 className="w-4 h-4" />
                            Удалить
                          </Btn>
                        </div>
                      </Panel>
                    ))}
                  </div>

                  <Panel skin={skin} className="hidden lg:block overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className={darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}>
                          <tr className={skin.muted}>
                            {['Клиент', 'Телефон', 'ИНН', 'Тип', 'Баланс', 'Статус', 'Действия'].map((h) => (
                              <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((user: any) => (
                            <tr key={user.id} className={`border-t ${skin.border}`}>
                              <td className="px-4 py-3">
                                <div className={skin.text}>{user.full_name || user.username}</div>
                                {user.company_name && <div className={`text-xs ${skin.muted}`}>{user.company_name}</div>}
                              </td>
                              <td className="px-4 py-3">
                                <a href={`tel:${user.phone}`} className="text-blue-500">
                                  {user.phone}
                                </a>
                              </td>
                              <td className={`px-4 py-3 ${skin.muted}`}>{user.inn || '—'}</td>
                              <td className="px-4 py-3">
                                <Badge tone={user.role === 'legal' ? 'purple' : 'blue'}>{user.role === 'legal' ? 'Юрлицо' : 'Частное'}</Badge>
                              </td>
                              <td className={`px-4 py-3 font-bold whitespace-nowrap ${(user.balance || 0) > 0 ? 'text-emerald-500' : skin.muted}`}>
                                {money(user.balance || 0)}
                              </td>
                              <td className="px-4 py-3">
                                <Badge tone={user.is_active === false ? 'red' : 'green'}>
                                  {user.is_active === false ? 'Заблокирован' : 'Активен'}
                                </Badge>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex gap-1">
                                  <IconBtn
                                    onClick={() => {
                                      setEditingUser(user);
                                      setUserForm({
                                        full_name: user.full_name || '',
                                        phone: user.phone || '',
                                        email: user.email || '',
                                        company_name: user.company_name || '',
                                        inn: user.inn || '',
                                        delivery_address: user.delivery_address || '',
                                        custom_price: user.custom_price?.toString() || '',
                                        password: '',
                                      });
                                      setShowUserModal(true);
                                    }}
                                    title="Изменить"
                                    className="text-blue-500"
                                  >
                                    <Edit className="w-5 h-5" />
                                  </IconBtn>
                                  <IconBtn
                                    onClick={() => {
                                      setSelectedUser(user);
                                      setBalanceType('add');
                                      setShowBalanceModal(true);
                                    }}
                                    title="Изменить баланс"
                                    className="text-emerald-500"
                                  >
                                    <DollarSign className="w-5 h-5" />
                                  </IconBtn>
                                  <IconBtn
                                    onClick={() => handleToggleUserBlock(user)}
                                    title={user.is_active === false ? 'Разблокировать' : 'Заблокировать'}
                                    className="text-amber-500"
                                  >
                                    {user.is_active === false ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                                  </IconBtn>
                                  <IconBtn
                                    onClick={() => {
                                      if (confirm(`Удалить все заказы клиента ${user.full_name || user.username}? Отменить будет нельзя.`)) {
                                        handleDeleteUserOrders(user.id);
                                      }
                                    }}
                                    title="Удалить заказы клиента"
                                    className="text-orange-500"
                                  >
                                    <ShoppingCart className="w-5 h-5" />
                                  </IconBtn>
                                  <IconBtn onClick={() => handleDeleteUser(user.id)} title="Удалить клиента" className="text-red-500">
                                    <Trash2 className="w-5 h-5" />
                                  </IconBtn>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Panel>
                </>
              )}
            </div>
          )}

          {/* ===== ТОВАРЫ ===== */}
          {activeTab === 'products' && (
            <div>
              <TabHead skin={skin} title="Товары" subtitle={`Всего: ${products.length}`}>
                <Btn
                  skin={skin}
                  onClick={() => {
                    if (products.length === 0) {
                      toast.error('Товаров пока нет');
                      return;
                    }
                    downloadCsv(
                      `tovary-${today()}.csv`,
                      ['ID', 'Название', 'Объём, л', 'Цена', 'Остаток', 'Код 1С', 'Активен'],
                      products.map((p: any) => [
                        p.id,
                        p.name,
                        p.volume_liters,
                        p.price,
                        p.stock_quantity,
                        p.external_id || '',
                        p.is_active === false ? 'Нет' : 'Да',
                      ]),
                    );
                    toast.success(`Выгружено товаров: ${products.length}`);
                  }}
                >
                  <Download className="w-4 h-4" />
                  Выгрузить
                </Btn>
                <Btn
                  skin={skin}
                  tone="primary"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductForm({ name: '', description: '', volume_liters: '', price: '', stock_quantity: '', wholesale_price: '', wholesale_min_qty: '', image_url: '', category: 'Вода' });
                    setShowProductModal(true);
                  }}
                >
                  <Plus className="w-4 h-4" />
                  Добавить
                </Btn>
              </TabHead>

              {lowStockProducts.length > 0 && (
                <Panel skin={skin} className={`p-4 mb-4 ${darkMode ? '!bg-red-900/20 !border-red-800' : '!bg-red-50 !border-red-200'}`}>
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <div className={`font-semibold ${skin.text}`}>Заканчивается товар</div>
                      <div className={skin.muted}>
                        Остаток {lowStockThreshold} шт. и меньше у: {lowStockProducts.map((p: any) => p.name).join(', ')}. Порог задаётся
                        в настройках.
                      </div>
                    </div>
                  </div>
                </Panel>
              )}

              <Panel skin={skin} className="p-4 mb-4">
                <Field skin={skin} label="Поиск по названию">
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Название товара"
                    className={inputClass(skin)}
                  />
                </Field>
              </Panel>

              {filteredProducts.length === 0 ? (
                <Panel skin={skin}>
                  <Empty skin={skin}>{productSearch ? 'Ничего не найдено' : 'Товаров пока нет — добавьте первый'}</Empty>
                </Panel>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredProducts.map((product: any) => {
                    const low = (product.stock_quantity ?? 0) <= lowStockThreshold;
                    return (
                      <Panel key={product.id} skin={skin} className="p-4">
                        <div className="flex items-start gap-3 mb-3">
                          {product.image_url ? (
                            <img src={product.image_url} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                          ) : (
                            <div className={`w-16 h-16 rounded-xl shrink-0 flex items-center justify-center ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                              <Package className={`w-7 h-7 ${skin.muted}`} />
                            </div>
                          )}
                          <div className="min-w-0 grow">
                            <div className={`font-semibold ${skin.text}`}>{product.name}</div>
                            <div className={`text-xs ${skin.muted}`}>{product.volume_liters} л</div>
                            <div className={`text-lg font-bold mt-1 ${skin.text}`}>{money(product.price)}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 mb-3">
                          <Badge tone={low ? 'red' : 'green'}>Остаток: {product.stock_quantity} шт.</Badge>
                          {product.external_id && <Badge tone="gray">1С: {product.external_id}</Badge>}
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <Btn
                            skin={skin}
                            onClick={() => {
                              setEditingProduct(product);
                              setProductForm({
                                name: product.name || '',
                                description: product.description || '',
                                volume_liters: product.volume_liters?.toString() || '',
                                price: product.price?.toString() || '',
                                stock_quantity: product.stock_quantity?.toString() || '',
                                wholesale_price: product.wholesale_price?.toString() || '',
                                wholesale_min_qty: product.wholesale_min_qty?.toString() || '',
                                image_url: product.image_url || '',
                                category: product.category || 'Вода',
                              });
                              setShowProductModal(true);
                            }}
                          >
                            <Edit className="w-4 h-4" />
                            Изменить
                          </Btn>
                          <Btn skin={skin} tone="red" onClick={() => handleDeleteProduct(product.id)}>
                            <Trash2 className="w-4 h-4" />
                            Удалить
                          </Btn>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===== ОТЗЫВЫ ===== */}
          {activeTab === 'reviews' && (
            <div>
              <TabHead
                skin={skin}
                title="Отзывы"
                subtitle={pendingReviews.length > 0 ? `На модерации: ${pendingReviews.length}` : 'Все отзывы обработаны'}
              />

              <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                {['Все', 'На модерации', 'Опубликованные'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setReviewFilter(f)}
                    className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-medium border transition
                      ${reviewFilter === f
                        ? 'bg-blue-600 text-white border-blue-600'
                        : darkMode
                          ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                          : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {filteredReviews.length === 0 ? (
                <Panel skin={skin}>
                  <Empty skin={skin}>{reviews.length === 0 ? 'Отзывов пока нет' : 'В этой группе отзывов нет'}</Empty>
                </Panel>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((review: any) => (
                    <Panel key={review.id} skin={skin} className="p-4">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <div className={`font-semibold truncate ${skin.text}`}>{review.user_name}</div>
                          <div className={`text-xs ${skin.muted}`}>{dateTime(review.created_at)}</div>
                        </div>
                        <Badge tone={review.is_approved ? 'green' : 'yellow'}>{review.is_approved ? 'Опубликован' : 'На модерации'}</Badge>
                      </div>

                      <div className="flex gap-0.5 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                        ))}
                      </div>

                      <p className={`text-sm mb-3 ${skin.text}`}>{review.comment || '(без текста)'}</p>

                      <div className="flex flex-wrap gap-2">
                        {review.is_approved ? (
                          <Btn skin={skin} tone="yellow" onClick={() => handleRejectReview(review.id)}>
                            Снять с публикации
                          </Btn>
                        ) : (
                          <Btn skin={skin} tone="green" onClick={() => handleApproveReview(review.id)}>
                            Опубликовать
                          </Btn>
                        )}
                        <Btn skin={skin} onClick={() => setEditingReview({ ...review })}>
                          <Edit className="w-4 h-4" />
                          Изменить
                        </Btn>
                        <Btn skin={skin} tone="red" onClick={() => handleDeleteReview(review.id)}>
                          <Trash2 className="w-4 h-4" />
                          Удалить
                        </Btn>
                      </div>
                    </Panel>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== СООБЩЕНИЯ ===== */}
          {activeTab === 'messages' && (
            <div>
              <TabHead
                skin={skin}
                title="Сообщения"
                subtitle={
                  unreadMessages.length > 0
                    ? `Непрочитанных: ${unreadMessages.length}`
                    : 'Все обращения прочитаны'
                }
              >
                <Btn skin={skin} onClick={fetchMessages}>
                  <RefreshCw className="w-4 h-4" />
                  Обновить
                </Btn>
              </TabHead>

              {messages.length === 0 ? (
                <Panel skin={skin}>
                  <Empty skin={skin}>
                    Обращений пока нет. Они появятся здесь, когда клиент напишет
                    из раздела «Обратная связь» в приложении.
                  </Empty>
                </Panel>
              ) : (
                <div className="space-y-3">
                  {messages.map((message: any) => (
                    <Panel
                      key={message.id}
                      skin={skin}
                      className={message.is_read ? '' : 'border-l-4 border-l-blue-500'}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className={`font-semibold ${skin.text}`}>
                            {message.name || 'Без имени'}
                          </p>
                          {message.phone && (
                            <a
                              href={`tel:${String(message.phone).replace(/[^\d+]/g, '')}`}
                              className="text-sm text-blue-500 hover:underline"
                            >
                              {message.phone}
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!message.is_read && <Badge tone="blue">Новое</Badge>}
                          <span className={`text-xs ${skin.muted}`}>
                            {message.created_at
                              ? new Date(message.created_at).toLocaleString('ru-RU')
                              : ''}
                          </span>
                        </div>
                      </div>

                      <p className={`text-sm whitespace-pre-line leading-relaxed ${skin.text}`}>
                        {message.text}
                      </p>

                      {!message.is_read && (
                        <div className="mt-3">
                          <Btn skin={skin} tone="green" onClick={() => markMessageRead(message.id)}>
                            Отметить прочитанным
                          </Btn>
                        </div>
                      )}
                    </Panel>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ===== ФИНАНСЫ ===== */}
          {activeTab === 'finance' && (
            <div>
              <TabHead skin={skin} title="Финансы" subtitle="Выручка и балансы клиентов">
                <Btn
                  skin={skin}
                  tone="green"
                  onClick={() => {
                    if (!financeReport || !financeReport.orders?.length) {
                      toast.error('За выбранный период нет оплаченных заказов');
                      return;
                    }
                    downloadCsv(
                      `finansy-${reportPeriod}-${today()}.csv`,
                      ['Номер', 'Дата', 'Клиент', 'Сумма'],
                      financeReport.orders.map((o: any) => [
                        o.id,
                        new Date(o.created_at).toLocaleString('ru-RU'),
                        o.customer_name,
                        o.total_price,
                      ]),
                    );
                    toast.success('Отчёт выгружен');
                  }}
                >
                  <Download className="w-4 h-4" />
                  Выгрузить отчёт
                </Btn>
              </TabHead>

              <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                {[
                  { id: 'day', label: 'День' },
                  { id: 'week', label: 'Неделя' },
                  { id: 'month', label: 'Месяц' },
                  { id: 'year', label: 'Год' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setReportPeriod(p.id)}
                    className={`shrink-0 min-h-[44px] px-4 rounded-xl text-sm font-medium border transition
                      ${reportPeriod === p.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : darkMode
                          ? 'border-gray-600 text-gray-300 hover:bg-gray-700'
                          : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {financeReport && (
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
                  <StatCard skin={skin} label="Всего за период" value={money(financeReport.total_revenue || 0)} icon={<DollarSign className="w-5 h-5" />} tint="green" />
                  <StatCard skin={skin} label="С заказов" value={money(financeReport.total_income || 0)} icon={<ShoppingCart className="w-5 h-5" />} tint="blue" />
                  <StatCard skin={skin} label="Пополнения баланса" value={money(financeReport.total_deposits || 0)} icon={<TrendingUp className="w-5 h-5" />} tint="purple" />
                  <StatCard skin={skin} label="Оплаченных заказов" value={financeReport.orders_count || 0} icon={<Activity className="w-5 h-5" />} tint="yellow" />
                </div>
              )}

              <Panel skin={skin} className="p-4 sm:p-5 mb-5">
                <h3 className={`font-semibold mb-4 ${skin.text}`}>Выручка по дням</h3>
                {orders.length === 0 ? (
                  <Empty skin={skin}>Заказов пока нет</Empty>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={dailySeries} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                      <XAxis dataKey="name" stroke={darkMode ? '#9ca3af' : '#6b7280'} fontSize={12} />
                      <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          background: darkMode ? '#1f2937' : '#fff',
                          border: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
                          borderRadius: 12,
                          color: darkMode ? '#fff' : '#111',
                        }}
                        formatter={(value: any) => [money(value), 'Выручка']}
                      />
                      <Bar dataKey="revenue" fill="#10b981" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Panel>

              <Panel skin={skin} className="p-4 sm:p-5">
                <h3 className={`font-semibold mb-4 ${skin.text}`}>Балансы клиентов</h3>
                {balances.length === 0 ? (
                  <Empty skin={skin}>Нет клиентов с балансом</Empty>
                ) : (
                  <div className="space-y-2">
                    {balances.map((b: any) => (
                      <div
                        key={b.user_id ?? b.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-xl ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}
                      >
                        <div className="min-w-0">
                          <div className={`text-sm font-medium truncate ${skin.text}`}>{b.full_name || b.company_name || b.username}</div>
                          <div className={`text-xs truncate ${skin.muted}`}>{b.phone}</div>
                        </div>
                        <span className={`font-bold shrink-0 ${(b.balance || 0) > 0 ? 'text-emerald-500' : skin.muted}`}>
                          {money(b.balance || 0)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            </div>
          )}

          {/* ===== НАСТРОЙКИ ===== */}
          {activeTab === 'couriers' && (
            <div className="space-y-4 max-w-4xl">
              <div className={`rounded-2xl p-5 ${skin.card} shadow-lg`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-blue-500 flex items-center justify-center shadow-lg">
                      <Truck className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className={`text-xl font-bold ${skin.text}`}>Курьеры</h2>
                      <p className={`text-sm ${skin.muted}`}>Полный контроль доставки</p>
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder="🔍 Поиск курьера..."
                      value={courierSearch}
                      onChange={(e) => setCourierSearch(e.target.value)}
                      className={`p-2 rounded-lg border text-sm ${skin.input}`}
                    />
                    <button onClick={() => setShowCourierModal(true)} className="px-3 py-1.5 rounded-lg bg-green-500 text-white text-xs font-bold">+ Добавить</button>
                    <button onClick={fetchCouriers} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${skin.input}`}>🔄</button>
                  </div>
                </div>
              </div>
              
              {couriers.length === 0 ? (
                <p className={`${skin.muted} text-center py-8`}>Курьеры не найдены</p>
              ) : (
                <div className="grid gap-4">
                  {couriers.map((courier: any) => (
                    <div key={courier.id} className={`rounded-2xl p-5 ${skin.card} shadow-md`}>
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white ${courier.id === 0 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' : 'bg-gradient-to-br from-green-500 to-emerald-600'}`}>
                          {courier.id === 0 ? '📦' : (courier.full_name || 'К').charAt(0)}
                        </div>
                        <div className="flex-1">
                          <h3 className={`font-bold ${skin.text}`}>{courier.full_name || courier.username}</h3>
                          <p className={`text-xs ${skin.muted}`}>📞 {courier.phone || '—'}</p>
                          <p className={`text-xs ${skin.muted}`}>
                            {courier.shift ? 
                              (courier.shift === 'morning' ? '🌅 Утро' : courier.shift === 'day' ? '☀️ День' : '🌙 Вечер') : 
                              '📅 Нет смены'} | 
                            💰 {courier.balance || 0} ₽ | 
                            ⭐ {courier.delivered_today > 5 ? '5.0' : '4.5'}
                          </p>
                        </div>
                        <div className="flex gap-1 flex-wrap">
                          {courier.id !== 0 && (
                            <>
                              <button
                                onClick={() => toggleCourierActive(courier.id, courier.is_active)}
                                className={`px-2 py-1 rounded-lg text-xs font-bold ${courier.is_active ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}
                              >
                                {courier.is_active ? '🔴 Деактивировать' : '🟢 Активировать'}
                              </button>
                              <button onClick={() => setBalanceModal({ courier_id: courier.id, courier_name: courier.full_name, current_balance: courier.balance || 0 })} className="px-2 py-1 rounded-lg bg-green-50 text-green-700 text-xs font-bold">+ Начислить</button>
                              <button onClick={() => { setBalanceType('deduct'); setBalanceModal({ courier_id: courier.id, courier_name: courier.full_name, current_balance: courier.balance || 0 }); }} className="px-2 py-1 rounded-lg bg-red-50 text-red-700 text-xs font-bold">- Списать</button>
                              <button onClick={() => showCourierInfo(courier)} className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">📊</button>
                              <button onClick={() => viewCourierHistory(courier.id, courier.full_name)} className="px-2 py-1 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold">📜</button>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div className={`p-3 rounded-xl text-center ${skin.input}`}>
                          <p className={`text-xl font-bold ${skin.text}`}>{courier.active_orders}</p>
                          <p className={`text-[10px] ${skin.muted}`}>Активных</p>
                        </div>
                        <div className={`p-3 rounded-xl text-center ${skin.input}`}>
                          <p className="text-xl font-bold text-green-600">{courier.delivered_today}</p>
                          <p className={`text-[10px] ${skin.muted}`}>Доставлено</p>
                        </div>
                        <div className={`p-3 rounded-xl text-center ${skin.input}`}>
                          <p className="text-xl font-bold text-blue-600">{courier.new_orders_available || 0}</p>
                          <p className={`text-[10px] ${skin.muted}`}>Свободных</p>
                        </div>
                      </div>
                      
                      {courier.active_orders_list && courier.active_orders_list.length > 0 && (
                        <div className="space-y-2">
                          {courier.active_orders_list.map((order: any) => (
                            <div key={order.id} className={`p-3 rounded-xl border ${skin.border}`}>
                              <div className="flex justify-between mb-1">
                                <p className={`text-sm font-medium ${skin.text}`}>📍 {order.delivery_address}</p>
                                <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">{order.status}</span>
                              </div>
                              <p className={`text-xs ${skin.muted}`}>👤 {order.customer_name} | 💰 {order.total_price} ₽ {order.accepted_at ? <span className="text-green-600 font-bold">| ⏱ {formatTimer(order.accepted_at)}</span> : ''}</p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                <button onClick={() => setSelectedCourierDetail(order)} className="text-[10px] px-2 py-1 rounded bg-purple-50 text-purple-700 font-bold">📋 Детали</button>
                                <button onClick={() => changeOrderStatus(order.id, 'new')} className="text-[10px] px-2 py-1 rounded bg-yellow-50 text-yellow-700 font-bold">В новые</button>
                                <button onClick={() => changeOrderStatus(order.id, 'in_transit')} className="text-[10px] px-2 py-1 rounded bg-blue-50 text-blue-700 font-bold">В пути</button>
                                <button onClick={() => changeOrderStatus(order.id, 'delivered')} className="text-[10px] px-2 py-1 rounded bg-green-50 text-green-700 font-bold">Доставлен</button>
                                <button onClick={() => changeOrderStatus(order.id, 'cancelled')} className="text-[10px] px-2 py-1 rounded bg-red-50 text-red-700 font-bold">Отменить</button>
                                <button onClick={() => unassignOrder(order.id)} className="text-[10px] px-2 py-1 rounded bg-gray-50 text-gray-600 font-bold">Снять</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'courier-management' && (
            <div className="space-y-4 max-w-4xl">
              <h2 className={`text-xl font-bold ${skin.text}`}>📊 Управление курьерами</h2>
              <div className="flex gap-2">
                <button onClick={() => setActiveManagementTab('shifts')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeManagementTab === 'shifts' ? 'bg-blue-500 text-white' : skin.input}`}>📅 Смены</button>
                <button onClick={() => setActiveManagementTab('comparison')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeManagementTab === 'comparison' ? 'bg-blue-500 text-white' : skin.input}`}>🏆 Сравнение</button>
                <button onClick={() => setActiveManagementTab('salary')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeManagementTab === 'salary' ? 'bg-blue-500 text-white' : skin.input}`}>💰 Зарплата</button>
                <button onClick={() => setActiveManagementTab('analytics')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeManagementTab === 'analytics' ? 'bg-blue-500 text-white' : skin.input}`}>📈 Аналитика</button>
              </div>
              
              {activeManagementTab === 'shifts' && (
                <div className="space-y-3">
                  {courierShifts.map((courier: any) => (
                    <div key={courier.id} className={`p-4 rounded-xl ${skin.card} border ${skin.border}`}>
                      <h3 className={`font-bold ${skin.text} mb-2`}>{courier.full_name}</h3>
                      <div className="flex gap-2 flex-wrap">
                        {['morning', 'day', 'evening'].map((shift) => (
                          <button key={shift} onClick={() => updateShift(courier.id, shift)} className={`px-3 py-1.5 rounded-lg text-sm font-bold ${courier.shift === shift ? 'bg-blue-500 text-white' : skin.input}`}>
                            {shift === 'morning' ? '🌅 Утро' : shift === 'day' ? '☀️ День' : '🌙 Вечер'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {activeManagementTab === 'comparison' && (
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`border-b ${skin.border}`}>
                      <th className={`p-3 text-left ${skin.text}`}>Курьер</th>
                      <th className={`p-3 text-center ${skin.text}`}>Заказы</th>
                      <th className={`p-3 text-center ${skin.text}`}>Доставлено</th>
                      <th className={`p-3 text-center ${skin.text}`}>Зарплата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courierComparison.map((c: any, i: number) => (
                      <tr key={c.id} className={`border-b ${skin.border}`}>
                        <td className={`p-3 font-semibold ${skin.text}`}>{i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : ''}{c.full_name}</td>
                        <td className={`p-3 text-center ${skin.text}`}>{c.total_orders}</td>
                        <td className="p-3 text-center text-green-600 font-bold">{c.delivered}</td>
                        <td className="p-3 text-center font-bold text-green-600">{c.salary} ₽</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              
              {activeManagementTab === 'salary' && (
                <div className="space-y-3">
                  {salaries.map((s: any) => (
                    <div key={s.courier_id} className={`p-4 rounded-xl ${skin.card} border ${skin.border}`}>
                      <div className="flex justify-between mb-2">
                        <h3 className={`font-bold ${skin.text}`}>{s.courier_name}</h3>
                        <span className={`text-sm font-bold ${s.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>Баланс: {s.balance} ₽</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-3">
                        <div className={`p-2 rounded-lg text-center ${skin.input}`}>
                          <p className={`text-lg font-bold ${skin.text}`}>{s.delivered_count}</p>
                          <p className={`text-[10px] ${skin.muted}`}>Доставлено</p>
                        </div>
                        <div className={`p-2 rounded-lg text-center ${skin.input}`}>
                          <p className={`text-lg font-bold ${skin.text}`}>{s.salary_per_delivery} ₽</p>
                          <p className={`text-[10px] ${skin.muted}`}>За доставку</p>
                        </div>
                        <div className={`p-2 rounded-lg text-center ${skin.input}`}>
                          <p className="text-lg font-bold text-green-600">{s.total_salary} ₽</p>
                          <p className={`text-[10px] ${skin.muted}`}>Итого</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => { setBalanceType('add'); setBalanceModal({ courier_id: s.courier_id, courier_name: s.courier_name, current_balance: s.balance }); }} className="px-3 py-1.5 rounded-lg bg-green-500 text-white text-xs font-bold">+ Начислить</button>
                        <button onClick={() => { setBalanceType('deduct'); setBalanceModal({ courier_id: s.courier_id, courier_name: s.courier_name, current_balance: s.balance }); }} className="px-3 py-1.5 rounded-lg bg-red-500 text-white text-xs font-bold">- Списать</button>
                        <button onClick={() => paySalary(s.courier_id, s.total_salary)} className="px-3 py-1.5 rounded-lg bg-blue-500 text-white text-xs font-bold">💰 Выплатить</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {balanceModal && (
            <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setBalanceModal(null)}>
              <div className={`${skin.card} rounded-2xl max-w-md w-full p-6`} onClick={(e) => e.stopPropagation()}>
                <h3 className={`font-bold text-lg ${skin.text} mb-4`}>{balanceType === 'add' ? '💚 Начислить' : '❤️ Списать'} — {balanceModal.courier_name}</h3>
                <p className={`text-center text-2xl font-bold mb-3`}>{balanceModal.current_balance} ₽</p>
                <input type="number" value={balanceAmount} onChange={(e) => setBalanceAmount(e.target.value)} placeholder="Сумма" className={`w-full p-3 rounded-xl border ${skin.input} mb-3`} />
                <button onClick={updateBalance} className={`w-full py-3 rounded-xl text-white font-bold ${balanceType === 'add' ? 'bg-green-500' : 'bg-red-500'}`}>{balanceType === 'add' ? '💚 Начислить' : '❤️ Списать'}</button>
              </div>
            </div>
          )}

          {selectedCourierDetail && (
            <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelectedCourierDetail(null)}>
              <div className={`${skin.card} rounded-2xl max-w-lg w-full p-5 max-h-[80vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
                <h3 className={`font-bold text-lg ${skin.text} mb-3`}>Заказ #{selectedCourierDetail.id}</h3>
                <p><strong>Статус:</strong> {selectedCourierDetail.status}</p>
                <p><strong>Адрес:</strong> {selectedCourierDetail.delivery_address}</p>
                <p><strong>Клиент:</strong> {selectedCourierDetail.customer_name}</p>
                <p><strong>Сумма:</strong> {selectedCourierDetail.total_price} ₽</p>
                {selectedCourierDetail.accepted_at && <p><strong>⏱ В работе:</strong> {formatTimer(selectedCourierDetail.accepted_at)}</p>}
                <button onClick={() => setSelectedCourierDetail(null)} className="mt-3 px-4 py-2 bg-gray-500 text-white rounded-lg">Закрыть</button>
              </div>
            </div>
          )}

          {showCourierModal && (
            <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowCourierModal(false)}>
              <div className={`${skin.card} rounded-2xl max-w-md w-full p-6`} onClick={(e) => e.stopPropagation()}>
                <h3 className={`font-bold text-lg ${skin.text} mb-4`}>Новый курьер</h3>
                <input placeholder="Полное имя" value={courierForm.full_name} onChange={(e) => setCourierForm({ ...courierForm, full_name: e.target.value })} className={`w-full p-3 rounded-xl border ${skin.input} mb-2`} />
                <input placeholder="Логин" value={courierForm.username} onChange={(e) => setCourierForm({ ...courierForm, username: e.target.value })} className={`w-full p-3 rounded-xl border ${skin.input} mb-2`} />
                <input placeholder="Пароль" type="password" value={courierForm.password} onChange={(e) => setCourierForm({ ...courierForm, password: e.target.value })} className={`w-full p-3 rounded-xl border ${skin.input} mb-2`} />
                <input placeholder="Телефон" value={courierForm.phone} onChange={(e) => setCourierForm({ ...courierForm, phone: e.target.value })} className={`w-full p-3 rounded-xl border ${skin.input} mb-3`} />
                <button onClick={createCourier} className="w-full py-3 rounded-xl bg-green-500 text-white font-bold">Создать</button>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5 max-w-3xl">
              <TabHead skin={skin} title="Настройки" subtitle="Контакты, доставка и доступ" />

              {/* Контакты */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Phone className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                    <h3 className={`font-semibold ${skin.text}`}>Контакты компании</h3>
                    <p className={`text-xs ${skin.muted}`}>Эти данные доступны сайту по адресу /api/admin/settings/public</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field skin={skin} label="Название компании">
                    <input
                      className={inputClass(skin)}
                      value={settingsForm.company_name || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, company_name: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Основной телефон">
                    <input
                      className={inputClass(skin)}
                      inputMode="tel"
                      value={settingsForm.phone_main || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone_main: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Дополнительный телефон">
                    <input
                      className={inputClass(skin)}
                      inputMode="tel"
                      value={settingsForm.phone_extra || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone_extra: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="E-mail">
                    <input
                      className={inputClass(skin)}
                      inputMode="email"
                      value={settingsForm.email || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Адрес">
                    <input
                      className={inputClass(skin)}
                      value={settingsForm.address || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Часы работы">
                    <input
                      className={inputClass(skin)}
                      value={settingsForm.work_hours || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, work_hours: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field skin={skin} label="Ссылка на Telegram">
                      <input
                        className={inputClass(skin)}
                        value={settingsForm.telegram || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, telegram: e.target.value })}
                      />
                    </Field>
                  </div>
                </div>
              </Panel>

              {/* Доставка */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Truck className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className={`font-semibold ${skin.text}`}>Доставка и заказы</h3>
                    <p className={`text-xs ${skin.muted}`}>Справочные условия — в сумму заказа автоматически не добавляются</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Field skin={skin} label="Стоимость доставки, ₽">
                    <input
                      className={inputClass(skin)}
                      inputMode="numeric"
                      value={settingsForm.delivery_price || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, delivery_price: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Бесплатная доставка от, ₽">
                    <input
                      className={inputClass(skin)}
                      inputMode="numeric"
                      value={settingsForm.free_delivery_from || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, free_delivery_from: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Время доставки, минут">
                    <input
                      className={inputClass(skin)}
                      inputMode="numeric"
                      value={settingsForm.delivery_time_minutes || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, delivery_time_minutes: e.target.value })}
                    />
                  </Field>
                  <Field skin={skin} label="Минимальная сумма заказа, ₽">
                    <input
                      className={inputClass(skin)}
                      inputMode="numeric"
                      value={settingsForm.min_order_sum || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, min_order_sum: e.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field
                      skin={skin}
                      label="Предупреждать об остатке, шт."
                      hint="Товары с остатком меньше или равным этому числу отмечаются как заканчивающиеся"
                    >
                      <input
                        className={inputClass(skin)}
                        inputMode="numeric"
                        value={settingsForm.low_stock_threshold || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, low_stock_threshold: e.target.value })}
                      />
                    </Field>
                  </div>

                  {/* Баннер на главной в приложении */}
                  <div className="sm:col-span-2">
                    <Field
                      skin={skin}
                      label="Заголовок баннера в приложении"
                      hint="Верхняя надпись на синем баннере главного экрана. Пусто — приложение напишет настоящие условия доставки"
                    >
                      <input
                        className={inputClass(skin)}
                        value={settingsForm.promo_title || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, promo_title: e.target.value })}
                        placeholder="Например: Скидка 10% на первый заказ"
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Field
                      skin={skin}
                      label="Текст баннера в приложении"
                      hint="Одна-две строки под заголовком. Пишите только то, что готовы выполнить — это видит каждый клиент"
                    >
                      <input
                        className={inputClass(skin)}
                        value={settingsForm.promo_text || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, promo_text: e.target.value })}
                        placeholder="Например: Действует до конца месяца, скажите курьеру"
                      />
                    </Field>
                  </div>
                </div>

              </Panel>

              {/* Первый экран приложения */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <Smartphone className="w-5 h-5 text-sky-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-semibold ${skin.text}`}>Первый экран приложения</h3>
                    <p className={`text-xs ${skin.muted}`}>Что клиент видит, открыв приложение</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <Field skin={skin} label="Заголовок" hint="Крупная надпись поверх фотографии">
                    <input
                      className={inputClass(skin)}
                      value={settingsForm.hero_title || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, hero_title: e.target.value })}
                      placeholder="Доставка воды"
                    />
                  </Field>
                  <Field skin={skin} label="Подпись" hint="Одна строка под заголовком">
                    <input
                      className={inputClass(skin)}
                      value={settingsForm.hero_subtitle || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, hero_subtitle: e.target.value })}
                      placeholder="Кристальная чистота в каждой капле"
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <label className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border cursor-pointer
                                     ${skin.border} ${skin.text} active:bg-black/5`}>
                    <Upload className="w-4 h-4" />
                    {heroUploading ? 'Загружаю…' : 'Выбрать фотографию'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={heroUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) uploadHero(file);
                      }}
                    />
                  </label>
                  <Btn
                    skin={skin}
                    tone="gray"
                    onClick={() => setSettingsForm({ ...settingsForm, hero_image: '/bottle-bg.png' })}
                  >
                    Взять готовую бутыль
                  </Btn>
                  {settingsForm.hero_image && (
                    <Btn skin={skin} tone="red" onClick={() => setSettingsForm({ ...settingsForm, hero_image: '' })}>
                      Убрать фотографию
                    </Btn>
                  )}
                </div>

                {settingsForm.hero_image ? (
                  <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'rgba(0,0,0,0.1)' }}>
                    <div
                      className="h-44 relative"
                      style={{
                        backgroundImage: `url(${settingsForm.hero_image})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-sky-700/85 via-sky-700/55 to-sky-600/15" />
                      <div className="absolute inset-0 p-4 flex flex-col justify-center">
                        <p className="text-white text-2xl font-extrabold leading-tight">
                          {settingsForm.hero_title || 'Доставка воды'}
                        </p>
                        <p className="text-white/85 text-xs mt-1 max-w-[60%]">
                          {settingsForm.hero_subtitle || 'Кристальная чистота в каждой капле'}
                        </p>
                        <span className="mt-3 inline-flex w-fit items-center px-4 py-2 rounded-xl bg-white text-sky-700 text-sm font-semibold">
                          Заказать воду
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className={`text-sm ${skin.muted}`}>
                    Фотография не задана — первый экран покажет цветную подложку.
                    Лучше всего подходит снимок бутыли на светлом фоне: надпись
                    ложится слева, поэтому воду оставьте справа.
                  </p>
                )}
              </Panel>

              {/* Картинка фона сайта */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-semibold ${skin.text}`}>Фон сайта</h3>
                    <p className={`text-xs ${skin.muted}`}>Своя картинка вместо обычной подложки</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <label className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border cursor-pointer
                                     ${skin.border} ${skin.text} active:bg-black/5`}>
                    <Upload className="w-4 h-4" />
                    {backgroundUploading ? 'Загружаю…' : 'Выбрать картинку'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={backgroundUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) uploadBackground(file);
                      }}
                    />
                  </label>
                  <Btn
                    skin={skin}
                    tone="gray"
                    onClick={() => setSettingsForm({
                      ...settingsForm,
                      background_image: '/bottle-bg.png',
                      background_mode: settingsForm.background_mode || 'hero',
                      background_dim: settingsForm.background_dim || '70',
                    })}
                  >
                    Взять готовую бутыль
                  </Btn>
                  {settingsForm.background_image && (
                    <Btn skin={skin} tone="red" onClick={() => setSettingsForm({ ...settingsForm, background_image: '' })}>
                      Убрать фон
                    </Btn>
                  )}
                </div>

                {settingsForm.background_image ? (
                  <>
                    <div className="rounded-xl overflow-hidden border mb-4" style={{ borderColor: 'rgba(0,0,0,0.1)' }}>
                      <div
                        className="h-40 bg-gray-100 relative"
                        style={{
                          backgroundImage: `url(${settingsForm.background_image})`,
                          backgroundSize: (settingsForm.background_mode || 'hero') === 'corner' ? 'contain' : 'cover',
                          backgroundPosition: (settingsForm.background_mode || 'hero') === 'corner' ? 'right bottom' : 'center',
                          backgroundRepeat: 'no-repeat',
                        }}
                      >
                        <div
                          className="absolute inset-0 flex items-center justify-center"
                          style={{ background: `rgba(255,255,255,${Math.min(95, Number(settingsForm.background_dim ?? 55)) / 100})` }}
                        >
                          <span className="text-gray-800 font-semibold">Так это увидит клиент</span>
                        </div>
                      </div>
                    </div>

                    <Row skin={skin} label="Как показывать">
                      <div className="flex flex-wrap gap-2">
                        {[
                          { value: 'hero', label: 'Только первый экран' },
                          { value: 'page', label: 'Фоном всех страниц' },
                          { value: 'corner', label: 'Целиком в углу' },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setSettingsForm({ ...settingsForm, background_mode: option.value })}
                            className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition
                                        ${(settingsForm.background_mode || 'hero') === option.value
                                          ? 'bg-blue-600 text-white border-blue-600'
                                          : `${skin.border} ${skin.text}`}`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </Row>

                    <Row skin={skin} label="Приглушение">
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={95}
                          step={5}
                          value={Number(settingsForm.background_dim ?? 55)}
                          onChange={(e) => setSettingsForm({ ...settingsForm, background_dim: e.target.value })}
                          className="flex-1"
                        />
                        <span className={`text-sm tabular-nums w-12 text-right ${skin.text}`}>
                          {settingsForm.background_dim ?? 55}%
                        </span>
                      </div>
                    </Row>
                    <p className={`text-xs ${skin.muted}`}>
                      Чем выше приглушение, тем светлее картинка и тем легче читается текст поверх неё.
                    </p>
                  </>
                ) : (
                  <p className={`text-sm ${skin.muted}`}>
                    Пока картинка не выбрана, фоном служит обычная светлая подложка.
                    Подойдёт PNG, JPG или WebP до 6 МБ.
                  </p>
                )}
              </Panel>

              {/* Тексты сайта */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/10 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-sky-500" />
                  </div>
                  <div>
                    <h3 className={`font-semibold ${skin.text}`}>Раздел «О нас»</h3>
                    <p className={`text-xs ${skin.muted}`}>Текст на странице «О компании». Пустая строка начинает новый абзац</p>
                  </div>
                </div>

                <textarea
                  rows={10}
                  value={settingsForm.about_text || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, about_text: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 ${skin.input}`}
                />
                <p className={`text-xs mt-1 ${skin.muted}`}>
                  Абзацев: {(settingsForm.about_text || '').split(/\n\s*\n/).filter((p) => p.trim()).length}
                </p>
              </Panel>

              {/* Знания помощника */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center">
                    <Bot className="w-5 h-5 text-teal-500" />
                  </div>
                  <div>
                    <h3 className={`font-semibold ${skin.text}`}>Что помощник знает о компании</h3>
                    <p className={`text-xs ${skin.muted}`}>Чат на сайте берёт ответы отсюда</p>
                  </div>
                </div>

                <div className={`text-sm mb-3 p-3 rounded-xl ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'} ${skin.muted}`}>
                  <p className="mb-2">Три правила — больше ничего знать не нужно:</p>
                  <ul className="space-y-1 list-disc pl-4">
                    <li>Блоки отделяются <b>пустой строкой</b>, первая строка блока — тема вопроса.</li>
                    <li>
                      Строки с <code className={skin.text}>#</code> в начале — подсказки для вас.
                      Клиент их не видит.
                    </li>
                    <li>
                      <code className={skin.text}>___</code> значит «здесь нужен ваш факт».
                      Пока метка на месте, помощник этот блок <b>не использует</b> — клиент
                      не увидит «доплата ___ рублей».
                    </li>
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <Btn skin={skin} tone="gray" onClick={insertKnowledgeTemplate}>
                    {(settingsForm.assistant_knowledge || '').trim() ? 'Вернуть пустой шаблон' : 'Вставить шаблон'}
                  </Btn>
                  <Badge tone={knowledgeCounts.unfilled ? 'yellow' : 'green'}>
                    Готово {knowledgeCounts.ready} из {knowledgeCounts.total}
                  </Badge>
                  {knowledgeCounts.unfilled > 0 && (
                    <span className={`text-xs ${skin.muted}`}>
                      ждут ваших фактов: {knowledgeCounts.unfilled}
                    </span>
                  )}
                </div>

                <textarea
                  rows={18}
                  value={settingsForm.assistant_knowledge || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, assistant_knowledge: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm ${skin.input}`}
                />
                <p className={`text-xs mt-1 ${skin.muted}`}>
                  Помощник ищет по этим блокам, когда вопрос не про цены, доставку или контакты —
                  их он берёт из настроек выше и из карточек товаров
                </p>
              </Panel>

              {/* Проверка подключения языковой модели */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-violet-500" />
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-semibold ${skin.text}`}>Языковая модель</h3>
                    <p className={`text-xs ${skin.muted}`}>Отвечает вместо заготовок, когда подключена</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <Btn skin={skin} tone="gray" onClick={checkAssistant} disabled={assistantChecking}>
                    {assistantChecking ? 'Проверяю…' : 'Проверить подключение'}
                  </Btn>
                  {assistantStatus && (
                    <Badge tone={assistantStatus.working ? 'green' : 'red'}>
                      {assistantStatus.working ? 'Модель отвечает' : 'Модель не отвечает'}
                    </Badge>
                  )}
                </div>

                {assistantStatus && (
                  <div className={`text-sm rounded-xl p-3 space-y-1 ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}>
                    <p className={skin.muted}>
                      Поставщик: <span className={skin.text}>{assistantStatus.provider}</span>
                      {assistantStatus.model ? <> · модель: <span className={skin.text}>{assistantStatus.model}</span></> : null}
                    </p>
                    {assistantStatus.ca_bundle && (
                      <p className={skin.muted}>
                        Сертификат: {assistantStatus.ca_bundle_found ? 'найден' : 'не найден по указанному пути'}
                      </p>
                    )}
                    {assistantStatus.answer && (
                      <p className={skin.muted}>Ответ модели: <span className={skin.text}>{assistantStatus.answer}</span></p>
                    )}
                    {assistantStatus.error && (
                      <p className="text-red-500 break-words">{assistantStatus.error}</p>
                    )}
                    {!assistantStatus.working && (
                      <p className={skin.muted}>
                        Пока модель не отвечает, помощник берёт ответы из базы знаний выше — клиенты сбоя не видят.
                      </p>
                    )}
                  </div>
                )}
              </Panel>

              {/* Преимущества */}
              <Panel skin={skin} className="p-4 sm:p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-indigo-500" />
                  </div>
                  <div>
                    <h3 className={`font-semibold ${skin.text}`}>Блок «Наши преимущества»</h3>
                    <p className={`text-xs ${skin.muted}`}>Карточки на главной странице. Цвета подбираются сами по порядку</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {advantages.map((adv, index) => {
                    const Icon = iconByName(adv.icon);
                    return (
                      <div key={index} className={`p-3 rounded-xl ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className="w-5 h-5 shrink-0 text-indigo-500" />
                            <span className={`text-sm font-medium truncate ${skin.text}`}>Карточка {index + 1}</span>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <IconBtn
                              onClick={() => moveAdvantage(index, -1)}
                              title="Поднять выше"
                              className={index === 0 ? 'opacity-30 pointer-events-none' : skin.muted}
                            >
                              <ChevronUp className="w-5 h-5" />
                            </IconBtn>
                            <IconBtn
                              onClick={() => moveAdvantage(index, 1)}
                              title="Опустить ниже"
                              className={index === advantages.length - 1 ? 'opacity-30 pointer-events-none' : skin.muted}
                            >
                              <ChevronDown className="w-5 h-5" />
                            </IconBtn>
                            <IconBtn onClick={() => removeAdvantage(index)} title="Удалить карточку" className="text-red-500">
                              <Trash2 className="w-5 h-5" />
                            </IconBtn>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <Field skin={skin} label="Иконка">
                            <select
                              value={adv.icon}
                              onChange={(e) => updateAdvantage(index, { icon: e.target.value })}
                              className={inputClass(skin)}
                            >
                              {ICON_NAMES.map((name) => (
                                <option key={name} value={name}>
                                  {ADVANTAGE_ICONS[name].label}
                                </option>
                              ))}
                            </select>
                          </Field>
                          <Field skin={skin} label="Заголовок">
                            <input
                              value={adv.title}
                              onChange={(e) => updateAdvantage(index, { title: e.target.value })}
                              className={inputClass(skin)}
                              maxLength={80}
                            />
                          </Field>
                          <div className="sm:col-span-2">
                            <Field skin={skin} label="Описание">
                              <input
                                value={adv.desc}
                                onChange={(e) => updateAdvantage(index, { desc: e.target.value })}
                                className={inputClass(skin)}
                                maxLength={200}
                              />
                            </Field>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {advantages.length === 0 && <Empty skin={skin}>Карточек нет — блок не появится на сайте</Empty>}

                <div className="flex flex-wrap gap-2 mt-3">
                  <Btn skin={skin} onClick={addAdvantage} disabled={advantages.length >= 12}>
                    <Plus className="w-4 h-4" />
                    Добавить карточку
                  </Btn>
                  {advantages.length >= 12 && <p className={`text-xs self-center ${skin.muted}`}>Больше 12 не поместится</p>}
                </div>
              </Panel>

              <Panel skin={skin} className="p-4">
                <div className="flex flex-wrap gap-2">
                  <Btn skin={skin} tone="primary" onClick={handleSaveSettings} disabled={savingSettings}>
                    {savingSettings ? 'Сохраняем…' : 'Сохранить всё'}
                  </Btn>
                  <Btn
                    skin={skin}
                    onClick={() => {
                      setSettingsForm(shopSettings);
                      setAdvantages(parseAdvantages(shopSettings.advantages));
                    }}
                  >
                    Отменить изменения
                  </Btn>
                </div>
                <p className={`text-xs mt-2 ${skin.muted}`}>
                  Кнопка сохраняет и контакты, и доставку, и тексты сайта — всё, что выше.
                </p>
              </Panel>

              {/* Цены и доступ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Panel skin={skin} className="p-4 sm:p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                      <DollarSign className="w-5 h-5 text-amber-500" />
                    </div>
                    <h3 className={`font-semibold ${skin.text}`}>Цены на товары</h3>
                  </div>
                  <p className={`text-sm mb-4 ${skin.muted}`}>Изменить цены всех товаров в одном окне</p>
                  <Btn
                    skin={skin}
                    tone="primary"
                    className="w-full"
                    onClick={() => {
                      setPriceDrafts({});
                      setShowPriceModal(true);
                    }}
                  >
                    Изменить цены
                  </Btn>
                </Panel>

                <Panel skin={skin} className="p-4 sm:p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                      <KeyRound className="w-5 h-5 text-purple-500" />
                    </div>
                    <h3 className={`font-semibold ${skin.text}`}>Пароль администратора</h3>
                  </div>
                  <p className={`text-sm mb-4 ${skin.muted}`}>Смените стандартный пароль — под ним можно зайти в панель</p>
                  <Btn skin={skin} tone="primary" className="w-full" onClick={() => setShowPasswordModal(true)}>
                    Сменить пароль
                  </Btn>
                </Panel>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ===== ОБЩИЙ ПОИСК ===== */}
      {globalOpen && (
        <Modal
          skin={skin}
          title="Поиск по всей панели"
          onClose={() => {
            setGlobalOpen(false);
            setGlobalSearch('');
          }}
        >
          <input
            autoFocus
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Номер заказа, телефон, имя, компания или товар"
            className={inputClass(skin)}
          />

          {globalSearch.trim().length < 2 ? (
            <p className={`text-sm mt-4 ${skin.muted}`}>Введите хотя бы 2 символа</p>
          ) : globalTotal === 0 ? (
            <p className={`text-sm mt-4 ${skin.muted}`}>Ничего не нашлось</p>
          ) : (
            <div className="mt-4 space-y-4">
              {globalResults!.orders.length > 0 && (
                <div>
                  <div className={`text-xs font-semibold uppercase mb-2 ${skin.muted}`}>Заказы</div>
                  <div className="space-y-1">
                    {globalResults!.orders.map((o: any) => (
                      <button
                        key={o.id}
                        onClick={() => {
                          setOrderSearch(String(o.id));
                          setOrderStatusFilter('Все');
                          setOrderDateFrom('');
                          setOrderDateTo('');
                          setActiveTab('orders');
                          setGlobalOpen(false);
                          setGlobalSearch('');
                        }}
                        className={`w-full flex items-center justify-between gap-3 min-h-[48px] px-3 rounded-xl text-left
                          ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                      >
                        <span className={`text-sm truncate ${skin.text}`}>
                          №{o.id} · {o.customer_name}
                        </span>
                        <span className={`text-sm font-semibold shrink-0 ${skin.text}`}>{money(o.total_price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {globalResults!.users.length > 0 && (
                <div>
                  <div className={`text-xs font-semibold uppercase mb-2 ${skin.muted}`}>Клиенты</div>
                  <div className="space-y-1">
                    {globalResults!.users.map((u: any) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          setSearchTerm(u.phone || u.full_name || '');
                          setActiveTab('users');
                          setGlobalOpen(false);
                          setGlobalSearch('');
                        }}
                        className={`w-full flex items-center justify-between gap-3 min-h-[48px] px-3 rounded-xl text-left
                          ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                      >
                        <span className={`text-sm truncate ${skin.text}`}>{u.full_name || u.company_name || u.username}</span>
                        <span className={`text-xs shrink-0 ${skin.muted}`}>{u.phone}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {globalResults!.products.length > 0 && (
                <div>
                  <div className={`text-xs font-semibold uppercase mb-2 ${skin.muted}`}>Товары</div>
                  <div className="space-y-1">
                    {globalResults!.products.map((p: any) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setProductSearch(p.name);
                          setActiveTab('products');
                          setGlobalOpen(false);
                          setGlobalSearch('');
                        }}
                        className={`w-full flex items-center justify-between gap-3 min-h-[48px] px-3 rounded-xl text-left
                          ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
                      >
                        <span className={`text-sm truncate ${skin.text}`}>{p.name}</span>
                        <span className={`text-sm font-semibold shrink-0 ${skin.text}`}>{money(p.price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {/* ===== ЦЕНЫ ===== */}
      {showPriceModal && (
        <Modal
          skin={skin}
          title="Цены на товары"
          onClose={() => setShowPriceModal(false)}
          footer={
            <>
              <Btn skin={skin} tone="primary" onClick={handleSavePrices} className="grow">
                Сохранить цены
              </Btn>
              <Btn skin={skin} onClick={() => setShowPriceModal(false)}>
                Отмена
              </Btn>
            </>
          }
        >
          {products.length === 0 ? (
            <Empty skin={skin}>Товаров пока нет</Empty>
          ) : (
            <div className="space-y-3">
              {products.map((product: any) => (
                <div key={product.id} className={`p-3 rounded-xl ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}>
                  <div className={`text-sm font-medium mb-1 ${skin.text}`}>{product.name}</div>
                  <div className={`text-xs mb-2 ${skin.muted}`}>Сейчас: {money(product.price)}</div>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="Новая цена"
                    value={priceDrafts[product.id] ?? ''}
                    onChange={(e) => setPriceDrafts({ ...priceDrafts, [product.id]: e.target.value })}
                    className={inputClass(skin)}
                  />
                </div>
              ))}
              <p className={`text-xs ${skin.muted}`}>Пустые поля не изменятся — заполните только те товары, цену которых меняете.</p>
            </div>
          )}
        </Modal>
      )}

      {/* ===== СМЕНА ПАРОЛЯ ===== */}
      {showPasswordModal && (
        <Modal
          skin={skin}
          title="Смена пароля"
          onClose={() => setShowPasswordModal(false)}
          footer={
            <>
              <Btn skin={skin} tone="primary" onClick={handleChangePassword} className="grow">
                Сменить пароль
              </Btn>
              <Btn skin={skin} onClick={() => setShowPasswordModal(false)}>
                Отмена
              </Btn>
            </>
          }
        >
          <div className="space-y-3">
            <Field skin={skin} label="Текущий пароль">
              <input
                type="password"
                autoComplete="current-password"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                className={inputClass(skin)}
              />
            </Field>
            <Field skin={skin} label="Новый пароль" hint="Не короче 8 символов">
              <input
                type="password"
                autoComplete="new-password"
                value={passwordForm.next}
                onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                className={inputClass(skin)}
              />
            </Field>
            <Field skin={skin} label="Повторите новый пароль">
              <input
                type="password"
                autoComplete="new-password"
                value={passwordForm.repeat}
                onChange={(e) => setPasswordForm({ ...passwordForm, repeat: e.target.value })}
                className={inputClass(skin)}
              />
            </Field>
            <p className={`text-xs ${skin.muted}`}>После смены пароля вход выполнится заново.</p>
          </div>
        </Modal>
      )}

      {/* ===== БАЛАНС ===== */}
      {showBalanceModal && selectedUser && (
        <Modal
          skin={skin}
          title={`Баланс: ${selectedUser.full_name || selectedUser.username}`}
          onClose={() => setShowBalanceModal(false)}
          footer={
            <Btn
              skin={skin}
              tone={balanceType === 'add' ? 'green' : 'red'}
              className="grow"
              onClick={() => {
                const amount = parseFloat(balanceAmount);
                if (!(amount > 0)) {
                  toast.error('Введите сумму больше нуля');
                  return;
                }
                if (balanceType === 'subtract' && amount > (selectedUser.balance || 0)) {
                  toast.error('Нельзя списать больше, чем есть на балансе');
                  return;
                }
                handleBalanceUpdate(selectedUser.id, amount, balanceDescription, balanceType);
              }}
            >
              {balanceType === 'add' ? 'Пополнить' : 'Списать'}
            </Btn>
          }
        >
          <div className={`p-3 rounded-xl mb-4 ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}>
            <div className={`text-xs ${skin.muted}`}>Текущий баланс</div>
            <div className={`text-2xl font-bold ${skin.text}`}>{money(selectedUser.balance || 0)}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              onClick={() => setBalanceType('add')}
              className={`min-h-[48px] rounded-xl text-sm font-medium border transition
                ${balanceType === 'add' ? 'bg-emerald-600 text-white border-emerald-600' : `${skin.input}`}`}
            >
              Пополнить
            </button>
            <button
              onClick={() => setBalanceType('subtract')}
              className={`min-h-[48px] rounded-xl text-sm font-medium border transition
                ${balanceType === 'subtract' ? 'bg-red-600 text-white border-red-600' : `${skin.input}`}`}
            >
              Списать
            </button>
          </div>

          <div className="space-y-3">
            <Field skin={skin} label="Сумма, ₽">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                value={balanceAmount}
                onChange={(e) => setBalanceAmount(e.target.value)}
                placeholder="0"
                className={inputClass(skin)}
              />
            </Field>
            <Field skin={skin} label="Комментарий">
              <input
                type="text"
                value={balanceDescription}
                onChange={(e) => setBalanceDescription(e.target.value)}
                placeholder={balanceType === 'add' ? 'Пополнение баланса' : 'Списание с баланса'}
                className={inputClass(skin)}
              />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===== КЛИЕНТ ===== */}
      {showUserModal && (
        <Modal
          skin={skin}
          title={editingUser ? 'Изменить юрлицо' : 'Новое юрлицо'}
          onClose={() => setShowUserModal(false)}
          footer={
            <>
              <Btn skin={skin} tone="primary" className="grow" onClick={() => handleUserSubmit({ preventDefault: () => {} } as React.FormEvent)}>
                {editingUser ? 'Сохранить' : 'Добавить'}
              </Btn>
              <Btn skin={skin} onClick={() => setShowUserModal(false)}>
                Отмена
              </Btn>
            </>
          }
        >
          <div className="space-y-3">
            <Field skin={skin} label="Название компании *">
              <input className={inputClass(skin)} value={userForm.company_name} onChange={(e) => setUserForm({ ...userForm, company_name: e.target.value })} />
            </Field>
            <Field skin={skin} label="Контактное лицо *">
              <input className={inputClass(skin)} value={userForm.full_name} onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })} />
            </Field>
            <Field skin={skin} label="Телефон *">
              <input className={inputClass(skin)} inputMode="tel" value={userForm.phone} onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
            </Field>
            <Field skin={skin} label="ИНН *">
              <input className={inputClass(skin)} inputMode="numeric" value={userForm.inn} onChange={(e) => setUserForm({ ...userForm, inn: e.target.value })} />
            </Field>
            <Field skin={skin} label="E-mail">
              <input className={inputClass(skin)} inputMode="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
            </Field>
            <Field skin={skin} label="Адрес доставки">
              <input className={inputClass(skin)} value={userForm.delivery_address} onChange={(e) => setUserForm({ ...userForm, delivery_address: e.target.value })} />
            </Field>
            <Field skin={skin} label="Своя цена, ₽" hint="Оставьте пустым, чтобы считать по общему прайсу">
              <input className={inputClass(skin)} inputMode="decimal" value={userForm.custom_price} onChange={(e) => setUserForm({ ...userForm, custom_price: e.target.value })} />
            </Field>
            <Field skin={skin} label="Пароль" hint={editingUser ? 'Оставьте пустым, чтобы не менять' : 'По умолчанию 123456 — попросите клиента сменить'}>
              <input className={inputClass(skin)} type="text" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===== ТОВАР ===== */}
      {showProductModal && (
        <Modal
          skin={skin}
          title={editingProduct ? 'Изменить товар' : 'Новый товар'}
          onClose={() => setShowProductModal(false)}
          footer={
            <>
              <Btn skin={skin} tone="primary" className="grow" onClick={() => handleProductSubmit({ preventDefault: () => {} } as React.FormEvent)}>
                {editingProduct ? 'Сохранить' : 'Добавить'}
              </Btn>
              <Btn skin={skin} onClick={() => setShowProductModal(false)}>
                Отмена
              </Btn>
            </>
          }
        >
          <div className="space-y-3">
            <Field skin={skin} label="Название *">
              <input className={inputClass(skin)} value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
            </Field>
            <Field skin={skin} label="Описание" hint="Одна-две строки под названием в каталоге: упаковка, состав, тара">
              <textarea
                className={`${inputClass(skin)} min-h-[80px] py-2 resize-y`}
                value={productForm.description}
                maxLength={500}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                placeholder="Например: бутыль 19 литров с ручкой, многоразовая тара"
              />
            </Field>
            <Field skin={skin} label="Объём, л *">
              <input className={inputClass(skin)} inputMode="decimal" value={productForm.volume_liters} onChange={(e) => setProductForm({ ...productForm, volume_liters: e.target.value })} />
            </Field>
            <Field skin={skin} label="Цена, ₽ *">
              <input className={inputClass(skin)} inputMode="decimal" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
            </Field>
            <Field skin={skin} label="Остаток, шт. *">
              <input className={inputClass(skin)} inputMode="numeric" value={productForm.stock_quantity} onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field skin={skin} label="Оптовая цена, ₽" hint="Пусто — опта нет">
                <input
                  className={inputClass(skin)}
                  inputMode="decimal"
                  value={productForm.wholesale_price}
                  onChange={(e) => setProductForm({ ...productForm, wholesale_price: e.target.value })}
                  placeholder="300"
                />
              </Field>
              <Field skin={skin} label="Опт от, шт." hint="С какого количества">
                <input
                  className={inputClass(skin)}
                  inputMode="numeric"
                  value={productForm.wholesale_min_qty}
                  onChange={(e) => setProductForm({ ...productForm, wholesale_min_qty: e.target.value })}
                  placeholder="10"
                />
              </Field>
            </div>
            {productForm.wholesale_price && productForm.wholesale_min_qty && (
              <p className={`text-xs ${skin.muted} -mt-1`}>
                Клиент увидит: от {productForm.wholesale_min_qty} шт — {productForm.wholesale_price} ₽ за штуку.
                Скидка применится сама при оформлении.
              </p>
            )}
            <Field skin={skin} label="Раздел каталога" hint="Вкладка, в которой товар увидит клиент">
              <div className="flex flex-wrap gap-2">
                {['Вода', 'Оборудование', 'Услуги'].map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setProductForm({ ...productForm, category: name })}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium transition
                                ${(productForm.category || 'Вода') === name
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : `${skin.border} ${skin.text}`}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </Field>
            <Field skin={skin} label="Фотография" hint="Выберите файл с компьютера или телефона">
              <input
                type="file"
                accept="image/*"
                disabled={uploadingPhoto}
                onChange={(e) => handlePhotoPick(e.currentTarget)}
                className={`${inputClass(skin)} py-2`}
              />
            </Field>

            {uploadingPhoto && (
              <p className={`text-xs ${skin.muted}`}>Загружаю фотографию…</p>
            )}

            {productForm.image_url && (
              <div className="flex items-start gap-3">
                <img
                  src={productForm.image_url}
                  alt=""
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 grow">
                  <div className={`text-xs break-all ${skin.muted}`}>{productForm.image_url}</div>
                  <button
                    type="button"
                    onClick={() => setProductForm({ ...productForm, image_url: '' })}
                    className="text-xs text-red-500 mt-1 min-h-[32px]"
                  >
                    Убрать фотографию
                  </button>
                </div>
              </div>
            )}

            <Field skin={skin} label="Ссылка на фото" hint="Например /product-images/voda-19l.jpg">
              <input className={inputClass(skin)} value={productForm.image_url} onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}

      {/* ===== ОТЗЫВ ===== */}
      {editingReview && (
        <Modal
          skin={skin}
          title={`Отзыв №${editingReview.id}`}
          onClose={() => setEditingReview(null)}
          footer={
            <>
              <Btn skin={skin} tone="primary" className="grow" onClick={handleSaveReview}>
                Сохранить
              </Btn>
              <Btn skin={skin} onClick={() => setEditingReview(null)}>
                Отмена
              </Btn>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <span className={`block text-xs font-medium mb-2 ${skin.muted}`}>Оценка</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setEditingReview({ ...editingReview, rating: n })}
                    aria-label={`Оценка ${n}`}
                    className="w-11 h-11 flex items-center justify-center active:scale-95 transition"
                  >
                    <Star className={`w-7 h-7 ${n <= editingReview.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                  </button>
                ))}
              </div>
            </div>

            <Field skin={skin} label="Текст отзыва">
              <textarea
                rows={5}
                value={editingReview.comment || ''}
                onChange={(e) => setEditingReview({ ...editingReview, comment: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 ${skin.input}`}
              />
            </Field>

            <label className={`flex items-center gap-3 min-h-[48px] px-3 rounded-xl cursor-pointer ${darkMode ? 'bg-gray-700/40' : 'bg-gray-50'}`}>
              <input
                type="checkbox"
                checked={!!editingReview.is_approved}
                onChange={(e) => setEditingReview({ ...editingReview, is_approved: e.target.checked })}
                className="w-5 h-5 accent-blue-600"
              />
              <span className={`text-sm ${skin.text}`}>Показывать на сайте</span>
            </label>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default Admin;
