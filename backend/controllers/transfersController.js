const db = require('../db');
const getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`SELECT t.*, p.name as product_name, p.sku, p.unit FROM transfers t JOIN products p ON t.product_id = p.id ORDER BY t.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
const create = async (req, res) => {
  try {
    const { product_id, from_location, to_location, quantity, notes } = req.body;
    if (!product_id || !from_location || !to_location || !quantity) return res.status(400).json({ error: 'All fields required' });
    if (from_location === to_location) return res.status(400).json({ error: 'Locations must be different' });
    const qty = parseInt(quantity);
    const [products] = await db.execute('SELECT id, name, stock FROM products WHERE id = ?', [product_id]);
    if (!products.length) return res.status(404).json({ error: 'Product not found' });
    if (products[0].stock < qty) return res.status(400).json({ error: `Insufficient stock. Available: ${products[0].stock}` });
    const [result] = await db.execute('INSERT INTO transfers (product_id, from_location, to_location, quantity, notes, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [product_id, from_location, to_location, qty, notes||null, 'done', req.user?.id||null]);
    await db.execute('INSERT INTO activity_log (type, description, reference_id, user_id) VALUES (?, ?, ?, ?)', ['transfer', `Transfer: ${qty} ${products[0].name} from ${from_location} to ${to_location}`, result.insertId, req.user?.id||null]);
    const [transfer] = await db.execute(`SELECT t.*, p.name as product_name, p.sku, p.unit FROM transfers t JOIN products p ON t.product_id = p.id WHERE t.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: transfer[0], message: 'Transfer completed' });
  } catch (err) { res.status(500).json({ error: err.message }); }
};
module.exports = { getAll, create };
