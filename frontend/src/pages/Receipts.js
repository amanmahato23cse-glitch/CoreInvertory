import React, { useEffect, useState, useCallback } from 'react';
import { getReceipts, createReceipt, getProducts } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, EmptyState, LoadingPage, Pagination, SummaryCard } from '../components/UI';
import { Plus } from 'lucide-react';

const PER = 10;
function fmtDate(ts) { return new Date(ts).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}); }
function exportCSV(rows) {
  if (!rows.length) return;
  const h = ['ID','Product','SKU','Supplier','Quantity','Unit','Unit Cost','Total Value','Date'];
  const csv = [h,...rows.map(r=>[r.id,r.product_name,r.sku,r.supplier||'',r.quantity,r.unit,r.unit_cost||0,r.unit_cost>0?(r.unit_cost*r.quantity).toFixed(2):0,new Date(r.created_at).toLocaleDateString()])].map(r=>r.join(',')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='receipts.csv'; a.click();
}
const emptyForm = { product_id:'', supplier:'', quantity:'', unit_cost:'', notes:'' };

export default function Receipts() {
  const [items, setItems]         = useState([]);
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(false);
  const [form, setForm]           = useState(emptyForm);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [page, setPage]           = useState(1);
  const [connError, setConnError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const selectedProduct = products.find(p => String(p.id) === String(form.product_id));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, pRes] = await Promise.all([getReceipts(), getProducts()]);
      setItems(rRes.data.data || []);
      setProducts(pRes.data.data || []);
      setConnError('');
    } catch (e) {
      console.error('Load error:', e);
      setConnError('Cannot connect to backend. Make sure the backend server is running on port 5000.');
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openModal = () => {
    setModal(true); setError(''); setForm(emptyForm);
    getProducts().then(r => setProducts(r.data.data || [])).catch(() => setError('Could not load products. Is backend running on port 5000?'));
  };

  const submit = async () => {
    if (!form.product_id) { setError('Please select a product.'); return; }
    if (!form.quantity || parseInt(form.quantity) <= 0) { setError('Please enter a valid quantity greater than 0.'); return; }
    setSaving(true); setError('');
    try {
      const res = await createReceipt({ product_id: form.product_id, supplier: form.supplier||'Unknown', quantity: parseInt(form.quantity), unit_cost: parseFloat(form.unit_cost)||0, notes: form.notes||'' });
      setModal(false); setForm(emptyForm);
      setSuccess(res.data.message || 'Receipt created successfully!');
      setTimeout(() => setSuccess(''), 4000);
      load();
    } catch (e) { setError(e.response?.data?.error || 'Failed to create receipt.'); }
    setSaving(false);
  };

  const paged = items.slice((page-1)*PER, page*PER);

  return (
    <>
      <Topbar title="Receipts" onExport={() => exportCSV(items)}
        actions={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/> New Receipt</button>} />

      <div className="page-content fade-in">
        {connError && <div className="alert alert-error" style={{marginBottom:16}}>⚠️ {connError}</div>}
        {success   && <div className="alert alert-success" style={{marginBottom:16}}>✅ {success}</div>}

        <div className="grid-3 mb-5">
          <SummaryCard label="Total Receipts"   value={items.length}                                             color="var(--success)" />
          <SummaryCard label="Units Received"   value={items.reduce((s,r)=>s+r.quantity,0)}                     color="var(--accent)"  />
          <SummaryCard label="Unique Suppliers" value={new Set(items.map(r=>r.supplier).filter(Boolean)).size}   color="var(--warning)" />
        </div>

        <div className="card">
          <div className="card-header" style={{marginBottom:0}}>
            <span className="card-title">All Receipts</span>
            <span style={{fontSize:12.5,color:'var(--text-muted)'}}>{items.length} records</span>
          </div>
          <div className="table-wrap">
            {loading ? <LoadingPage/> : items.length===0
              ? <EmptyState icon="📥" title="No receipts yet" subtitle="Record your first incoming stock receipt"
                  action={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/> New Receipt</button>}/>
              : <>
                  <table>
                    <thead><tr><th>#</th><th>Product</th><th>Supplier</th><th>Qty</th><th>Unit Cost</th><th>Total Value</th><th>Date</th></tr></thead>
                    <tbody>
                      {paged.map(r => (
                        <tr key={r.id}>
                          <td style={{color:'var(--text-muted)',fontSize:12}}>#{r.id}</td>
                          <td><div style={{fontWeight:600}}>{r.product_name}</div><div style={{fontSize:12,color:'var(--text-muted)'}}>{r.sku}</div></td>
                          <td style={{fontSize:13}}>{r.supplier||'—'}</td>
                          <td><span style={{fontWeight:700,color:'var(--success)'}}>+{r.quantity}</span> <span style={{fontSize:12,color:'var(--text-muted)'}}>{r.unit}</span></td>
                          <td style={{fontSize:13}}>{r.unit_cost>0?`₹${Number(r.unit_cost).toFixed(2)}`:'—'}</td>
                          <td style={{fontWeight:600}}>{r.unit_cost>0?`₹${(r.unit_cost*r.quantity).toFixed(2)}`:'—'}</td>
                          <td style={{fontSize:12,color:'var(--text-muted)'}}>{fmtDate(r.created_at)}</td>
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

      <Modal open={modal} onClose={()=>setModal(false)} title="New Receipt">
        <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
          Record incoming stock from a supplier. Stock increases automatically after confirmation.
        </p>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Product <span>*</span></label>
          {products.length === 0
            ? <div className="alert alert-warning">
                ⚠️ No products found. <a href="/products" style={{color:'var(--accent)',fontWeight:600}}>Add products first</a> before creating a receipt.
              </div>
            : <select className="form-control" value={form.product_id} onChange={e=>set('product_id',e.target.value)}>
                <option value="">— Select a product —</option>
                {products.map(p=>(
                  <option key={p.id} value={p.id}>{p.name} ({p.sku}) — Stock: {p.stock} {p.unit}</option>
                ))}
              </select>
          }
        </div>

        {selectedProduct && (
          <div style={{background:'var(--bg-hover)',borderRadius:8,padding:'9px 13px',marginBottom:14,fontSize:13,display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'var(--text-secondary)'}}>Current stock:</span>
            <strong style={{color:'var(--accent)'}}>{selectedProduct.stock} {selectedProduct.unit}</strong>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Supplier Name</label>
          <input className="form-control" placeholder="e.g. Steel Corp Ltd" value={form.supplier} onChange={e=>set('supplier',e.target.value)}/>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Quantity Received <span>*</span></label>
            <input className="form-control" type="number" min="1" placeholder="0" value={form.quantity} onChange={e=>set('quantity',e.target.value)}/>
          </div>
          <div className="form-group">
            <label className="form-label">Unit Cost (₹)</label>
            <input className="form-control" type="number" min="0" step="0.01" placeholder="0.00" value={form.unit_cost} onChange={e=>set('unit_cost',e.target.value)}/>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea className="form-control" rows={2} placeholder="Optional notes…" value={form.notes} onChange={e=>set('notes',e.target.value)}/>
        </div>

        {form.product_id && form.quantity && parseInt(form.quantity)>0 && (
          <div className="alert alert-success" style={{marginBottom:12}}>
            ✓ Stock for <strong>{selectedProduct?.name}</strong> will increase by <strong>{form.quantity} {selectedProduct?.unit}</strong>
          </div>
        )}

        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
          <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving||products.length===0}>
            {saving?<><div className="spinner" style={{width:14,height:14,borderWidth:2}}/>Saving…</>:'Confirm Receipt'}
          </button>
        </div>
      </Modal>
    </>
  );
}
