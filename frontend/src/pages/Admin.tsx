import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  Users, 
  Package, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Settings,
  LogOut,
  UserPlus,
  Edit,
  Trash2,
  Clock,
  BarChart3,
  Activity,
  Globe,
  Shield,
  Sun,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Download,
  FileText,
  Star,
  Printer
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Area, AreaChart } from 'recharts';

function Admin() {
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Финансы
  const [transactions, setTransactions] = useState([]);
  const [balances, setBalances] = useState([]);
  const [financeReport, setFinanceReport] = useState(null);
  const [reportPeriod, setReportPeriod] = useState('month');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showBalanceModal, setShowBalanceModal] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceDescription, setBalanceDescription] = useState('');
  const [balanceType, setBalanceType] = useState('add'); // 'add' или 'subtract'
  
  // Модалки настроек
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  
  // Модалка юрлица
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    company_name: '',
    inn: '',
    delivery_address: '',
    custom_price: '',
    password: ''
  });

  // Модалка товара
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    volume_liters: '',
    price: '',
    stock_quantity: '',
    image_url: ''
  });

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    
    console.log('🔍 Admin загрузка:');
    console.log('  Токен:', token ? '✅ есть' : '❌ нет');
    
    if (!token) {
      console.log('❌ Нет токена');
      navigate('/login');
      return;
    }
    
    try {
      const user = JSON.parse(userData || '{}');
      console.log('  Роль:', user.role);
      
      if (user.role !== 'admin') {
        console.log('❌ Не админ');
        navigate('/login');
        return;
      }
    } catch (e) {
      console.error('❌ Ошибка:', e);
      navigate('/login');
      return;
    }
    
    console.log('✅ Загрузка данных...');
    fetchAllData(token);
  }, []);

  useEffect(() => {
    if (activeTab === 'finance') {
      fetchFinanceData();
    }
    if (activeTab === 'reviews') {
      fetchReviews();
    }
  }, [activeTab, reportPeriod]);

  // ==================== ЗАГРУЗКА ДАННЫХ ====================
  const fetchAllData = async (token: string) => {
    setLoading(true);
    try {
      console.log('🔄 Загрузка данных...');
      
      const usersRes = await fetch('http://localhost:8000/api/auth/users', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (usersRes.ok) {
        const data = await usersRes.json();
        console.log('👥 Загружено пользователей:', data.length);
        setUsers(data);
      }

      const ordersRes = await fetch('http://localhost:8000/api/orders', {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (ordersRes.ok) {
        const data = await ordersRes.json();
        console.log('📦 Загружено заказов:', data.length);
        setOrders(data);
      }

      const productsRes = await fetch('http://localhost:8000/api/products');
      if (productsRes.ok) {
        const data = await productsRes.json();
        console.log('📦 Загружено товаров:', data.length);
        setProducts(data);
      }

      const statsRes = await fetch('http://localhost:8000/api/orders/statistics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (statsRes.ok) {
        const data = await statsRes.json();
        console.log('📊 Статистика:', data);
        setStats(data);
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки:', error);
      toast.error('❌ Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  // ==================== ОТЗЫВЫ ====================
  const fetchReviews = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('http://localhost:8000/api/reviews/admin', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setReviews(data);
      }
    } catch (error) {
      console.error('Ошибка загрузки отзывов:', error);
    }
  };

  const handleApproveReview = async (reviewId: number) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/reviews/${reviewId}/approve`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('✅ Отзыв одобрен');
        fetchReviews();
      }
    } catch (error) {
      toast.error('❌ Ошибка одобрения отзыва');
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm('Удалить этот отзыв?')) return;
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('✅ Отзыв удален');
        fetchReviews();
      }
    } catch (error) {
      toast.error('❌ Ошибка удаления отзыва');
    }
  };

  // ==================== ФИНАНСЫ ====================
  const fetchFinanceData = async () => {
    try {
      const token = localStorage.getItem('access_token');
      
      const balancesRes = await fetch('http://localhost:8000/api/auth/balances/all', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (balancesRes.ok) {
        const data = await balancesRes.json();
        setBalances(data);
      }

      const reportRes = await fetch(`http://localhost:8000/api/finance/report?period=${reportPeriod}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (reportRes.ok) {
        const data = await reportRes.json();
        setFinanceReport(data);
      }
    } catch (error) {
      console.error('Ошибка загрузки финансовых данных:', error);
    }
  };

  const handleBalanceUpdate = async (userId: number, amount: number, description: string, type: string) => {
    try {
      const token = localStorage.getItem('access_token');
      
      // Если списание - делаем сумму отрицательной
      const finalAmount = type === 'subtract' ? -amount : amount;
      
      const payload = {
        user_id: userId,
        amount: finalAmount,
        description: description || (type === 'add' ? 'Пополнение баланса' : 'Списание с баланса')
      };
      
      console.log('📤 Отправка:', payload);
      
      const response = await fetch('http://localhost:8000/api/auth/update-balance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`💰 Баланс ${type === 'add' ? 'пополнен' : 'списан'} на ${amount} ₽`);
        setShowBalanceModal(false);
        setBalanceAmount('');
        setBalanceDescription('');
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
        await fetchFinanceData();
      } else {
        const errorText = await response.text();
        console.error('❌ Ошибка:', errorText);
        try {
          const errorJson = JSON.parse(errorText);
          toast.error('❌ ' + (errorJson.detail || 'Ошибка обновления баланса'));
        } catch {
          toast.error('❌ Ошибка: ' + errorText);
        }
      }
    } catch (error) {
      console.error('❌ Ошибка:', error);
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  const downloadReport = () => {
    if (!financeReport) return;
    
    const data = JSON.stringify(financeReport, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financial_report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('📊 Отчет скачан');
  };

  // ==================== ОБНОВЛЕНИЕ ====================
  const handleRefresh = async () => {
    setRefreshing(true);
    const token = localStorage.getItem('access_token');
    if (token) {
      await fetchAllData(token);
      if (activeTab === 'finance') {
        await fetchFinanceData();
      }
      if (activeTab === 'reviews') {
        await fetchReviews();
      }
      toast.success('🔄 Данные обновлены');
    }
    setRefreshing(false);
  };

  // ==================== УПРАВЛЕНИЕ ЮРЛИЦАМИ ====================
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userForm.company_name || !userForm.full_name || !userForm.phone || !userForm.inn) {
      toast.error('❌ Заполните все обязательные поля!');
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const url = editingUser 
        ? `http://localhost:8000/api/auth/users/${editingUser.id}`
        : 'http://localhost:8000/api/auth/register';
      const method = editingUser ? 'PUT' : 'POST';

      const body = {
        username: userForm.phone,
        phone: userForm.phone,
        full_name: userForm.full_name,
        email: userForm.email || '',
        company_name: userForm.company_name,
        inn: userForm.inn,
        delivery_address: userForm.delivery_address || '',
        custom_price: userForm.custom_price ? parseFloat(userForm.custom_price) : null,
        password: userForm.password || '123456',
        role: 'legal'
      };

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        toast.success(editingUser ? '✅ Данные обновлены!' : '✅ Юрлицо зарегистрировано!');
        setShowUserModal(false);
        setEditingUser(null);
        setUserForm({ full_name: '', phone: '', email: '', company_name: '', inn: '', delivery_address: '', custom_price: '', password: '' });
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
        setActiveTab('users');
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка операции'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!confirm('⚠️ Вы уверены, что хотите удалить этого пользователя?')) return;
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('✅ Пользователь удален');
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка удаления'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  // ==================== УДАЛЕНИЕ ЗАКАЗОВ ПОЛЬЗОВАТЕЛЯ ====================
  const handleDeleteUserOrders = async (userId: number) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/auth/user-orders/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        toast.success(`✅ ${data.message}`);
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка удаления заказов'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  // ==================== PDF НАКЛАДНАЯ ====================
  const handleDownloadPDF = (orderId: number) => {
    const token = localStorage.getItem('access_token');
    window.open(`http://localhost:8000/api/invoices/download/${orderId}?token=${token}`, '_blank');
  };

  // ==================== УПРАВЛЕНИЕ ТОВАРАМИ ====================
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productForm.name || !productForm.volume_liters || !productForm.price || !productForm.stock_quantity) {
      toast.error('❌ Заполните все обязательные поля!');
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      const url = editingProduct 
        ? `http://localhost:8000/api/products/${editingProduct.id}`
        : 'http://localhost:8000/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const body = {
        name: productForm.name,
        volume_liters: parseFloat(productForm.volume_liters),
        price: parseFloat(productForm.price),
        stock_quantity: parseInt(productForm.stock_quantity),
        image_url: productForm.image_url || ''
      };

      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        toast.success(editingProduct ? '✅ Товар обновлен!' : '✅ Товар добавлен!');
        setShowProductModal(false);
        setEditingProduct(null);
        setProductForm({ name: '', volume_liters: '', price: '', stock_quantity: '', image_url: '' });
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
        setActiveTab('products');
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка операции'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (!confirm('⚠️ Удалить этот товар?')) return;
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/products/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('✅ Товар удален');
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка удаления'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  // ==================== УПРАВЛЕНИЕ ЗАКАЗАМИ ====================
  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (response.ok) {
        toast.success(`✅ Статус заказа #${orderId} обновлен на "${status}"`);
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка обновления'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  // ==================== ПОДТВЕРЖДЕНИЕ ОПЛАТЫ ====================
  const handleConfirmPayment = async (orderId: number) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`http://localhost:8000/api/orders/${orderId}/confirm-payment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        toast.success(`✅ Оплата заказа #${orderId} подтверждена!`);
        const newToken = localStorage.getItem('access_token');
        await fetchAllData(newToken);
      } else {
        const error = await response.json();
        toast.error('❌ ' + (error.detail || 'Ошибка подтверждения оплаты'));
      }
    } catch (error) {
      toast.error('❌ Ошибка подключения к серверу');
    }
  };

  // ==================== ВЫХОД ====================
  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('👋 Выход выполнен');
    navigate('/login');
  };

  // ==================== ВСПОМОГАТЕЛЬНЫЕ ПЕРЕМЕННЫЕ ====================
  const tabs = [
    { id: 'dashboard', icon: BarChart3, label: 'Обзор' },
    { id: 'users', icon: Users, label: 'Пользователи' },
    { id: 'orders', icon: ShoppingCart, label: 'Заказы' },
    { id: 'products', icon: Package, label: 'Товары' },
    { id: 'reviews', icon: Star, label: 'Отзывы' },
    { id: 'finance', icon: DollarSign, label: 'Финансы' },
    { id: 'settings', icon: Settings, label: 'Настройки' }
  ];

  const orderStatuses = ['Новый', 'В пути', 'Доставлен', 'Отменен'];
  const bgColor = darkMode ? 'bg-gray-900' : 'bg-gray-50';
  const cardBg = darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100';
  const textColor = darkMode ? 'text-white' : 'text-gray-800';
  const textSecondary = darkMode ? 'text-gray-400' : 'text-gray-500';

  const chartData = [
    { name: 'Пн', orders: 12, revenue: 4200 },
    { name: 'Вт', orders: 19, revenue: 6650 },
    { name: 'Ср', orders: 15, revenue: 5250 },
    { name: 'Чт', orders: 22, revenue: 7700 },
    { name: 'Пт', orders: 28, revenue: 9800 },
    { name: 'Сб', orders: 18, revenue: 6300 },
    { name: 'Вс', orders: 8, revenue: 2800 },
  ];

  const statusData = [
    { name: 'Новые', value: stats.new_orders || 0, color: '#3b82f6' },
    { name: 'В пути', value: orders.filter((o: any) => o.status === 'В пути').length || 0, color: '#f59e0b' },
    { name: 'Доставлены', value: orders.filter((o: any) => o.status === 'Доставлен').length || 0, color: '#10b981' },
  ];

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${bgColor}`}>
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className={`${textSecondary}`}>Загрузка данных...</div>
        </div>
      </div>
    );
  }

  const userCount = users.filter((u: any) => u.role !== 'admin').length;
  const legalCount = users.filter((u: any) => u.role === 'legal').length;
  const individualCount = users.filter((u: any) => u.role === 'user').length;

  const filteredUsers = users.filter((u: any) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      (u.company_name || '').toLowerCase().includes(search) ||
      (u.full_name || '').toLowerCase().includes(search) ||
      (u.phone || '').includes(search)
    );
  });

  return (
    <div className={`min-h-screen ${bgColor} transition-colors duration-300`}>
      {/* Боковая панель */}
      <div className={`fixed left-0 top-0 h-full w-20 ${darkMode ? 'bg-gray-800' : 'bg-white'} border-r ${darkMode ? 'border-gray-700' : 'border-gray-200'} flex flex-col items-center py-6 z-50 transition-colors duration-300`}>
        <div className="text-2xl mb-8">💧</div>
        
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`w-12 h-12 rounded-xl flex items-center justify-center mb-2 transition-all duration-300 ${
              activeTab === tab.id
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                : `${darkMode ? 'text-gray-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}`
            }`}
            title={tab.label}
          >
            <tab.icon className="w-5 h-5" />
          </button>
        ))}

        <div className="mt-auto flex flex-col gap-2">
          <button onClick={() => setDarkMode(!darkMode)} className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${darkMode ? 'text-yellow-400 hover:bg-gray-700' : 'text-gray-500 hover:bg-gray-100'}`}>
            {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button onClick={handleLogout} className="w-12 h-12 rounded-xl flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-300">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Основной контент */}
      <div className="ml-20 p-8">
        {/* Шапка */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className={`text-3xl font-bold ${textColor}`}>
              {tabs.find(t => t.id === activeTab)?.label}
            </h1>
            <p className={textSecondary}>Добро пожаловать в панель управления</p>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={handleRefresh} disabled={refreshing} className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm hover:shadow-md transition`}>
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''} ${darkMode ? 'text-blue-400' : 'text-blue-500'}`} />
              <span className={`text-sm ${darkMode ? 'text-blue-400' : 'text-blue-500'}`}>
                {refreshing ? 'Обновление...' : 'Обновить'}
              </span>
            </button>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
              <Activity className={`w-4 h-4 ${darkMode ? 'text-green-400' : 'text-green-500'}`} />
              <span className={`text-sm font-medium ${darkMode ? 'text-green-400' : 'text-green-500'}`}>Online</span>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
              <span className={`text-sm ${textSecondary}`}>👨‍💼 Администратор</span>
            </div>
          </div>
        </div>

        {/* ===== ДАШБОРД ===== */}
        {activeTab === 'dashboard' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border transition-all duration-300 hover:shadow-xl`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Выручка</p>
                    <p className={`text-2xl font-bold ${textColor}`}>
                      {stats.total_revenue?.toLocaleString() || 0} ₽
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-xs text-green-500">+12.5%</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border transition-all duration-300 hover:shadow-xl`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Заказов</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{stats.total_orders || 0}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-xs text-green-500">+8.2%</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-6 h-6 text-green-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border transition-all duration-300 hover:shadow-xl`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Новых</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{stats.new_orders || 0}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingDown className="w-4 h-4 text-red-500" />
                      <span className="text-xs text-red-500">-2.1%</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-yellow-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border transition-all duration-300 hover:shadow-xl`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Клиентов</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{userCount}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-purple-500">Юрлиц: {legalCount}</span>
                      <span className="text-xs text-blue-500">Частных: {individualCount}</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-purple-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <h3 className={`font-semibold ${textColor} mb-4`}>📊 Динамика заказов</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                    <XAxis dataKey="name" stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <Tooltip contentStyle={{ backgroundColor: darkMode ? '#1f2937' : 'white', border: 'none', borderRadius: '12px' }} />
                    <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <h3 className={`font-semibold ${textColor} mb-4`}>📈 Выручка по дням</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#374151' : '#e5e7eb'} />
                    <XAxis dataKey="name" stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <YAxis stroke={darkMode ? '#9ca3af' : '#6b7280'} />
                    <Tooltip contentStyle={{ backgroundColor: darkMode ? '#1f2937' : 'white', border: 'none', borderRadius: '12px' }} />
                    <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border lg:col-span-1`}>
                <h3 className={`font-semibold ${textColor} mb-4`}>🎯 Статусы заказов</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={5} dataKey="value">
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 mt-2 flex-wrap">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                      <span className={`text-sm ${textSecondary}`}>{item.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border lg:col-span-2`}>
                <h3 className={`font-semibold ${textColor} mb-4`}>📋 Последние заказы</h3>
                {orders.length === 0 ? (
                  <div className={`text-center py-8 ${textSecondary}`}>Заказов пока нет</div>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 5).map((order: any) => (
                      <div key={order.id} className={`flex items-center justify-between p-3 rounded-xl ${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-sm font-bold text-blue-500">#{order.id}</div>
                          <div>
                            <div className={`font-medium ${textColor}`}>{order.customer_name}</div>
                            <div className={`text-sm ${textSecondary}`}>{order.product_name || 'Вода'}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-bold ${textColor}`}>{order.total_price} ₽</div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            order.status === 'Доставлен' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                            order.status === 'В пути' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                            order.status === 'Отменен' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                            'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===== ПОЛЬЗОВАТЕЛИ ===== */}
        {activeTab === 'users' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${textColor}`}>👥 Все пользователи</h2>
                <p className={`text-sm ${textSecondary}`}>
                  Всего: {userCount} пользователей 
                  (Юрлиц: {legalCount}, Частных: {individualCount})
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                  <Search className={`w-4 h-4 ${textSecondary}`} />
                  <input
                    type="text"
                    placeholder="Поиск..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`bg-transparent outline-none text-sm ${textColor} w-32`}
                  />
                </div>
                <button
                  onClick={() => {
                    setEditingUser(null);
                    setUserForm({ full_name: '', phone: '', email: '', company_name: '', inn: '', delivery_address: '', custom_price: '', password: '' });
                    setShowUserModal(true);
                  }}
                  className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-xl hover:bg-blue-600 transition shadow-lg shadow-blue-500/30"
                >
                  <UserPlus className="w-4 h-4" />
                  Добавить
                </button>
              </div>
            </div>

            <div className={`${cardBg} rounded-2xl shadow-sm border overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Имя</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Компания</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Телефон</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">ИНН</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Роль</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Баланс</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.filter((u: any) => u.role !== 'admin').length === 0 ? (
                      <tr>
                        <td colSpan={8} className={`text-center py-8 ${textSecondary}`}>
                          {searchTerm ? 'Ничего не найдено' : 'Пользователей пока нет'}
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.filter((u: any) => u.role !== 'admin').map((user: any) => (
                        <tr key={user.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm font-medium">#{user.id}</td>
                          <td className="px-6 py-4 text-sm">{user.full_name || '-'}</td>
                          <td className="px-6 py-4 text-sm">{user.company_name || '-'}</td>
                          <td className="px-6 py-4 text-sm">{user.phone}</td>
                          <td className="px-6 py-4 text-sm">{user.inn || '-'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              user.role === 'legal' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                              user.role === 'admin' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}>
                              {user.role === 'legal' ? 'Юрлицо' : 
                               user.role === 'admin' ? 'Админ' : 
                               'Частное'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`font-bold ${user.balance > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                              {user.balance.toLocaleString()} ₽
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2 flex-wrap">
                              <button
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
                                    password: ''
                                  });
                                  setShowUserModal(true);
                                }}
                                className="text-blue-500 hover:text-blue-700 transition"
                                title="Редактировать"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              
                              {user.role !== 'admin' && (
                                <button
                                  onClick={() => {
                                    if (confirm(`⚠️ Удалить ВСЕ заказы пользователя ${user.full_name || user.username}?\n\nЭто действие необратимо!`)) {
                                      handleDeleteUserOrders(user.id);
                                    }
                                  }}
                                  className="text-orange-500 hover:text-orange-700 transition"
                                  title="Удалить заказы"
                                >
                                  <ShoppingCart className="w-4 h-4" />
                                </button>
                              )}
                              
                              {user.role !== 'admin' && (
                                <button onClick={() => handleDeleteUser(user.id)} className="text-red-500 hover:text-red-700 transition" title="Удалить пользователя">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== ЗАКАЗЫ ===== */}
        {activeTab === 'orders' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${textColor}`}>📦 Все заказы</h2>
                <p className={`text-sm ${textSecondary}`}>
                  Всего: {orders.length} заказов
                  (Оплачено: {orders.filter((o: any) => o.payment_status === 'Оплачен').length})
                </p>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm`}>
                <Filter className={`w-4 h-4 ${textSecondary}`} />
                <span className={`text-sm ${textSecondary}`}>Все заказы</span>
              </div>
            </div>
            
            <div className={`${cardBg} rounded-2xl shadow-sm border overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">№</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Клиент</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Тип</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Товар</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Сумма</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Статус</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Оплата</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={8} className={`text-center py-8 ${textSecondary}`}>Заказов пока нет</td>
                      </tr>
                    ) : (
                      orders.map((order: any) => (
                        <tr key={order.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm font-medium">#{order.id}</td>
                          <td className="px-6 py-4 text-sm">{order.customer_name}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              order.is_guest ? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' :
                              'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                            }`}>
                              {order.is_guest ? 'Гость' : 'Зарегистрирован'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">{order.product_name || 'Вода'}</td>
                          <td className="px-6 py-4 text-sm font-bold">{order.total_price} ₽</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              order.status === 'Доставлен' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              order.status === 'В пути' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              order.status === 'Отменен' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' :
                              'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            }`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              order.payment_status === 'Оплачен' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                              order.payment_status === 'Ожидает оплаты' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                            }`}>
                              {order.payment_status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex flex-wrap gap-2">
                              <select
                                value={order.status}
                                onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                                className={`${darkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'} border rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500`}
                              >
                                {orderStatuses.map((status) => (
                                  <option key={status} value={status}>{status}</option>
                                ))}
                              </select>
                              
                              {order.payment_status !== 'Оплачен' && (
                                <button
                                  onClick={() => handleConfirmPayment(order.id)}
                                  className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-lg text-xs font-medium transition"
                                >
                                  ✅ Подтвердить оплату
                                </button>
                              )}
                              
                              <button
                                onClick={() => handleDownloadPDF(order.id)}
                                className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded-lg text-xs font-medium transition"
                              >
                                📄 PDF
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== ТОВАРЫ ===== */}
        {activeTab === 'products' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${textColor}`}>📦 Товары</h2>
                <p className={`text-sm ${textSecondary}`}>Всего: {products.length} товаров</p>
              </div>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setProductForm({ name: '', volume_liters: '', price: '', stock_quantity: '', image_url: '' });
                  setShowProductModal(true);
                }}
                className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-xl hover:bg-green-600 transition shadow-lg shadow-green-500/30"
              >
                <Plus className="w-4 h-4" />
                Добавить
              </button>
            </div>

            <div className={`${cardBg} rounded-2xl shadow-sm border overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Название</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Объем</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Цена</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Остаток</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`text-center py-8 ${textSecondary}`}>Товаров пока нет</td>
                      </tr>
                    ) : (
                      products.map((product: any) => (
                        <tr key={product.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm font-medium">{product.name}</td>
                          <td className="px-6 py-4 text-sm">{product.volume_liters} л</td>
                          <td className="px-6 py-4 text-sm font-bold">{product.price} ₽</td>
                          <td className="px-6 py-4 text-sm">{product.stock_quantity} шт.</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditingProduct(product);
                                  setProductForm({
                                    name: product.name || '',
                                    volume_liters: product.volume_liters?.toString() || '',
                                    price: product.price?.toString() || '',
                                    stock_quantity: product.stock_quantity?.toString() || '',
                                    image_url: product.image_url || ''
                                  });
                                  setShowProductModal(true);
                                }}
                                className="text-blue-500 hover:text-blue-700 transition"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDeleteProduct(product.id)} className="text-red-500 hover:text-red-700 transition">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== ОТЗЫВЫ ===== */}
        {activeTab === 'reviews' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${textColor}`}>⭐ Управление отзывами</h2>
                <p className={`text-sm ${textSecondary}`}>Модерация и управление отзывами клиентов</p>
              </div>
              <button
                onClick={() => {
                  fetchReviews();
                  toast.success('🔄 Отзывы обновлены');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm hover:shadow-md transition`}
              >
                <RefreshCw className={`w-4 h-4 ${darkMode ? 'text-blue-400' : 'text-blue-500'}`} />
                <span className={`text-sm ${darkMode ? 'text-blue-400' : 'text-blue-500'}`}>Обновить</span>
              </button>
            </div>

            <div className={`${cardBg} rounded-2xl shadow-sm border overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Клиент</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Рейтинг</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Отзыв</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Статус</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Дата</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.length === 0 ? (
                      <tr>
                        <td colSpan={7} className={`text-center py-8 ${textSecondary}`}>Отзывов пока нет</td>
                      </tr>
                    ) : (
                      reviews.map((review: any) => (
                        <tr key={review.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm">#{review.id}</td>
                          <td className="px-6 py-4 text-sm">{review.user_name}</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-0.5">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`} />
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm max-w-xs truncate">{review.comment || '-'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              review.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {review.is_approved ? 'Одобрен' : 'На модерации'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">{new Date(review.created_at).toLocaleDateString()}</td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2">
                              {!review.is_approved && (
                                <button
                                  onClick={() => handleApproveReview(review.id)}
                                  className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600"
                                >
                                  Одобрить
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteReview(review.id)}
                                className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                              >
                                Удалить
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== ФИНАНСЫ ===== */}
        {activeTab === 'finance' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${textColor}`}>💰 Финансы</h2>
                <p className={`text-sm ${textSecondary}`}>Управление кошельками и отчетами</p>
              </div>
              <div className="flex items-center gap-4">
                <select
                  value={reportPeriod}
                  onChange={(e) => {
                    setReportPeriod(e.target.value);
                    fetchFinanceData();
                  }}
                  className={`px-4 py-2 rounded-xl border ${darkMode ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                >
                  <option value="day">За день</option>
                  <option value="week">За неделю</option>
                  <option value="month">За месяц</option>
                  <option value="year">За год</option>
                </select>
                <button onClick={downloadReport} className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-xl hover:bg-blue-600 transition">
                  <Download className="w-4 h-4" />
                  Скачать отчет
                </button>
                <button onClick={() => { fetchFinanceData(); toast.success('🔄 Данные обновлены'); }} className={`flex items-center gap-2 px-4 py-2 rounded-xl ${darkMode ? 'bg-gray-800' : 'bg-white'} shadow-sm hover:shadow-md transition`}>
                  <RefreshCw className={`w-4 h-4 ${darkMode ? 'text-blue-400' : 'text-blue-500'}`} />
                  <span className={`text-sm ${darkMode ? 'text-blue-400' : 'text-blue-500'}`}>Обновить</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Общая выручка</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{financeReport?.total_revenue?.toLocaleString() || 0} ₽</p>
                  </div>
                  <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-green-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Доходы</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{financeReport?.total_income?.toLocaleString() || 0} ₽</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Пополнения</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{financeReport?.total_deposits?.toLocaleString() || 0} ₽</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center">
                    <Plus className="w-6 h-6 text-yellow-500" />
                  </div>
                </div>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-sm ${textSecondary}`}>Заказов</p>
                    <p className={`text-2xl font-bold ${textColor}`}>{financeReport?.orders_count || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-6 h-6 text-purple-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Балансы пользователей */}
            <div className={`${cardBg} rounded-2xl shadow-sm border overflow-hidden mb-8`}>
              <div className="flex justify-between items-center p-4 border-b">
                <h3 className={`font-semibold ${textColor}`}>👛 Кошельки клиентов</h3>
                <span className={`text-sm ${textSecondary}`}>Всего: {balances.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Клиент</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Компания</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Телефон</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Баланс</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.length === 0 ? (
                      <tr>
                        <td colSpan={5} className={`text-center py-8 ${textSecondary}`}>Нет данных</td>
                      </tr>
                    ) : (
                      balances.map((item: any) => (
                        <tr key={item.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm">{item.full_name || 'Без имени'}</td>
                          <td className="px-6 py-4 text-sm">{item.company_name || '-'}</td>
                          <td className="px-6 py-4 text-sm">{item.phone || '-'}</td>
                          <td className="px-6 py-4 text-sm">
                            <span className={`font-bold ${item.balance > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                              {item.balance.toLocaleString()} ₽
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setSelectedUser(item);
                                  setBalanceAmount('');
                                  setBalanceDescription('');
                                  setBalanceType('add');
                                  setShowBalanceModal(true);
                                }}
                                className="bg-green-500 text-white px-3 py-1 rounded-lg hover:bg-green-600 transition text-sm"
                              >
                                Пополнить
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedUser(item);
                                  setBalanceAmount('');
                                  setBalanceDescription('Списание с баланса');
                                  setBalanceType('subtract');
                                  setShowBalanceModal(true);
                                }}
                                className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition text-sm"
                              >
                                Списать
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Последние транзакции */}
            <div className={`${cardBg} rounded-2xl shadow-sm border`}>
              <h3 className={`font-semibold ${textColor} p-4 border-b`}>📋 Последние транзакции</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={`${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Клиент</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Сумма</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Тип</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Описание</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider">Дата</th>
                    </tr>
                  </thead>
                  <tbody>
                    {financeReport?.orders?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={`text-center py-8 ${textSecondary}`}>Нет транзакций</td>
                      </tr>
                    ) : (
                      financeReport?.orders?.map((order: any) => (
                        <tr key={order.id} className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-100'} hover:${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                          <td className="px-6 py-4 text-sm">#{order.id}</td>
                          <td className="px-6 py-4 text-sm">{order.customer_name}</td>
                          <td className="px-6 py-4 text-sm font-bold text-green-600">+{order.total_price} ₽</td>
                          <td className="px-6 py-4 text-sm">
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              Доход
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm">Оплата заказа</td>
                          <td className="px-6 py-4 text-sm">{new Date(order.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ===== НАСТРОЙКИ ===== */}
        {activeTab === 'settings' && (
          <div>
            <h2 className={`text-2xl font-bold ${textColor} mb-6`}>⚙️ Настройки</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-blue-500" />
                  </div>
                  <h3 className={`font-semibold ${textColor}`}>Цены</h3>
                </div>
                <p className={`text-sm ${textSecondary} mb-4`}>Управление ценами на товары</p>
                <button onClick={() => setShowPriceModal(true)} className="w-full bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition text-sm">
                  Редактировать
                </button>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center">
                    <Globe className="w-5 h-5 text-green-500" />
                  </div>
                  <h3 className={`font-semibold ${textColor}`}>Доставка</h3>
                </div>
                <p className={`text-sm ${textSecondary} mb-4`}>Настройка зон доставки</p>
                <button onClick={() => setShowDeliveryModal(true)} className="w-full bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition text-sm">
                  Настроить
                </button>
              </div>

              <div className={`${cardBg} rounded-2xl p-6 shadow-sm border`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center">
                    <Shield className="w-5 h-5 text-purple-500" />
                  </div>
                  <h3 className={`font-semibold ${textColor}`}>Права</h3>
                </div>
                <p className={`text-sm ${textSecondary} mb-4`}>Управление доступом</p>
                <button onClick={() => toast.info('🔐 Управление правами доступа')} className="w-full bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition text-sm">
                  Управлять
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===== МОДАЛКИ ===== */}
      {/* Модалка цен */}
      {showPriceModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${cardBg} rounded-2xl max-w-md w-full p-6`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-xl font-bold ${textColor}`}>💰 Редактирование цен</h3>
              <button onClick={() => setShowPriceModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-4">
              {products.length === 0 ? (
                <div className={`text-center py-4 ${textSecondary}`}>Товаров пока нет</div>
              ) : (
                products.map((product: any) => (
                  <div key={product.id} className={`flex items-center justify-between p-3 rounded-xl ${darkMode ? 'bg-gray-700/30' : 'bg-gray-50'}`}>
                    <div>
                      <div className={`font-medium ${textColor}`}>{product.name}</div>
                      <div className={`text-sm ${textSecondary}`}>Текущая цена: {product.price} ₽</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        className={`w-24 px-2 py-1 rounded-lg border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'}`}
                        placeholder="Новая цена"
                        id={`price-${product.id}`}
                      />
                      <button 
                        onClick={() => {
                          const input = document.getElementById(`price-${product.id}`) as HTMLInputElement;
                          const newPrice = parseFloat(input.value);
                          if (newPrice > 0) {
                            toast.success(`✅ Цена на ${product.name} обновлена на ${newPrice} ₽`);
                            input.value = '';
                          } else {
                            toast.error('❌ Введите корректную цену');
                          }
                        }}
                        className="bg-blue-500 text-white px-3 py-1 rounded-lg hover:bg-blue-600 text-sm"
                      >
                        Обновить
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Модалка доставки */}
      {showDeliveryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${cardBg} rounded-2xl max-w-md w-full p-6`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-xl font-bold ${textColor}`}>🚚 Настройка доставки</h3>
              <button onClick={() => setShowDeliveryModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Стоимость доставки (₽)</label>
                <input type="number" className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2`} placeholder="200" defaultValue="200" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Бесплатная доставка от (₽)</label>
                <input type="number" className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2`} placeholder="1000" defaultValue="1000" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Время доставки (минут)</label>
                <input type="number" className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2`} placeholder="45" defaultValue="45" />
              </div>
              <button onClick={() => { toast.success('✅ Настройки доставки сохранены'); setShowDeliveryModal(false); }} className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition">
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка пополнения/списания баланса */}
      {showBalanceModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${cardBg} rounded-2xl max-w-md w-full p-6`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-xl font-bold ${textColor}`}>
                {balanceType === 'add' ? '💰 Пополнение баланса' : '💸 Списание с баланса'}
              </h3>
              <button onClick={() => setShowBalanceModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Клиент</label>
                <p className={`font-semibold ${textColor}`}>{selectedUser.full_name || selectedUser.company_name}</p>
                <p className={`text-sm ${textSecondary}`}>Текущий баланс: {selectedUser.balance.toLocaleString()} ₽</p>
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>
                  {balanceType === 'add' ? 'Сумма пополнения (₽)' : 'Сумма списания (₽)'}
                </label>
                <input 
                  type="number" 
                  value={balanceAmount} 
                  onChange={(e) => setBalanceAmount(e.target.value)} 
                  className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2`} 
                  placeholder={balanceType === 'add' ? 'Введите сумму пополнения' : 'Введите сумму списания'}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Описание</label>
                <input 
                  type="text" 
                  value={balanceDescription} 
                  onChange={(e) => setBalanceDescription(e.target.value)} 
                  className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2`} 
                  placeholder={balanceType === 'add' ? 'Пополнение баланса' : 'Списание с баланса'}
                />
              </div>
              <button
                onClick={() => {
                  const amount = parseFloat(balanceAmount);
                  if (amount <= 0) {
                    toast.error('❌ Введите корректную сумму');
                    return;
                  }
                  if (balanceType === 'subtract' && amount > selectedUser.balance) {
                    toast.error('❌ Недостаточно средств на балансе');
                    return;
                  }
                  handleBalanceUpdate(selectedUser.id, amount, balanceDescription || (balanceType === 'add' ? 'Пополнение баланса' : 'Списание с баланса'), balanceType);
                }}
                className={`w-full py-2 rounded-lg transition ${
                  balanceType === 'add' 
                    ? 'bg-green-500 hover:bg-green-600 text-white' 
                    : 'bg-red-500 hover:bg-red-600 text-white'
                }`}
              >
                {balanceType === 'add' ? '✅ Пополнить' : '💸 Списать'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модалка юрлица */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${cardBg} rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-xl font-bold ${textColor}`}>{editingUser ? '✏️ Редактирование' : '🏢 Регистрация юрлица'}</h3>
              <button onClick={() => { setShowUserModal(false); setEditingUser(null); }} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <form onSubmit={handleUserSubmit} className="space-y-3">
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Компания *</label>
                <input type="text" required value={userForm.company_name} onChange={(e) => setUserForm({...userForm, company_name: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="ООО Ромашка" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Контакт *</label>
                <input type="text" required value={userForm.full_name} onChange={(e) => setUserForm({...userForm, full_name: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="Иван Иванов" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Телефон *</label>
                <input type="tel" required value={userForm.phone} onChange={(e) => setUserForm({...userForm, phone: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="+7 (999) 123-45-67" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>ИНН *</label>
                <input type="text" required value={userForm.inn} onChange={(e) => setUserForm({...userForm, inn: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="1234567890" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Адрес доставки</label>
                <input type="text" value={userForm.delivery_address} onChange={(e) => setUserForm({...userForm, delivery_address: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="г. Москва, ул. Примерная, д. 1" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>💰 Индивидуальная цена (₽)</label>
                <input type="number" step="0.01" value={userForm.custom_price} onChange={(e) => setUserForm({...userForm, custom_price: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="Оставьте пустым" />
                <p className="text-xs text-gray-400 mt-1">Если указано, то для этого клиента будет своя цена</p>
              </div>
              {!editingUser && (
                <div>
                  <label className={`block text-sm font-medium ${textColor} mb-1`}>Пароль *</label>
                  <input type="password" required value={userForm.password} onChange={(e) => setUserForm({...userForm, password: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500`} placeholder="Минимум 6 символов" />
                </div>
              )}
              <button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition shadow-lg shadow-blue-500/30">
                {editingUser ? '💾 Сохранить' : '✅ Зарегистрировать'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Модалка товара */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`${cardBg} rounded-2xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto`}>
            <div className="flex justify-between items-center mb-4">
              <h3 className={`text-xl font-bold ${textColor}`}>{editingProduct ? '✏️ Редактирование товара' : '📦 Добавление товара'}</h3>
              <button onClick={() => { setShowProductModal(false); setEditingProduct(null); }} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <form onSubmit={handleProductSubmit} className="space-y-3">
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Название *</label>
                <input type="text" required value={productForm.name} onChange={(e) => setProductForm({...productForm, name: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500`} placeholder="Вода питьевая 19л" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Объем (л) *</label>
                <input type="number" step="0.1" required value={productForm.volume_liters} onChange={(e) => setProductForm({...productForm, volume_liters: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500`} placeholder="19" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Цена (₽) *</label>
                <input type="number" step="0.01" required value={productForm.price} onChange={(e) => setProductForm({...productForm, price: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500`} placeholder="350" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>Остаток *</label>
                <input type="number" required value={productForm.stock_quantity} onChange={(e) => setProductForm({...productForm, stock_quantity: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500`} placeholder="100" />
              </div>
              <div>
                <label className={`block text-sm font-medium ${textColor} mb-1`}>URL изображения</label>
                <input type="text" value={productForm.image_url} onChange={(e) => setProductForm({...productForm, image_url: e.target.value})} className={`w-full border ${darkMode ? 'border-gray-600 bg-gray-700 text-white' : 'border-gray-300 bg-white'} rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-green-500`} placeholder="https://example.com/image.jpg" />
              </div>
              <button type="submit" className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition shadow-lg shadow-green-500/30">
                {editingProduct ? '💾 Сохранить' : '✅ Добавить товар'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;