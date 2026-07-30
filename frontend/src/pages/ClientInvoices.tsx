import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, Download, Eye, ArrowLeft, Calendar, DollarSign } from 'lucide-react';

function ClientInvoices() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      navigate('/login');
      return;
    }
    fetchInvoices(token);
  }, []);

  const fetchInvoices = async (token: string) => {
    try {
      const response = await fetch('http://localhost:8000/api/invoices/my-invoices', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setInvoices(data);
      }
    } catch (error) {
      toast.error('❌ Ошибка загрузки счетов');
    } finally {
      setLoading(false);
    }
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
      'Черновик': 'bg-gray-100 text-gray-700',
      'Отправлен': 'bg-blue-100 text-blue-700',
      'Оплачен': 'bg-green-100 text-green-700',
      'Отменен': 'bg-red-100 text-red-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-500">Загрузка счетов...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Шапка */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
              На главную
            </button>
            <h1 className="text-3xl font-bold text-gray-800">📄 Мои счета</h1>
            <p className="text-gray-500 mt-1">Все счета-фактуры по заказам</p>
          </div>
          <div className="text-sm text-gray-500">
            Всего: {invoices.length} счетов
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600">У вас пока нет счетов</h3>
            <p className="text-gray-400 mt-2">Счета появятся после оформления заказов</p>
            <button
              onClick={() => navigate('/')}
              className="mt-4 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
            >
              Перейти к заказам
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {invoices.map((invoice: any) => (
              <div key={invoice.id} className="bg-white rounded-2xl shadow-sm p-6 hover:shadow-md transition">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-50 p-3 rounded-xl">
                      <FileText className="w-8 h-8 text-blue-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-gray-800">
                          Счет №{invoice.invoice_number}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                          {invoice.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(invoice.created_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-bold text-green-600">{invoice.amount.toLocaleString()} ₽</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedInvoice(invoice);
                        toast.info('📄 Детали счета');
                      }}
                      className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      Детали
                    </button>
                    <button
                      onClick={() => {
                        toast.success('📥 Счет скачивается...');
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm"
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

      {/* Модалка деталей счета */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">📄 Счет №{selectedInvoice.invoice_number}</h2>
              <button 
                onClick={() => setSelectedInvoice(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <div className="border-t border-gray-200 pt-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Номер счета</p>
                  <p className="font-semibold">{selectedInvoice.invoice_number}</p>
                </div>
                <div>
                  <p className="text-gray-500">Дата</p>
                  <p className="font-semibold">{formatDate(selectedInvoice.created_at)}</p>
                </div>
                <div>
                  <p className="text-gray-500">Статус</p>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedInvoice.status)}`}>
                    {selectedInvoice.status}
                  </span>
                </div>
                <div>
                  <p className="text-gray-500">Сумма</p>
                  <p className="text-2xl font-bold text-green-600">{selectedInvoice.amount.toLocaleString()} ₽</p>
                </div>
              </div>
            </div>
            
            <div className="border-t border-gray-200 mt-6 pt-6">
              <h4 className="font-semibold text-gray-800 mb-2">Заказ #{selectedInvoice.order_id}</h4>
              <button
                onClick={() => {
                  setSelectedInvoice(null);
                  navigate(`/payment/${selectedInvoice.order_id}`);
                }}
                className="text-blue-500 hover:text-blue-700 text-sm"
              >
                Перейти к заказу →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientInvoices;