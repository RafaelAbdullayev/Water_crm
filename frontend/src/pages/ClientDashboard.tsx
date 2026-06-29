import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Package, 
  LogOut, 
  ClipboardList, 
  ShoppingCart,
  FileText,
  Home,
  Calendar,
  DollarSign,
  Truck,
  CheckCircle,
  Clock,
  XCircle,
  Download,
  Eye
} from 'lucide-react';
import toast from 'react-hot-toast';

function ClientDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_orders: 0,
    total_spent: 0,
    active_orders: 0
  });

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      navigate('/client/login');
      return;
    }

    setUser(JSON.parse(userData));
    fetchData(token);
  }, [navigate]);

  const fetchData = async (token: string) => {
    try {
      // Загружаем заказы
      const ordersRes = await fetch('http://localhost:8000/api/orders/my-orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        setOrders(ordersData);
        
        const totalOrders = ordersData.length;
        const totalSpent = ordersData.reduce((sum: number, o: any) => sum + o.total_price, 0);
        const activeOrders = ordersData.filter((o: any) => o.status === 'Новый' || o.status === 'В пути').length;
        
        setStats({
          total_orders: totalOrders,
          total_spent: totalSpent,
          active_orders: activeOrders
        });
      }

      // Загружаем счета (для юрлица)
      if (user?.role === 'legal') {
        const invoicesRes = await fetch('http://localhost:8000/api/invoices/my-invoices', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (invoicesRes.ok) {
          const invoicesData = await invoicesRes.json();
          setInvoices(invoicesData);
        }
      }

    } catch (error) {
      console.error('Ошибка загрузки:', error);
      toast.error('❌ Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('👋 До свидания!');
    navigate('/client/login');
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Новый': 'bg-blue-100 text-blue-700',
      'В пути': 'bg-yellow-100 text-yellow-700',
      'Доставлен': 'bg-green-100 text-green-700',
      'Отменен': 'bg-red-100 text-red-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusIcon = (status: string) => {
    const icons: Record<string, any> = {
      'Новый': Clock,
      'В пути': Truck,
      'Доставлен': CheckCircle,
      'Отменен': XCircle
    };
    return icons[status] || Clock;
  };

  // Скачивание PDF накладной
  const handleDownloadPDF = (orderId: number) => {
    const token = localStorage.getItem('access_token');
    window.open(`http://localhost:8000/api/invoices/download/${orderId}?token=${token}`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-500">Загрузка данных...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-500">Пожалуйста, войдите в систему</p>
          <button
            onClick={() => navigate('/client/login')}
            className="mt-4 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
          >
            Войти
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', icon: User, label: 'Профиль' },
    { id: 'orders', icon: ClipboardList, label: 'Заказы' },
    { id: 'new-order', icon: ShoppingCart, label: 'Новый заказ' },
  ];

  if (user.role === 'legal') {
    tabs.push({ id: 'invoices', icon: FileText, label: 'Счета' });
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Шапка */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💧</span>
            <h1 className="text-xl font-bold text-gray-800">Личный кабинет</h1>
            {user.role === 'legal' && (
              <span className="ml-2 px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full">
                Юрлицо
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition text-sm"
            >
              <Home className="w-4 h-4" />
              Главная
            </button>
            <span className="text-sm text-gray-600">{user.phone}</span>
            <button 
              onClick={handleLogout} 
              className="text-red-500 hover:text-red-700 transition"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Статистика */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-xl">
                <ShoppingCart className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Всего заказов</p>
                <p className="text-2xl font-bold text-gray-800">{stats.total_orders}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-xl">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Потрачено</p>
                <p className="text-2xl font-bold text-green-600">{stats.total_spent.toLocaleString()} ₽</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="bg-yellow-100 p-3 rounded-xl">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Активных заказов</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.active_orders}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Навигация */}
        <div className="flex gap-2 mb-8 border-b border-gray-200 pb-4 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Контент */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Профиль */}
          {activeTab === 'profile' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">👤 Профиль</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="text-sm text-gray-500">Номер телефона</label>
                  <p className="text-lg font-semibold">{user.phone}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="text-sm text-gray-500">Имя</label>
                  <p className="text-lg font-semibold">{user.full_name || 'Не указано'}</p>
                </div>
                {user.company_name && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="text-sm text-gray-500">Компания</label>
                    <p className="text-lg font-semibold">{user.company_name}</p>
                  </div>
                )}
                {user.inn && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="text-sm text-gray-500">ИНН</label>
                    <p className="text-lg font-semibold">{user.inn}</p>
                  </div>
                )}
                <div className="bg-gray-50 p-4 rounded-lg col-span-2">
                  <label className="text-sm text-gray-500">Адрес доставки</label>
                  <p className="text-lg font-semibold">{user.delivery_address || 'Не указан'}</p>
                </div>
                {user.custom_price && (
                  <div className="bg-gray-50 p-4 rounded-lg col-span-2">
                    <label className="text-sm text-gray-500">💰 Индивидуальная цена</label>
                    <p className="text-lg font-semibold text-green-600">{user.custom_price} ₽</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Заказы */}
          {activeTab === 'orders' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">📦 История заказов</h2>
                <span className="text-sm text-gray-500">Всего: {orders.length}</span>
              </div>
              
              {orders.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>У вас пока нет заказов</p>
                  <button
                    onClick={() => setActiveTab('new-order')}
                    className="mt-4 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
                  >
                    Сделать первый заказ
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order: any) => {
                    const StatusIcon = getStatusIcon(order.status);
                    return (
                      <div key={order.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                        <div className="flex flex-wrap justify-between items-start gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 flex-wrap">
                              <p className="font-semibold">Заказ #{order.id}</p>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${getStatusColor(order.status)}`}>
                                <StatusIcon className="w-3 h-3" />
                                {order.status}
                              </span>
                              <span className="text-xs text-gray-400">
                                {formatDate(order.created_at)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 mt-1">
                              Товар: <span className="font-medium">{order.product_name || 'Вода'}</span>
                            </p>
                            <p className="text-sm text-gray-500">
                              Количество: <span className="font-medium">{order.quantity} шт.</span>
                            </p>
                            <p className="text-sm text-gray-500">
                              Адрес: <span className="font-medium">{order.delivery_address}</span>
                            </p>
                            {order.payment_status && (
                              <p className="text-sm text-gray-500">
                                Оплата: <span className={`font-medium ${order.payment_status === 'Оплачен' ? 'text-green-600' : 'text-yellow-600'}`}>
                                  {order.payment_status}
                                </span>
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-blue-600">{order.total_price} ₽</p>
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={() => {
                                  toast.info('📄 Детали заказа');
                                }}
                                className="text-sm text-blue-500 hover:text-blue-700"
                              >
                                Детали →
                              </button>
                              {user.role === 'legal' && (
                                <button
                                  onClick={() => handleDownloadPDF(order.id)}
                                  className="text-sm text-green-500 hover:text-green-700"
                                >
                                  📄 PDF
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Счета (для юрлица) */}
          {activeTab === 'invoices' && user.role === 'legal' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">📄 Счета-фактуры</h2>
                <span className="text-sm text-gray-500">Всего: {invoices.length}</span>
              </div>

              {invoices.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p>У вас пока нет счетов</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {invoices.map((invoice: any) => (
                    <div key={invoice.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                      <div className="flex flex-wrap justify-between items-center gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <p className="font-semibold">Счет №{invoice.invoice_number}</p>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                              {invoice.status}
                            </span>
                            <span className="text-xs text-gray-400">
                              {formatDate(invoice.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            Заказ №{invoice.order_id}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">{invoice.amount} ₽</p>
                          <button
                            onClick={() => toast.success('📥 Счет скачивается...')}
                            className="flex items-center gap-1 text-sm text-blue-500 hover:text-blue-700"
                          >
                            <Download className="w-4 h-4" />
                            Скачать
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Новый заказ */}
          {activeTab === 'new-order' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-6">🛒 Новый заказ</h2>
              <form className="space-y-4" onSubmit={(e) => {
                e.preventDefault();
                toast.success('✅ Заказ оформлен! С вами свяжется оператор.');
              }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Выберите воду</label>
                  <select className="w-full border border-gray-300 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500">
                    <option>Вода 18.9л - 350 ₽</option>
                    <option>Вода 11л - 250 ₽</option>
                    <option>Вода 5л - 150 ₽</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Количество</label>
                  <input type="number" className="w-full border border-gray-300 rounded-xl px-4 py-3" defaultValue="1" min="1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Адрес доставки</label>
                  <input 
                    type="text" 
                    className="w-full border border-gray-300 rounded-xl px-4 py-3" 
                    placeholder="ул. Примерная, д. 1" 
                    defaultValue={user.delivery_address || ''} 
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-gradient-to-r from-green-500 to-green-700 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
                >
                  ✅ Оформить заказ
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ClientDashboard;