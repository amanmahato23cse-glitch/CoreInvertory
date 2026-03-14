import React, { useEffect, useState } from 'react';
import { getReceipts, getDeliveries, getTransfers, getAdjustments } from '../services/api';
import Topbar from '../components/Topbar';
import { ActivityIcon, LoadingPage, EmptyState, Pagination } from '../components/UI';

const PER = 15;

function fmtDate(ts) {
  return new Date(ts).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
}

function exportCSV(rows) {
  const h = ['Type','Description','Product','Quantity','Date'];
  const csv = [h, ...rows.map(r=>[r.type,r.description,r.product||'',r.qty||'',new Date(r.date).toLocaleDateString()])].map(r=>r.join(',')).join('\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='move-history.csv'; a.click();
}

const TYPE_COLORS = {
  receipt:    'var(--success)',
  delivery:   'var(--danger)',
  transfer:   'var(--info)',
  adjustment: 'var(--warning)',
};

export default function History() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [r, d, t, a] = await Promise.all([getReceipts(), getDeliveries(), getTransfers(), getAdjustments()]);
        const all = [
          ...r.data.data.map(x => ({
            id: `R${x.id}`, type: 'receipt',
            description: `Received ${x.quantity} ${x.unit} of ${x.product_name} from ${x.supplier||'Unknown'}`,
            product: x.product_name, qty: `+${x.quantity}`, date: x.created_at,
            detail: `Supplier: ${x.supplier||'—'} | Cost: ${x.unit_cost>0?`₹${x.unit_cost}`:'—'}`
          })),
          ...d.data.data.map(x => ({
            id: `D${x.id}`, type: 'delivery',
            description: `Delivered ${x.quantity} ${x.unit} of ${x.product_name} to ${x.customer||'Unknown'}`,
            product: x.product_name, qty: `-${x.quantity}`, date: x.created_at,
            detail: `Customer: ${x.customer||'—'} | Price: ${x.unit_price>0?`₹${x.unit_price}`:'—'}`
          })),
          ...t.data.data.map(x => ({
            id: `T${x.id}`, type: 'transfer',
            description: `Transferred ${x.quantity} ${x.unit} of ${x.product_name} → ${x.to_location}`,
            product: x.product_name, qty: `${x.quantity}`, date: x.created_at,
            detail: `From: ${x.from_location} → To: ${x.to_location}`
          })),
          ...a.data.data.map(x => ({
            id: `A${x.id}`, type: 'adjustment',
            description: `Adjusted ${x.product_name}: ${x.previous_quantity} → ${x.new_quantity}`,
            product: x.product_name, qty: `${x.difference>=0?'+':''}${x.difference}`, date: x.created_at,
            detail: `Reason: ${x.reason||'Manual adjustment'}`
          })),
        ];
        all.sort((a, b) => new Date(b.date) - new Date(a.date));
        setEntries(all);
      } catch(e) { console.error(e); }
      setLoading(false);
    })();
  }, []);

  const filtered = filter === 'all' ? entries : entries.filter(e => e.type === filter);
  const paged = filtered.slice((page-1)*PER, page*PER);

  const counts = {
    all: entries.length,
    receipt: entries.filter(e=>e.type==='receipt').length,
    delivery: entries.filter(e=>e.type==='delivery').length,
    transfer: entries.filter(e=>e.type==='transfer').length,
    adjustment: entries.filter(e=>e.type==='adjustment').length,
  };

  return (<>
    <Topbar title="Move History" onExport={() => exportCSV(filtered)} />
    <div className="page-content fade-in">

      {/* Filter Tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
        {[
          { key:'all',        label:'All Movements' },
          { key:'receipt',    label:'📥 Receipts' },
          { key:'delivery',   label:'📤 Deliveries' },
          { key:'transfer',   label:'🔄 Transfers' },
          { key:'adjustment', label:'⚖️ Adjustments' },
        ].map(f => (
          <button key={f.key}
            onClick={() => { setFilter(f.key); setPage(1); }}
            style={{
              padding:'7px 16px', borderRadius:8, fontSize:13, fontWeight:600, cursor:'pointer',
              border:`2px solid ${filter===f.key?'var(--accent)':'var(--border)'}`,
              background: filter===f.key?'var(--accent-light)':'var(--bg-card)',
              color: filter===f.key?'var(--accent)':'var(--text-secondary)',
              transition:'all 0.15s',
            }}>
            {f.label} <span style={{ opacity:0.6, fontWeight:400, marginLeft:4 }}>({counts[f.key]})</span>
          </button>
        ))}
      </div>

      {/* Timeline */}
      <div className="card">
        {loading ? <LoadingPage/> : filtered.length === 0
          ? <EmptyState icon="📜" title="No history yet" subtitle="All stock movements will appear here"/>
          : <>
              <div style={{ padding:'4px 0' }}>
                {paged.map((e, i) => (
                  <div key={e.id} style={{
                    display:'flex', gap:16, padding:'14px 20px',
                    borderBottom: i < paged.length-1 ? '1px solid var(--border)' : 'none',
                    transition:'background 0.12s',
                  }}
                    onMouseEnter={ev=>ev.currentTarget.style.background='var(--bg-hover)'}
                    onMouseLeave={ev=>ev.currentTarget.style.background=''}
                  >
                    <ActivityIcon type={e.type} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:12 }}>
                        <div>
                          <div style={{ fontWeight:600, fontSize:13.5 }}>{e.description}</div>
                          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:3 }}>{e.detail}</div>
                        </div>
                        <div style={{ textAlign:'right', flexShrink:0 }}>
                          <div style={{
                            fontFamily:'Space Grotesk, sans-serif',
                            fontSize:15, fontWeight:700,
                            color: TYPE_COLORS[e.type]
                          }}>{e.qty}</div>
                          <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{fmtDate(e.date)}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination page={page} total={filtered.length} perPage={PER} onChange={setPage}/>
            </>
        }
      </div>
    </div>
  </>);
}
