import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Package, ArrowDownToLine, ArrowUpFromLine,
  ArrowLeftRight, SlidersHorizontal, History, Warehouse,
  User, LogOut, Settings
} from 'lucide-react';

const NAV = [
  { section: 'Overview' },
  { label: 'Dashboard',    icon: LayoutDashboard, path: '/' },
  { section: 'Inventory' },
  { label: 'Products',     icon: Package,          path: '/products' },
  { section: 'Operations' },
  { label: 'Receipts',     icon: ArrowDownToLine,  path: '/receipts' },
  { label: 'Deliveries',   icon: ArrowUpFromLine,  path: '/deliveries' },
  { label: 'Transfers',    icon: ArrowLeftRight,   path: '/transfers' },
  { label: 'Adjustments',  icon: SlidersHorizontal,path: '/adjustments' },
  { label: 'Move History', icon: History,           path: '/history' },
  { section: 'Settings' },
  { label: 'Warehouses',   icon: Warehouse,         path: '/warehouses' },
  { label: 'My Profile',   icon: User,              path: '/profile' },
];

export default function Sidebar({ lowStockCount = 0 }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">📦</div>
        <div className="sidebar-brand">
          <div className="sidebar-brand-name">CoreInventory</div>
          <div className="sidebar-brand-tag">IMS v2.0</div>
        </div>
      </div>

      {/* User info */}
      <div className="sidebar-user">
        <div className="sidebar-avatar">{initials}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user?.name || 'User'}</div>
          <div className="sidebar-user-role">{user?.role?.replace('_', ' ') || 'staff'}</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {NAV.map((item, i) => {
          if (item.section) return <div key={i} className="nav-section">{item.section}</div>;
          const Icon = item.icon;
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <Icon size={17} />
              <span className="nav-item-label">{item.label}</span>
              {item.label === 'Products' && lowStockCount > 0 && (
                <span className="nav-badge">{lowStockCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="sidebar-bottom">
        <button className="nav-item" onClick={handleLogout} style={{ color: 'var(--danger)', opacity: 0.85 }}>
          <LogOut size={17} />
          <span className="nav-item-label">Logout</span>
        </button>
      </div>
    </aside>
  );
}
