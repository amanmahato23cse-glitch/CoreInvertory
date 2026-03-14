import React, { useEffect, useState } from 'react';
import { getWarehouses, createWarehouse, deleteWarehouse } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, Confirm, EmptyState, LoadingPage } from '../components/UI';
import { Plus, Trash2, Warehouse, MapPin, Package } from 'lucide-react';

const emptyForm = { name:'', location:'', capacity:'' };

export default function Warehouses() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try { const r = await getWarehouses(); setItems(r.data.data); }
    catch(e) {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    if (!form.name.trim()) { setError('Warehouse name is required.'); return; }
    setSaving(true); setError('');
    try {
      await createWarehouse(form);
      setModal(false); setForm(emptyForm); load();
    } catch(e) { setError(e.response?.data?.error || 'Failed to create warehouse'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    try { await deleteWarehouse(deleteTarget.id); setDeleteTarget(null); load(); }
    catch(e) { alert(e.response?.data?.error || 'Delete failed'); }
  };

  return (<>
    <Topbar title="Warehouses"
      actions={<button className="btn btn-primary" onClick={()=>{setModal(true);setError('');setForm(emptyForm);}}><Plus size={15}/>Add Warehouse</button>} />

    <div className="page-content fade-in">
      <p style={{ fontSize:13.5, color:'var(--text-secondary)', marginBottom:20 }}>
        Manage your warehouse locations. These locations are used in internal transfers.
      </p>

      {loading ? <LoadingPage/> : items.length === 0
        ? <EmptyState icon="🏭" title="No warehouses yet" subtitle="Add your first warehouse location"
            action={<button className="btn btn-primary" onClick={()=>setModal(true)}><Plus size={15}/>Add Warehouse</button>}/>
        : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px,1fr))', gap:16 }}>
            {items.map(w => (
              <div key={w.id} className="card" style={{ padding:0, overflow:'hidden' }}>
                <div style={{
                  background:'linear-gradient(135deg, #6366F1, #8B5CF6)',
                  padding:'20px 20px 16px', position:'relative', overflow:'hidden'
                }}>
                  <div style={{ position:'absolute', width:120, height:120, borderRadius:'50%', background:'rgba(255,255,255,0.06)', top:-40, right:-30 }}/>
                  <div style={{ position:'relative' }}>
                    <div style={{ fontSize:28, marginBottom:8 }}>🏭</div>
                    <div style={{ fontFamily:'Space Grotesk,sans-serif', fontWeight:700, fontSize:16, color:'#fff' }}>{w.name}</div>
                  </div>
                </div>
                <div style={{ padding:'16px 20px' }}>
                  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13 }}>
                      <MapPin size={14} color="var(--text-muted)"/>
                      <span style={{ color:'var(--text-secondary)' }}>{w.location || 'No location set'}</span>
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13 }}>
                      <Package size={14} color="var(--text-muted)"/>
                      <span style={{ color:'var(--text-secondary)' }}>Capacity: <strong>{w.capacity?.toLocaleString() || '—'}</strong> units</span>
                    </div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                      Added {new Date(w.created_at).toLocaleDateString('en',{dateStyle:'medium'})}
                    </div>
                  </div>
                  <div style={{ marginTop:16, display:'flex', justifyContent:'flex-end' }}>
                    <button className="btn btn-sm btn-ghost" onClick={()=>setDeleteTarget(w)} style={{ color:'var(--danger)', borderColor:'var(--danger-bg)' }}>
                      <Trash2 size={13}/> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>

    <Modal open={modal} onClose={()=>setModal(false)} title="Add New Warehouse" maxWidth={440}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-group">
        <label className="form-label">Warehouse Name <span>*</span></label>
        <input className="form-control" placeholder="e.g. Main Warehouse" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/>
      </div>
      <div className="form-group">
        <label className="form-label">Location / Address</label>
        <input className="form-control" placeholder="e.g. Building A, Floor 1" value={form.location} onChange={e=>setForm(f=>({...f,location:e.target.value}))}/>
      </div>
      <div className="form-group">
        <label className="form-label">Storage Capacity (units)</label>
        <input className="form-control" type="number" min="0" placeholder="e.g. 5000" value={form.capacity} onChange={e=>setForm(f=>({...f,capacity:e.target.value}))}/>
      </div>
      <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
        <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
        <button className="btn btn-primary" onClick={submit} disabled={saving}>
          {saving?<><div className="spinner" style={{width:14,height:14,borderWidth:2}}/>Saving…</>:'Add Warehouse'}
        </button>
      </div>
    </Modal>

    <Confirm open={!!deleteTarget} onClose={()=>setDeleteTarget(null)} onConfirm={handleDelete} danger
      title="Remove Warehouse"
      message={`Remove "${deleteTarget?.name}"? This won't delete any products or operations.`}/>
  </>);
}
