const db = require('../db');

const getAll = async (req, res) => {
  try {
    const { search, category } = req.query;
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    if (search) {
      query += ' AND (name LIKE ? OR sku LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    query += ' ORDER BY created_at DESC';
    const [rows] = await db.execute(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Products getAll error:', err);
    res.status(500).json({ error: err.message });
  }
};

const getById = async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { name, sku, category, unit, stock, min_stock, description } = req.body;
    if (!name || !sku) return res.status(400).json({ error: 'Name and SKU are required' });
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await db.execute(
      'INSERT INTO products (name, sku, category, unit, stock, min_stock, image_url, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, sku, category || null, unit || 'pcs', parseInt(stock) || 0, parseInt(min_stock) || 10, image_url, description || null]
    );
    await db.execute(
      'INSERT INTO activity_log (type, description, reference_id, user_id) VALUES (?, ?, ?, ?)',
      ['product', `New product added: ${name} (SKU: ${sku})`, result.insertId, req.user?.id || null]
    );
    const [newP] = await db.execute('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: newP[0], message: 'Product created successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'SKU already exists. Please use a different SKU.' });
    res.status(500).json({ error: err.message });
  }
};

const update = async (req, res) => {
  try {
    const { name, sku, category, unit, min_stock, description } = req.body;
    const [existing] = await db.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ error: 'Product not found' });
    const image_url = req.file ? `/uploads/${req.file.filename}` : existing[0].image_url;
    await db.execute(
      'UPDATE products SET name=?, sku=?, category=?, unit=?, min_stock=?, image_url=?, description=? WHERE id=?',
      [
        name || existing[0].name,
        sku  || existing[0].sku,
        category !== undefined ? category : existing[0].category,
        unit || existing[0].unit,
        parseInt(min_stock) || existing[0].min_stock,
        image_url,
        description !== undefined ? description : existing[0].description,
        req.params.id
      ]
    );
    const [updated] = await db.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0], message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const remove = async (req, res) => {
  try {
    const [existing] = await db.execute('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ error: 'Product not found' });
    await db.execute('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category');
    res.json({ success: true, data: rows.map(r => r.category) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAll, getById, create, update, remove, getCategories };
