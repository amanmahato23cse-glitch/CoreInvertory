import React, { useEffect, useState, useCallback } from 'react';
import { getTransfers, createTransfer, getProducts } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, EmptyState, LoadingPage, Pagination, SummaryCard } from '../components/UI';
import { Plus, ArrowRight } from 'lucide-react';

const PER = 10;
const LOCS = ['Main Warehouse','Production Floor','Cold Storage','Rack A','Rack B','Warehouse 2','Dispatch Area','Quality Control'];
const emptyForm = { product_id:'', from_location:'', to_location:'', quantity:'', notes:'' };
function fmtDate(ts) { return new Date(ts).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}); }

export default function Transfers() {
  const [items, setItems]       = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(emptyForm);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const [page, setPage]         = useState(1);
  const [connError, setConnError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, pRes] = await Promise.all([getTransfers(), getProducts()]);
      setItems(tRes.data.data || []);
      setProducts(pRes.data.data || []);
      setConnError('');
    } catch (e) {
      console.error(e);
      setConnError('Cannot connect to backend. Make sure backend is running on port 5000.');
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = () => {
    setModal(true); setError(''); setForm(emptyForm);
    getProducts().then(r => setProducts(r.data.data || [])).catch(() => setError('Could not load products.'));
  };

  const submit = async () => {
    if (!form.product_id)    { setError('Please select a product.'); return; }
    if (!form.from_location) { setError('Please select source location.'); return; }
    if (!form.to_location)   { setError('Please select destination location.'); return; }
    if (form.from_location === form.to_location) { setError('Source and destination must be different.'); return; }
    if (!form.quantity || parseInt(form.quantity) <= 0) { setError('Please enter a valid quantity.'); return; }
    setSaving(true); setError('');
    try {
      const res = await createTransfer({
        product_id: form.product_id, from_location: form.from_location,
        to_location: form.to_location, quantity: parseInt(form.quantity), notes: form.notes || ''
      });
      setModal(false); setForm(emptyForm);
      setSuccess(res.data.message || 'Transfer completed!');
      setTimeout(() => setSuccess(''), 4000);
      load();
    } catch (e) { setError(e.response?.data?.error || 'Failed to create transfer.'); }
    setSaving(false);
  };

  const paged = items.slice((page-1)*PER, page*PER);
  const locCount = new Set([...items.map(t=>t.from_location),...items.map(t=>t.to_location)]).size;

  return (
    <>
      <Topbar title="Internal Transfers"
        actions={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/> New Transfer</button>} />

      <div className="page-content fade-in">
        {connError && <div className="alert alert-error" style={{marginBottom:16}}>⚠️ {connError}</div>}
        {success   && <div className="alert alert-success" style={{marginBottom:16}}>✅ {success}</div>}

        <div className="grid-3 mb-5">
          <SummaryCard label="Total Transfers" value={items.length}                              color="var(--info)"   />
          <SummaryCard label="Units Moved"     value={items.reduce((s,t)=>s+t.quantity,0)}       color="var(--purple)" />
          <SummaryCard label="Locations Used"  value={locCount}                                  color="var(--accent)" />
        </div>

        <div className="card">
          <div className="card-header" style={{marginBottom:0}}>
            <span className="card-title">Transfer History</span>
            <span style={{fontSize:12.5,color:'var(--text-muted)'}}>{items.length} records</span>
          </div>
          <div className="table-wrap">
            {loading ? <LoadingPage/> : items.length===0
              ? <EmptyState icon="🔄" title="No transfers yet" subtitle="Move stock between warehouse locations"
                  action={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/>New Transfer</button>}/>
              : <>
                  <table>
                    <thead><tr><th>#</th><th>Product</th><th>From</th><th></th><th>To</th><th>Qty</th><th>Date</th></tr></thead>
                    <tbody>
                      {paged.map(t => (
                        <tr key={t.id}>
                          <td style={{color:'var(--text-muted)',fontSize:12}}>#{t.id}</td>
                          <td><div style={{fontWeight:600}}>{t.product_name}</div><div style={{fontSize:12,color:'var(--text-muted)'}}>{t.sku}</div></td>
                          <td><span style={{background:'var(--info-bg)',color:'var(--info)',padding:'3px 10px',borderRadius:100,fontSize:12,fontWeight:600}}>{t.from_location}</span></td>
                          <td><ArrowRight size={14} color="var(--text-muted)"/></td>
                          <td><span style={{background:'var(--success-bg)',color:'var(--success)',padding:'3px 10px',borderRadius:100,fontSize:12,fontWeight:600}}>{t.to_location}</span></td>
                          <td><span style={{fontWeight:700,color:'var(--info)'}}>{t.quantity}</span> <span style={{fontSize:12,color:'var(--text-muted)'}}>{t.unit}</span></td>
                          <td style={{fontSize:12,color:'var(--text-muted)'}}>{fmtDate(t.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination page={page} total={items.length} perPage={PER} onChange={setPage}/>
                </>
            }
          </div>
        </div>
      </div>

      <Modal open={modal} onClose={()=>setModal(false)} title="New Internal Transfer">
        <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
          Move stock between locations. Total stock count stays the same.
        </p>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Product <span>*</span></label>
          {products.length===0
            ? <div className="alert alert-warning">⚠️ No products. <a href="/products" style={{color:'var(--accent)',fontWeight:600}}>Add products first.</a></div>
            : <select className="form-control" value={form.product_id} onChange={e=>set('product_id',e.target.value)}>
                <option value="">— Select a product —</option>
                {products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku}) — Stock: {p.stock} {p.unit}</option>)}
              </select>
          }
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">From Location <span>*</span></label>
            <select className="form-control" value={form.from_location} onChange={e=>set('from_location',e.target.value)}>
              <option value="">— Select source —</option>
              {LOCS.map(l=><option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">To Location <span>*</span></label>
            <select className="form-control" value={form.to_location} onChange={e=>set('to_location',e.target.value)}>
              <option value="">— Select destination —</option>
              {LOCS.filter(l=>l!==form.from_location).map(l=><option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Quantity <span>*</span></label>
          <input className="form-control" type="number" min="1" placeholder="0" value={form.quantity} onChange={e=>set('quantity',e.target.value)}/>
        </div>
        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea className="form-control" rows={2} placeholder="Reason for transfer…" value={form.notes} onChange={e=>set('notes',e.target.value)}/>
        </div>
        {form.from_location && form.to_location && form.quantity && (
          <div className="alert alert-info" style={{marginBottom:12,display:'flex',alignItems:'center',gap:8}}>
            <strong>{form.from_location}</strong><ArrowRight size={14}/><strong>{form.to_location}</strong> — {form.quantity} units
          </div>
        )}
        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
          <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving||products.length===0}>
            {saving?<><div className="spinner" style={{width:14,height:14,borderWidth:2}}/>Processing…</>:'Confirm Transfer'}
          </button>
        </div>
      </Modal>
    </>
  );
}
