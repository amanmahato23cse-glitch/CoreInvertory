import React from 'react';
import { AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown, Minus, X } from 'lucide-react';
import { useEffect } from 'react';

// ─── Modal ─────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, maxWidth = 520 }) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth }}>
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ─── Confirm Dialog ─────────────────────────────────────────────────────────
export function Confirm({ open, onClose, onConfirm, title, message, danger }) {
  return (
    <Modal open={open} onClose={onClose} title={title || 'Confirm'} maxWidth={400}>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>{message}</p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>Confirm</button>
      </div>
    </Modal>
  );
}

// ─── Stock Badge ─────────────────────────────────────────────────────────────
export function StockBadge({ stock, minStock }) {
  if (stock === 0) return <span className="badge badge-danger"><XCircle size={10} /> Out of Stock</span>;
  if (stock <= minStock) return <span className="badge badge-warning"><AlertTriangle size={10} /> Low Stock</span>;
  return <span className="badge badge-success"><CheckCircle size={10} /> In Stock</span>;
}

// ─── Diff Badge ─────────────────────────────────────────────────────────────
export function DiffBadge({ diff }) {
  if (diff > 0) return <span className="badge badge-success"><TrendingUp size={10} />+{diff}</span>;
  if (diff < 0) return <span className="badge badge-danger"><TrendingDown size={10} />{diff}</span>;
  return <span className="badge badge-neutral"><Minus size={10} />0</span>;
}

// ─── Stock Bar ───────────────────────────────────────────────────────────────
export function StockBar({ stock, minStock, max = 300 }) {
  const pct = Math.min((stock / max) * 100, 100);
  const color = stock === 0 ? 'var(--danger)' : stock <= minStock ? 'var(--warning)' : 'var(--success)';
  return (
    <div className="stock-bar-wrap">
      <div className="stock-bar-bg">
        <div className="stock-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span style={{ fontSize: 13, fontWeight: 600, color: stock === 0 ? 'var(--danger)' : 'var(--text-primary)' }}>{stock}</span>
    </div>
  );
}

// ─── Activity Icon ───────────────────────────────────────────────────────────
export function ActivityIcon({ type }) {
  const map = {
    receipt:    { bg: 'var(--success-bg)', color: 'var(--success)',  icon: '↓' },
    delivery:   { bg: 'var(--danger-bg)',  color: 'var(--danger)',   icon: '↑' },
    transfer:   { bg: 'var(--info-bg)',    color: 'var(--info)',     icon: '⇄' },
    adjustment: { bg: 'var(--warning-bg)', color: 'var(--warning)', icon: '⚖' },
    product:    { bg: 'var(--accent-light)', color: 'var(--accent)', icon: '📦' },
    auth:       { bg: 'var(--purple-bg)', color: 'var(--purple)',   icon: '👤' },
  };
  const s = map[type] || map.product;
  return <div className="activity-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>;
}

// ─── Empty State ─────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon || '📭'}</div>
      <div className="empty-title">{title || 'No data found'}</div>
      <div className="empty-sub">{subtitle}</div>
      {action && action}
    </div>
  );
}

// ─── Loading ─────────────────────────────────────────────────────────────────
export function LoadingPage() {
  return (
    <div className="loading-page">
      <div className="spinner" /><span style={{ color: 'var(--text-muted)' }}>Loading…</span>
    </div>
  );
}

// ─── Pagination ─────────────────────────────────────────────────────────────
export function Pagination({ page, total, perPage = 10, onChange }) {
  const pages = Math.ceil(total / perPage);
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1);
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
      <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
        Showing {Math.min((page - 1) * perPage + 1, total)}–{Math.min(page * perPage, total)} of {total}
      </span>
      <div className="pagination">
        <button className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>‹</button>
        {nums.map(n => (
          <button key={n} className={`page-btn ${n === page ? 'active' : ''}`} onClick={() => onChange(n)}>{n}</button>
        ))}
        <button className="page-btn" disabled={page === pages} onClick={() => onChange(page + 1)}>›</button>
      </div>
    </div>
  );
}

// ─── Role Badge ──────────────────────────────────────────────────────────────
export function RoleBadge({ role }) {
  if (role === 'inventory_manager') return <span className="badge badge-purple">Manager</span>;
  return <span className="badge badge-info">Staff</span>;
}

// ─── Summary Card ────────────────────────────────────────────────────────────
export function SummaryCard({ label, value, color }) {
  return (
    <div className="card" style={{ padding: '18px 20px' }}>
      <div style={{ fontSize: 26, fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif', color }}>{value}</div>
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
    </div>
  );
}
