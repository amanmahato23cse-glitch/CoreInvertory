const db = require('../db');
const getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT a.*, p.name as product_name, p.sku, p.unit FROM adjustments a JOIN products p ON a.product_id = p.id ORDER BY a.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
const create = async (req, res) => {
  try {
    const { product_id, new_quantity, reason } = req.body;
    if (!product_id || new_quantity === undefined || new_quantity === '') return res.status(400).json({ error: 'Product and quantity required' });
    const newQty = parseInt(new_quantity);
    if (newQty < 0) return res.status(400).json({ error: 'Quantity cannot be negative' });
    const [products] = await db.execute('SELECT id, name, stock FROM products WHERE id = ?', [product_id]);
    if (!products.length) return res.status(404).json({ error: 'Product not found' });
    const previousQty = products[0].stock;
    const difference = newQty - previousQty;
    const [result] = await db.execute('INSERT INTO adjustments (product_id, previous_quantity, new_quantity, difference, reason, created_by) VALUES (?, ?, ?, ?, ?, ?)', [product_id, previousQty, newQty, difference, reason||'Manual', req.user?.id||null]);
    await db.execute('UPDATE products SET stock = ? WHERE id = ?', [newQty, product_id]);
    await db.execute('INSERT INTO activity_log (type, description, reference_id, user_id) VALUES (?, ?, ?, ?)', ['adjustment', `Adjustment for ${products[0].name}: ${difference>=0?'+':''}${difference}`, result.insertId, req.user?.id||null]);
    const [adj] = await db.execute(`SELECT a.*, p.name as product_name, p.sku, p.unit FROM adjustments a JOIN products p ON a.product_id = p.id WHERE a.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: adj[0], message: `Stock adjusted from ${previousQty} to ${newQty}` });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
module.exports = { getAll, create };
