const db = require('../db');
const getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT d.*, p.name as product_name, p.sku, p.unit FROM deliveries d JOIN products p ON d.product_id = p.id ORDER BY d.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
const create = async (req, res) => {
  try {
    const { product_id, customer, quantity, unit_price, notes } = req.body;
    if (!product_id || !quantity) return res.status(400).json({ error: 'Product and quantity required' });
    const qty = parseInt(quantity);
    const [products] = await db.execute('SELECT id, name, stock FROM products WHERE id = ?', [product_id]);
    if (!products.length) return res.status(404).json({ error: 'Product not found' });
    if (products[0].stock < qty) return res.status(400).json({ error: `Insufficient stock. Available: ${products[0].stock}` });
    const [result] = await db.execute('INSERT INTO deliveries (product_id, customer, quantity, unit_price, notes, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [product_id, customer||'Unknown', qty, parseFloat(unit_price)||0, notes||null, 'done', req.user?.id||null]);
    await db.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, product_id]);
    await db.execute('INSERT INTO activity_log (type, description, reference_id, user_id) VALUES (?, ?, ?, ?)', ['delivery', `-${qty} ${products[0].name} delivered to ${customer||'Unknown'}`, result.insertId, req.user?.id||null]);
    const [delivery] = await db.execute(`SELECT d.*, p.name as product_name, p.sku, p.unit FROM deliveries d JOIN products p ON d.product_id = p.id WHERE d.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: delivery[0], message: `Stock decreased by ${qty} units` });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
module.exports = { getAll, create };
