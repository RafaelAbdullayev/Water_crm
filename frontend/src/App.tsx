import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import HomePage from './components/HomePage';
import Register from './pages/Register';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import Admin from './pages/Admin';
import Payment from './pages/Payment';
import ClientDashboard from './pages/ClientDashboard';
import ClientInvoices from './pages/ClientInvoices';
import ClientLogin from './pages/ClientLogin';
import Blog from './pages/Blog';
import Reviews from './pages/Reviews';
import Profile from './pages/Profile';
import AboutPage from './pages/AboutPage';
import FaqPage from './pages/FaqPage';
import Products from './pages/Products';
import Services from './pages/Services';
import MobileTabBar from './components/MobileTabBar';
import InstallHint from './components/InstallHint';

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('access_token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    return <Navigate to="/admin/login" replace />;
  }
  
  try {
    const userData = JSON.parse(user);
    if (userData.role !== 'admin') {
      return <Navigate to="/admin/login" replace />;
    }
  } catch {
    return <Navigate to="/admin/login" replace />;
  }
  
  return <>{children}</>;
};

const ClientRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('access_token');
  
  if (!token) {
    // запоминаем, куда человек шёл, чтобы вернуть его туда после входа
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  
  return <>{children}</>;
};

function App() {
  return (
    <Router>
      <Toaster position="top-center" />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/client/login" element={<ClientLogin />} />
        {/* Скрытый вход в админку: ссылок на него на сайте нет */}
        <Route path="/admin/login" element={<AdminLogin />} />
        {/* Старый адрес — чтобы сохранённые закладки не сломались */}
        <Route path="/admin-login" element={<Navigate to="/admin/login" replace />} />
        <Route path="/payment/:orderId" element={<Payment />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/reviews" element={<Reviews />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/products" element={<Products />} />
        <Route path="/services" element={<Services />} />
        
        <Route 
          path="/admin" 
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          } 
        />
        
        {/* Личный кабинет: один компонент, раздел берётся из адреса */}
        <Route
          path="/profile"
          element={
            <ClientRoute>
              <Profile />
            </ClientRoute>
          }
        />
        <Route
          path="/profile/:section"
          element={
            <ClientRoute>
              <Profile />
            </ClientRoute>
          }
        />

        <Route 
          path="/client/dashboard" 
          element={
            <ClientRoute>
              <ClientDashboard />
            </ClientRoute>
          } 
        />
        
        <Route 
          path="/my-invoices" 
          element={
            <ClientRoute>
              <ClientInvoices />
            </ClientRoute>
          } 
        />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Нижняя панель и предложение установки — только на телефонах */}
      <MobileTabBar />
      <InstallHint />

    </Router>
  );
}

export default App;
