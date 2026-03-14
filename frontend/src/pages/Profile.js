import React, { useEffect, useState } from 'react';
import { getProfile } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Topbar from '../components/Topbar';
import { LoadingPage, RoleBadge } from '../components/UI';
import { User, Mail, Shield, Calendar, Package } from 'lucide-react';

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProfile()
      .then(r => setProfile(r.data.data))
      .catch(() => setProfile(user))
      .finally(() => setLoading(false));
  }, []);

  const data = profile || user;
  const initials = data?.name?.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase() || 'U';

  if (loading) return <><Topbar title="My Profile"/><LoadingPage/></>;

  const infoItems = [
    { icon: User,     label:'Full Name',   value: data?.name },
    { icon: Mail,     label:'Email',       value: data?.email },
    { icon: Shield,   label:'Role',        value: data?.role?.replace(/_/g,' '), badge: <RoleBadge role={data?.role}/> },
    { icon: Calendar, label:'Member Since',value: data?.created_at ? new Date(data.created_at).toLocaleDateString('en',{dateStyle:'long'}) : '—' },
  ];

  return (<>
    <Topbar title="My Profile"/>
    <div className="page-content fade-in" style={{ maxWidth:680 }}>

      {/* Profile Card */}
      <div className="card mb-5">
        <div style={{
          background:'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
          padding:'32px 28px', display:'flex', alignItems:'center', gap:24, borderRadius:'16px 16px 0 0'
        }}>
          <div style={{
            width:80, height:80, borderRadius:'50%',
            background:'rgba(255,255,255,0.15)',
            border:'3px solid rgba(255,255,255,0.3)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:30, fontWeight:700, color:'#fff',
            fontFamily:'Space Grotesk, sans-serif', flexShrink:0
          }}>{initials}</div>
          <div>
            <div style={{ fontFamily:'Space Grotesk, sans-serif', fontSize:22, fontWeight:700, color:'#fff', marginBottom:4 }}>{data?.name}</div>
            <div style={{ color:'rgba(255,255,255,0.65)', fontSize:14 }}>{data?.email}</div>
            <div style={{ marginTop:10 }}>
              <span style={{
                background:'rgba(255,255,255,0.15)',
                border:'1px solid rgba(255,255,255,0.2)',
                color:'#fff', fontSize:12, fontWeight:600, padding:'4px 12px', borderRadius:100,
                textTransform:'capitalize'
              }}>
                {data?.role?.replace(/_/g,' ') || 'Staff'}
              </span>
            </div>
          </div>
        </div>

        <div className="card-body">
          <h3 style={{ fontSize:14, fontWeight:700, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:'0.8px', marginBottom:16 }}>
            Account Information
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
            {infoItems.map(item => (
              <div key={item.label} style={{
                display:'flex', alignItems:'center', gap:16,
                padding:'14px 0', borderBottom:'1px solid var(--border)'
              }}>
                <div style={{
                  width:36, height:36, borderRadius:9, background:'var(--accent-light)',
                  display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0
                }}>
                  <item.icon size={16} color="var(--accent)"/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12, color:'var(--text-muted)', marginBottom:2 }}>{item.label}</div>
                  <div style={{ fontSize:14, fontWeight:600, textTransform: item.label==='Role'?'capitalize':'none' }}>
                    {item.badge || item.value || '—'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Permissions Card */}
      <div className="card">
        <div className="card-header"><span className="card-title">Access Permissions</span></div>
        <div className="card-body">
          {data?.role === 'inventory_manager' ? (
            <div>
              <div className="alert alert-success" style={{marginBottom:16}}>
                🛡️ You have <strong>full access</strong> to all CoreInventory features.
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                {['Manage Products','Create Receipts','Process Deliveries','Internal Transfers','Stock Adjustments','Warehouse Settings','View Analytics','Export Reports'].map(p=>(
                  <div key={p} style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, color:'var(--text-secondary)' }}>
                    <span style={{ color:'var(--success)', fontWeight:700 }}>✓</span> {p}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="alert alert-info" style={{marginBottom:16}}>
                👷 You have <strong>warehouse staff access</strong>. Contact your manager for additional permissions.
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                {[
                  { label:'Create Receipts',     ok:true },
                  { label:'Process Deliveries',  ok:true },
                  { label:'Internal Transfers',  ok:true },
                  { label:'Stock Adjustments',   ok:true },
                  { label:'Manage Products',     ok:false },
                  { label:'Warehouse Settings',  ok:false },
                  { label:'View Analytics',      ok:true },
                  { label:'Export Reports',      ok:true },
                ].map(p=>(
                  <div key={p.label} style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, color: p.ok?'var(--text-secondary)':'var(--text-muted)', opacity: p.ok?1:0.5 }}>
                    <span style={{ color: p.ok?'var(--success)':'var(--danger)', fontWeight:700 }}>{p.ok?'✓':'✗'}</span> {p.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </>);
}
