const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.execute('SELECT * FROM warehouses ORDER BY name');
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.post('/', auth, async (req, res) => {
  try {
    const { name, location, capacity } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const [result] = await db.execute('INSERT INTO warehouses (name, location, capacity) VALUES (?, ?, ?)', [name, location || '', parseInt(capacity) || 1000]);
    const [wh] = await db.execute('SELECT * FROM warehouses WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: wh[0], message: 'Warehouse created' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
router.delete('/:id', auth, async (req, res) => {
  try {
    await db.execute('DELETE FROM warehouses WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Warehouse deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});
module.exports = router;
