import React, { useState } from 'react';
import { Search, Sun, Moon, Bell, Download } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Topbar({ title, searchValue, onSearch, actions, onExport, notifications = 0 }) {
  const { isDark, toggle } = useTheme();
  const [showNotif, setShowNotif] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-title">{title}</div>

      {onSearch !== undefined && (
        <div className="topbar-search">
          <Search size={14} color="var(--text-muted)" />
          <input
            placeholder="Search…"
            value={searchValue || ''}
            onChange={e => onSearch(e.target.value)}
          />
        </div>
      )}

      <div className="topbar-right">
        {actions}

        {onExport && (
          <button className="icon-btn" onClick={onExport} title="Export CSV">
            <Download size={16} />
          </button>
        )}

        <button className="icon-btn" onClick={() => setShowNotif(s => !s)} title="Notifications">
          <Bell size={16} />
          {notifications > 0 && <span className="notif-dot" />}
        </button>

        <button className="icon-btn" onClick={toggle} title={isDark ? 'Light mode' : 'Dark mode'}>
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
