import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getDashboard } from './services/api';

import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Receipts from './pages/Receipts';
import Deliveries from './pages/Deliveries';
import Transfers from './pages/Transfers';
import Adjustments from './pages/Adjustments';
import History from './pages/History';
import Warehouses from './pages/Warehouses';
import Profile from './pages/Profile';

import './styles/global.css';

// ─── Auth Guard ────────────────────────────────────────────────────────────
function PrivateRoute({ children }) {
  const { isLoggedIn } = useAuth();
  const location = useLocation();
  if (!isLoggedIn) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

// ─── App Shell (authenticated layout) ─────────────────────────────────────
function AppShell({ children }) {
  const [lowStock, setLowStock] = useState(0);

  useEffect(() => {
    getDashboard()
      .then(r => setLowStock(r.data.data.kpis.low_stock || 0))
      .catch(() => {});
  }, []);

  return (
    <div className="app-layout">
      <Sidebar lowStockCount={lowStock} />
      <main className="main-content">{children}</main>
    </div>
  );
}

// ─── Routes ────────────────────────────────────────────────────────────────
function AppRoutes() {
  const { isLoggedIn } = useAuth();

  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={isLoggedIn ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/signup"          element={isLoggedIn ? <Navigate to="/" replace /> : <Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected */}
      <Route path="/" element={<PrivateRoute><AppShell><Dashboard /></AppShell></PrivateRoute>} />
      <Route path="/products"    element={<PrivateRoute><AppShell><Products /></AppShell></PrivateRoute>} />
      <Route path="/receipts"    element={<PrivateRoute><AppShell><Receipts /></AppShell></PrivateRoute>} />
      <Route path="/deliveries"  element={<PrivateRoute><AppShell><Deliveries /></AppShell></PrivateRoute>} />
      <Route path="/transfers"   element={<PrivateRoute><AppShell><Transfers /></AppShell></PrivateRoute>} />
      <Route path="/adjustments" element={<PrivateRoute><AppShell><Adjustments /></AppShell></PrivateRoute>} />
      <Route path="/history"     element={<PrivateRoute><AppShell><History /></AppShell></PrivateRoute>} />
      <Route path="/warehouses"  element={<PrivateRoute><AppShell><Warehouses /></AppShell></PrivateRoute>} />
      <Route path="/profile"     element={<PrivateRoute><AppShell><Profile /></AppShell></PrivateRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
