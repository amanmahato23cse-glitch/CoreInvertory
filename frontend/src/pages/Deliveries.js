import React, { useEffect, useState, useCallback } from 'react';
import { getDeliveries, createDelivery, getProducts } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, EmptyState, LoadingPage, Pagination, SummaryCard } from '../components/UI';
import { Plus } from 'lucide-react';

const PER = 10;
const emptyForm = { product_id:'', customer:'', quantity:'', unit_price:'', notes:'' };
function fmtDate(ts) { return new Date(ts).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}); }

export default function Deliveries() {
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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, pRes] = await Promise.all([getDeliveries(), getProducts()]);
      setItems(dRes.data.data || []);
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
    if (!form.product_id)  { setError('Please select a product.'); return; }
    if (!form.quantity || parseInt(form.quantity) <= 0) { setError('Please enter a valid quantity.'); return; }
    if (selectedProduct && parseInt(form.quantity) > selectedProduct.stock) {
      setError(`Only ${selectedProduct.stock} ${selectedProduct.unit} available in stock.`); return;
    }
    setSaving(true); setError('');
    try {
      const res = await createDelivery({
        product_id: form.product_id, customer: form.customer || 'Unknown',
        quantity: parseInt(form.quantity), unit_price: parseFloat(form.unit_price) || 0, notes: form.notes || ''
      });
      setModal(false); setForm(emptyForm);
      setSuccess(res.data.message || 'Delivery created!');
      setTimeout(() => setSuccess(''), 4000);
      load();
    } catch (e) { setError(e.response?.data?.error || 'Failed to create delivery.'); }
    setSaving(false);
  };

  const paged = items.slice((page-1)*PER, page*PER);

  return (
    <>
      <Topbar title="Deliveries"
        actions={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/> New Delivery</button>} />

      <div className="page-content fade-in">
        {connError && <div className="alert alert-error" style={{marginBottom:16}}>⚠️ {connError}</div>}
        {success   && <div className="alert alert-success" style={{marginBottom:16}}>✅ {success}</div>}

        <div className="grid-3 mb-5">
          <SummaryCard label="Total Deliveries"  value={items.length}                                          color="var(--danger)" />
          <SummaryCard label="Units Dispatched"  value={items.reduce((s,d)=>s+d.quantity,0)}                  color="var(--accent)" />
          <SummaryCard label="Unique Customers"  value={new Set(items.map(d=>d.customer).filter(Boolean)).size} color="var(--success)" />
        </div>

        <div className="card">
          <div className="card-header" style={{marginBottom:0}}>
            <span className="card-title">All Deliveries</span>
            <span style={{fontSize:12.5,color:'var(--text-muted)'}}>{items.length} records</span>
          </div>
          <div className="table-wrap">
            {loading ? <LoadingPage/> : items.length===0
              ? <EmptyState icon="📤" title="No deliveries yet" subtitle="Record your first outgoing delivery"
                  action={<button className="btn btn-primary" onClick={openModal}><Plus size={15}/>New Delivery</button>}/>
              : <>
                  <table>
                    <thead><tr><th>#</th><th>Product</th><th>Customer</th><th>Qty</th><th>Unit Price</th><th>Revenue</th><th>Date</th></tr></thead>
                    <tbody>
                      {paged.map(d => (
                        <tr key={d.id}>
                          <td style={{color:'var(--text-muted)',fontSize:12}}>#{d.id}</td>
                          <td><div style={{fontWeight:600}}>{d.product_name}</div><div style={{fontSize:12,color:'var(--text-muted)'}}>{d.sku}</div></td>
                          <td style={{fontSize:13}}>{d.customer||'—'}</td>
                          <td><span style={{fontWeight:700,color:'var(--danger)'}}>-{d.quantity}</span> <span style={{fontSize:12,color:'var(--text-muted)'}}>{d.unit}</span></td>
                          <td style={{fontSize:13}}>{d.unit_price>0?`₹${Number(d.unit_price).toFixed(2)}`:'—'}</td>
                          <td style={{fontWeight:600}}>{d.unit_price>0?`₹${(d.unit_price*d.quantity).toFixed(2)}`:'—'}</td>
                          <td style={{fontSize:12,color:'var(--text-muted)'}}>{fmtDate(d.created_at)}</td>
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

      <Modal open={modal} onClose={()=>setModal(false)} title="New Delivery">
        <p style={{fontSize:13,color:'var(--text-secondary)',marginBottom:16}}>
          Record outgoing stock to a customer. Stock decreases automatically.
        </p>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Product <span>*</span></label>
          {products.length === 0
            ? <div className="alert alert-warning">⚠️ No products found. <a href="/products" style={{color:'var(--accent)',fontWeight:600}}>Add products first.</a></div>
            : <select className="form-control" value={form.product_id} onChange={e=>set('product_id',e.target.value)}>
                <option value="">— Select a product —</option>
                {products.map(p=>(
                  <option key={p.id} value={p.id} disabled={p.stock===0}>
                    {p.name} ({p.sku}) — Available: {p.stock} {p.unit}{p.stock===0?' [OUT OF STOCK]':''}
                  </option>
                ))}
              </select>
          }
        </div>

        {selectedProduct && (
          <div style={{background:'var(--bg-hover)',borderRadius:8,padding:'9px 13px',marginBottom:14,fontSize:13,display:'flex',justifyContent:'space-between'}}>
            <span style={{color:'var(--text-secondary)'}}>Available stock:</span>
            <strong style={{color:selectedProduct.stock>0?'var(--success)':'var(--danger)'}}>{selectedProduct.stock} {selectedProduct.unit}</strong>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Customer Name</label>
          <input className="form-control" placeholder="e.g. ABC Corporation" value={form.customer} onChange={e=>set('customer',e.target.value)}/>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Quantity <span>*</span></label>
            <input className="form-control" type="number" min="1" max={selectedProduct?.stock||undefined} placeholder="0" value={form.quantity} onChange={e=>set('quantity',e.target.value)}/>
          </div>
          <div className="form-group">
            <label className="form-label">Unit Price (₹)</label>
            <input className="form-control" type="number" min="0" step="0.01" placeholder="0.00" value={form.unit_price} onChange={e=>set('unit_price',e.target.value)}/>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Notes</label>
          <textarea className="form-control" rows={2} placeholder="Optional notes…" value={form.notes} onChange={e=>set('notes',e.target.value)}/>
        </div>
        {form.product_id && form.quantity && parseInt(form.quantity)>0 && (
          <div className="alert alert-warning" style={{marginBottom:12}}>
            ⚠ Stock for <strong>{selectedProduct?.name}</strong> will decrease by <strong>{form.quantity} {selectedProduct?.unit}</strong>
          </div>
        )}
        <div style={{display:'flex',gap:10,justifyContent:'flex-end',marginTop:8}}>
          <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={saving||products.length===0}>
            {saving?<><div className="spinner" style={{width:14,height:14,borderWidth:2}}/>Saving…</>:'Confirm Delivery'}
          </button>
        </div>
      </Modal>
    </>
  );
}
