import React, { useEffect, useState, useCallback } from 'react';
import { getAdjustments, createAdjustment, getProducts } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, EmptyState, LoadingPage, Pagination, DiffBadge, SummaryCard } from '../components/UI';
import { Plus } from 'lucide-react';

const PER = 10;
const REASONS = ['Physical count mismatch','Damaged goods','Theft / Loss','Expiry / Spoilage','Data entry error','Initial stock setup','Other'];
const emptyForm = { product_id:'', new_quantity:'', reason:'' };
function fmtDate(ts) { return new Date(ts).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}); }

export default function Adjustments() {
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
  const selectedProduct = products.find(p => String(p.id) === String(form.product_id));
  const previewDiff = selectedProduct && form.new_quantity !== ''
    ? parseInt(form.new_quantity) - selectedProduct.stock : null;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, pRes] = await Promise.all([getAdjustments(), getProducts()]);
      setItems(aRes.data.data || []);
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
    if (!form.product_id)     { setError('Please select a product.'); return; }
    if (form.new_quantity === '') { setError('Please enter the new quantity.'); return; }
    if (parseInt(form.new_quantity) < 0) { setError('Quantity cannot be negative.'); return; }
    if (!form.reason)         { setError('Please select a reason.'); return; }
    setSaving(true); setError('');
    try {
      const res = await createAdjustment({
        product_id: form.product_id,
        new_quantity: parseInt(form.new_quantity),
        reason: form.reason
      });
      setModal(false); setForm(emptyForm);
      setSuccess(res.data.message || 'Adjustment applied!');
      setTimeout(() => setSuccess(''), 4000);
      load();
    } catch (e) { setError(e.response?.data?.error || 'Failed to create adjustment.'); }
    setSaving(false);
  };

  const paged = items.slice((page-1)*PER, page*PER);
  const added   = items.filter(a=>a.difference>0).reduce((s,a)=>s+a.difference,0);
  const reduced = Math.abs(items.filter(a=>a.difference<0).reduce((s,a)=>s+a.difference,0));

  return (
    <>
      <Topbar title="Stock Adjustments"
        actions={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/> New Adjustment</button>} />

      <div className="page-content fade-in">
        {connError && <div className="alert alert-error" style={{marginBottom:16}}>⚠️ {connError}</div>}
        {success   && <div className="alert alert-success" style={{marginBottom:16}}>✅ {success}</div>}

        <div className="grid-3 mb-5">
          <SummaryCard label="Total Adjustments" value={items.length} color="var(--warning)" />
          <SummaryCard label="Stock Added"        value={added}        color="var(--success)" />
          <SummaryCard label="Stock Reduced"      value={reduced}      color="var(--danger)"  />
        </div>

        <div className="card">
          <div className="card-header" style={{marginBottom:0}}>
            <span className="card-title">Adjustment History</span>
            <span style={{fontSize:12.5,color:'var(--text-muted)'}}>{items.length} records</span>
          </div>
          <div className="table-wrap">
            {loading ? <LoadingPage/> : items.length===0
              ? <EmptyState icon="⚖️" title="No adjustments yet" subtitle="Fix stock discrepancies using inventory adjustments"
                  action={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/>New Adjustment</button>}/>
              : <>
                  <table>
                    <thead><tr><th>#</th><th>Product</th><th>Previous</th><th>New Stock</th><th>Change</th><th>Reason</th><th>Date</th></tr></thead>
                    <tbody>
                      {paged.map(a => (
                        <tr key={a.id}>
                          <td style={{color:'var(--text-muted)',fontSize:12}}>#{a.id}</td>
                          <td><div style={{fontWeight:600}}>{a.product_name}</div><div style={{fontSize:12,color:'var(--text-muted)'}}>{a.sku}</div></td>
                          <td style={{fontWeight:600}}>{a.previous_quantity} <span style={{fontSize:12,color:'var(--text-muted)'}}>{a.unit}</span></td>
                          <td style={{fontWeight:600}}>{a.new_quantity} <span style={{fontSize:12,color:'var(--text-muted)'}}>{a.unit}</span></td>
                          <td><DiffBadge diff={a.difference}/></td>
                          <td style={{fontSize:13}}><span style={{background:'var(--bg-hover)',padding:'2px 8px',borderRadius:6,fontSize:12}}>{a.reason||'—'}</span></td>
                          <td style={{fontSize:12,color:'var(--text-muted)'}}>{fmtDate(a.created_at)}</td>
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

      <Modal open={modal} onClose={()=>setModal(false)} title="New Stock Adjustment">
        <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
          Correct stock when the physical count does not match the recorded quantity.
        </p>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Product <span>*</span></label>
          {products.length===0
            ? <div className="alert alert-warning">⚠️ No products. <a href="/products" style={{color:'var(--accent)',fontWeight:600}}>Add products first.</a></div>
            : <select className="form-control" value={form.product_id} onChange={e=>set('product_id',e.target.value)}>
                <option value="">— Select a product —</option>
                {products.map(p=><option key={p.id} value={p.id}>{p.name} ({p.sku}) — Current: {p.stock} {p.unit}</option>)}
              </select>
          }
        </div>

        {selectedProduct && (
          <div style={{background:'var(--bg-hover)',borderRadius:8,padding:'9px 13px',marginBottom:14,fontSize:13,display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'var(--text-secondary)'}}>Current recorded stock:</span>
            <strong style={{color:'var(--accent)'}}>{selectedProduct.stock} {selectedProduct.unit}</strong>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Actual Physical Count <span>*</span></label>
          <input className="form-control" type="number" min="0" placeholder="Enter the quantity you physically counted"
            value={form.new_quantity} onChange={e=>set('new_quantity',e.target.value)}/>
          <div className="form-hint">Enter the real quantity you counted in the warehouse</div>
        </div>

        {previewDiff !== null && (
          <div className={`alert ${previewDiff===0?'alert-info':previewDiff>0?'alert-success':'alert-warning'}`} style={{marginBottom:14}}>
            {previewDiff===0 ? '✓ No change — counts match'
              : previewDiff>0 ? `↑ Stock will increase by ${previewDiff} ${selectedProduct?.unit}`
              : `↓ Stock will decrease by ${Math.abs(previewDiff)} ${selectedProduct?.unit}`}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Reason <span>*</span></label>
          <select className="form-control" value={form.reason} onChange={e=>set('reason',e.target.value)}>
            <option value="">— Select a reason —</option>
            {REASONS.map(r=><option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
          <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving||products.length===0}>
            {saving?<><div className="spinner" style={{width:14,height:14,borderWidth:2}}/>Saving…</>:'Apply Adjustment'}
          </button>
        </div>
      </Modal>
    </>
  );
}
