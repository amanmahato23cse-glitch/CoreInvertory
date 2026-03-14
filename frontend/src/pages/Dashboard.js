import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Topbar from '../components/Topbar';
import { ActivityIcon, LoadingPage, StockBadge } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Package, AlertTriangle, ArrowDownToLine, ArrowUpFromLine,
  ArrowLeftRight, TrendingDown
} from 'lucide-react';

const COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#3B82F6', '#8B5CF6', '#06B6D4'];

function fmt(ts) {
  try {
    const d = new Date(ts), now = new Date(), diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString('en', { month: 'short', day: 'numeric' });
  } catch { return ''; }
}

function KpiCard({ label, value, Icon, accent, bg, sub }) {
  return (
    <div className="kpi-card" style={{ '--kpi-accent': accent }}>
      <div className="kpi-top">
        <div className="kpi-icon" style={{ background: bg }}>
          <Icon size={20} color={accent} />
        </div>
      </div>
      <div className="kpi-val" style={{ color: 'var(--text-primary)' }}>{value ?? 0}</div>
      <div className="kpi-label">{label}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    axios.get('http://localhost:5000/api/dashboard')
      .then(res => {
        console.log('Dashboard data:', res.data);
        setData(res.data.data);
      })
      .catch(err => {
        console.error('Dashboard error:', err);
        setError('Could not load dashboard data. Make sure backend is running.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <><Topbar title="Dashboard" /><LoadingPage /></>;

  const k = data?.kpis || {};
  const lowItems = data?.lowStockProducts || [];
  const activity = data?.recentActivity || [];

  // FIX: Convert total_stock to Number so Recharts can draw the pie chart
  const cats = (data?.categoryData || []).map(c => ({
    category: c.category,
    total_stock: Number(c.total_stock) || 0,
    count: Number(c.count) || 0
  }));

  // Build chart data from last 7 days
  const rMap = {}, dMap = {};
  (data?.charts?.receiptsByDay || []).forEach(r => { rMap[r.date] = +r.total; });
  (data?.charts?.deliveriesByDay || []).forEach(d => { dMap[d.date] = +d.total; });
  const allDates = [...new Set([...Object.keys(rMap), ...Object.keys(dMap)])].sort();
  const chartData = allDates.length
    ? allDates.map(d => ({
      date: new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      Receipts: rMap[d] || 0,
      Deliveries: dMap[d] || 0
    }))
    : [
      { date: 'Day 1', Receipts: 100, Deliveries: 50 },
      { date: 'Day 2', Receipts: 20, Deliveries: 10 },
      { date: 'Day 3', Receipts: 50, Deliveries: 30 },
    ];

  return (
    <>
      <Topbar title="Dashboard" />
      <div className="page-content fade-in">

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Welcome Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
          borderRadius: 16, padding: '22px 28px', marginBottom: 20,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          color: '#fff', overflow: 'hidden', position: 'relative'
        }}>
          <div style={{ position: 'absolute', width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', top: -80, right: 80 }} />
          <div style={{ position: 'relative' }}>
            <h2 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
              Good day, {user?.name?.split(' ')[0]} 👋
            </h2>
            <p style={{ opacity: 0.75, fontSize: 13 }}>Here's your inventory snapshot for today.</p>
          </div>
          <div style={{ display: 'flex', gap: 28, position: 'relative' }}>
            {[
              { l: 'Total SKUs', v: k.total_products },
              { l: 'Total Units', v: k.total_stock }
            ].map(s => (
              <div key={s.l} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif' }}>{s.v || 0}</div>
                <div style={{ fontSize: 11, opacity: 0.6, marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid mb-5">
          <KpiCard label="Total Products" value={k.total_products} Icon={Package} accent="#6366F1" bg="#EEF2FF" />
          <KpiCard label="Low Stock Items" value={k.low_stock} Icon={AlertTriangle} accent="#F59E0B" bg="#FFFBEB" sub="Needs reorder" />
          <KpiCard label="Out of Stock" value={k.out_of_stock} Icon={TrendingDown} accent="#EF4444" bg="#FEF2F2" sub="Urgent attention" />
          <KpiCard label="Total Receipts" value={k.total_receipts} Icon={ArrowDownToLine} accent="#10B981" bg="#ECFDF5" />
          <KpiCard label="Total Deliveries" value={k.total_deliveries} Icon={ArrowUpFromLine} accent="#3B82F6" bg="#EFF6FF" />
          <KpiCard label="Transfers Done" value={k.total_transfers} Icon={ArrowLeftRight} accent="#8B5CF6" bg="#F5F3FF" />
        </div>

        {/* Charts Row */}
        <div className="grid-2 mb-5">

          {/* Area Chart - Stock Movement */}
          <div className="card">
            <div className="card-header"><span className="card-title">Stock Movement (7 Days)</span></div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gD" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                  <Area type="monotone" dataKey="Receipts" stroke="#10B981" strokeWidth={2} fill="url(#gR)" />
                  <Area type="monotone" dataKey="Deliveries" stroke="#EF4444" strokeWidth={2} fill="url(#gD)" />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Pie Chart - Stock by Category */}
          <div className="card">
            <div className="card-header"><span className="card-title">Stock by Category</span></div>
            <div className="card-body">
              {cats.length === 0
                ? <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                  No category data yet
                </div>
                : <ResponsiveContainer width="100%" height={210}>
                  <PieChart>
                    <Pie
                      data={cats}
                      dataKey="total_stock"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {cats.map((entry, i) => (
                        <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value, name) => [`${value} units`, name]}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              }
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="grid-2">

          {/* Low Stock Alerts */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">⚠️ Low Stock Alerts</span>
              <span style={{ fontSize: 12, color: 'var(--warning)', fontWeight: 600 }}>{lowItems.length} items</span>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {lowItems.length === 0
                ? <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  All items well stocked ✓
                </div>
                : <table style={{ margin: 0 }}>
                  <tbody>
                    {lowItems.map(p => (
                      <tr key={p.sku}>
                        <td style={{ padding: '11px 16px' }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.sku}</div>
                        </td>
                        <td><StockBadge stock={p.stock} minStock={p.min_stock} /></td>
                        <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>Min: {p.min_stock}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <span className="card-title">Recent Activity</span>
            </div>
            <div className="card-body">
              {activity.length === 0
                ? <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No activity yet
                </div>
                : activity.map(a => (
                  <div key={a.id} className="activity-row">
                    <ActivityIcon type={a.type} />
                    <div>
                      <div className="activity-text">{a.description}</div>
                      <div className="activity-meta">
                        {a.user_name && <span>{a.user_name} · </span>}
                        {fmt(a.created_at)}
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>

        </div>
      </div>
    </>
  );
}