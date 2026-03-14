import React, { useEffect, useState, useRef, useCallback } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct, getCategories } from '../services/api';
import Topbar from '../components/Topbar';
import { Modal, Confirm, StockBadge, StockBar, EmptyState, LoadingPage, Pagination } from '../components/UI';
import { Plus, Edit2, Trash2, ImageIcon, RefreshCw } from 'lucide-react';

const UNITS = ['pcs','kg','ltr','meter','box','ream','set','pair','ton','sheet'];
const PER_PAGE = 8;
const empty = { name:'', sku:'', category:'', unit:'pcs', stock:'', min_stock:'10', description:'' };

function exportCSV(products) {
  const rows = [['Name','SKU','Category','Unit','Stock','Min Stock','Status']];
  products.forEach(p => {
    const status = p.stock === 0 ? 'Out of Stock' : p.stock <= p.min_stock ? 'Low Stock' : 'In Stock';
    rows.push([p.name, p.sku, p.category||'', p.unit, p.stock, p.min_stock, status]);
  });
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'products.csv'; a.click();
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(empty);
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileRef = useRef();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([getProducts({ search, category: filterCat }), getCategories()]);
      setProducts(pRes.data.data);
      setCategories(cRes.data.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [search, filterCat]);

  useEffect(() => { load(); setPage(1); }, [load]);

  const openAdd = () => { setEditItem(null); setForm(empty); setImgFile(null); setImgPreview(null); setError(''); setModal(true); };
  const openEdit = p => {
    setEditItem(p); setForm({ name: p.name, sku: p.sku, category: p.category||'', unit: p.unit||'pcs', stock: p.stock, min_stock: p.min_stock, description: p.description||'' });
    setImgFile(null); setImgPreview(p.image_url ? `http://localhost:5000${p.image_url}` : null); setError(''); setModal(true);
  };

  const handleImg = e => {
    const file = e.target.files[0]; if (!file) return;
    setImgFile(file); setImgPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.sku.trim()) { setError('Name and SKU are required.'); return; }
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      if (imgFile) fd.append('image', imgFile);
      if (editItem) await updateProduct(editItem.id, fd);
      else await createProduct(fd);
      setModal(false); load();
    } catch (e) { setError(e.response?.data?.error || 'Something went wrong.'); }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try { await deleteProduct(deleteTarget.id); setDeleteTarget(null); load(); }
    catch (e) { alert(e.response?.data?.error || 'Delete failed'); }
  };

  // Paginate
  const paged = products.slice((page-1)*PER_PAGE, page*PER_PAGE);

  return (
    <>
      <Topbar title="Products" searchValue={search} onSearch={v => { setSearch(v); setPage(1); }}
        onExport={() => exportCSV(products)}
        actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Product</button>} />

      <div className="page-content fade-in">
        {/* Filters row */}
        <div style={{ display:'flex', gap:10, marginBottom:16, alignItems:'center', flexWrap:'wrap' }}>
          <select className="form-control" style={{ width:'auto', minWidth:160 }} value={filterCat} onChange={e=>{setFilterCat(e.target.value);setPage(1);}}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <button className="icon-btn" onClick={load} title="Refresh"><RefreshCw size={15}/></button>
          <span style={{ marginLeft:'auto', fontSize:12.5, color:'var(--text-muted)' }}>{products.length} product{products.length!==1?'s':''}</span>
        </div>

        <div className="card">
          <div className="table-wrap">
            {loading ? <LoadingPage /> : products.length === 0
              ? <EmptyState icon="📦" title="No products found" subtitle="Add your first product to get started"
                  action={<button className="btn btn-primary" onClick={openAdd}><Plus size={15}/>Add Product</button>} />
              : <>
                  <table>
                    <thead><tr>
                      <th>Product</th><th>SKU</th><th>Category</th><th>Unit</th>
                      <th>Stock</th><th>Status</th><th>Actions</th>
                    </tr></thead>
                    <tbody>
                      {paged.map(p => (
                        <tr key={p.id}>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                              {p.image_url
                                ? <img src={`http://localhost:5000${p.image_url}`} alt={p.name} className="prod-img" />
                                : <div className="prod-img-placeholder">{p.name[0]}</div>
                              }
                              <div>
                                <div style={{ fontWeight:600, fontSize:13.5 }}>{p.name}</div>
                                {p.description && <div style={{ fontSize:12, color:'var(--text-muted)' }}>{p.description.slice(0,45)}{p.description.length>45?'…':''}</div>}
                              </div>
                            </div>
                          </td>
                          <td><code style={{ fontSize:12, background:'var(--bg-hover)', padding:'2px 8px', borderRadius:6, color:'var(--accent)' }}>{p.sku}</code></td>
                          <td style={{ fontSize:13 }}>{p.category || <span className="text-muted">—</span>}</td>
                          <td style={{ fontSize:13 }}>{p.unit}</td>
                          <td><StockBar stock={p.stock} minStock={p.min_stock} /></td>
                          <td><StockBadge stock={p.stock} minStock={p.min_stock} /></td>
                          <td>
                            <div style={{ display:'flex', gap:6 }}>
                              <button className="icon-btn" onClick={()=>openEdit(p)}><Edit2 size={14}/></button>
                              <button className="icon-btn" onClick={()=>setDeleteTarget(p)} style={{ color:'var(--danger)' }}><Trash2 size={14}/></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination page={page} total={products.length} perPage={PER_PAGE} onChange={setPage} />
                </>
            }
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modal} onClose={()=>setModal(false)} title={editItem ? 'Edit Product' : 'Add New Product'}>
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Product Image</label>
          <div className={`img-upload ${imgPreview?'filled':''}`} onClick={()=>fileRef.current.click()}>
            {imgPreview
              ? <img src={imgPreview} alt="preview" />
              : <><ImageIcon size={30} color="var(--text-muted)" style={{ margin:'0 auto 8px' }} /><div style={{ fontSize:13, color:'var(--text-muted)' }}>Click to upload image</div><div style={{ fontSize:11, color:'var(--text-muted)', marginTop:3 }}>PNG, JPG, WebP — max 5MB</div></>
            }
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handleImg} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Product Name <span>*</span></label>
            <input className="form-control" placeholder="e.g. Steel Rods" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">SKU / Code <span>*</span></label>
            <input className="form-control" placeholder="e.g. STL-001" value={form.sku} onChange={e=>setForm(f=>({...f,sku:e.target.value}))} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Category</label>
            <input className="form-control" placeholder="e.g. Raw Materials" value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} list="cats" />
            <datalist id="cats">{categories.map(c=><option key={c} value={c}/>)}</datalist>
          </div>
          <div className="form-group">
            <label className="form-label">Unit of Measure</label>
            <select className="form-control" value={form.unit} onChange={e=>setForm(f=>({...f,unit:e.target.value}))}>
              {UNITS.map(u=><option key={u}>{u}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          {!editItem && (
            <div className="form-group">
              <label className="form-label">Initial Stock</label>
              <input className="form-control" type="number" min="0" placeholder="0" value={form.stock} onChange={e=>setForm(f=>({...f,stock:e.target.value}))} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Low Stock Alert At</label>
            <input className="form-control" type="number" min="0" placeholder="10" value={form.min_stock} onChange={e=>setForm(f=>({...f,min_stock:e.target.value}))} />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-control" rows={2} placeholder="Optional product description…" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} />
        </div>

        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:8 }}>
          <button className="btn btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <><div className="spinner" style={{ width:14, height:14, borderWidth:2 }}/>Saving…</> : (editItem?'Update Product':'Create Product')}
          </button>
        </div>
      </Modal>

      <Confirm open={!!deleteTarget} onClose={()=>setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Product" danger
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`} />
    </>
  );
}
