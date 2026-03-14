const db = require('../db');
const getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT r.*, p.name as product_name, p.sku, p.unit FROM receipts r JOIN products p ON r.product_id = p.id ORDER BY r.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
const create = async (req, res) => {
  try {
    const { product_id, supplier, quantity, unit_cost, notes } = req.body;
    if (!product_id || !quantity) return res.status(400).json({ error: 'Product and quantity required' });
    const qty = parseInt(quantity);
    const [products] = await db.execute('SELECT id, name FROM products WHERE id = ?', [product_id]);
    if (!products.length) return res.status(404).json({ error: 'Product not found' });
    const [result] = await db.execute('INSERT INTO receipts (product_id, supplier, quantity, unit_cost, notes, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [product_id, supplier||'Unknown', qty, parseFloat(unit_cost)||0, notes||null, 'done', req.user?.id||null]);
    await db.execute('UPDATE products SET stock = stock + ? WHERE id = ?', [qty, product_id]);
    await db.execute('INSERT INTO activity_log (type, description, reference_id, user_id) VALUES (?, ?, ?, ?)', ['receipt', `+${qty} ${products[0].name} received from ${supplier||'Unknown'}`, result.insertId, req.user?.id||null]);
    const [receipt] = await db.execute(`SELECT r.*, p.name as product_name, p.sku, p.unit FROM receipts r JOIN products p ON r.product_id = p.id WHERE r.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: receipt[0], message: `Stock increased by ${qty} units` });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
module.exports = { getAll, create };
