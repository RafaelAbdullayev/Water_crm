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

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('access_token');
  const user = localStorage.getItem('user');
  
  if (!token || !user) {
    return <Navigate to="/admin-login" replace />;
  }
  
  try {
    const userData = JSON.parse(user);
    if (userData.role !== 'admin') {
      return <Navigate to="/admin-login" replace />;
    }
  } catch {
    return <Navigate to="/admin-login" replace />;
  }
  
  return <>{children}</>;
};

const ClientRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('access_token');
  
  if (!token) {
    return <Navigate to="/client/login" replace />;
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
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/payment/:orderId" element={<Payment />} />
        
        <Route 
          path="/admin" 
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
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
    </Router>
  );
}

export default App;