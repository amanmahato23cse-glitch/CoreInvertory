const db = require('../db');

const getStats = async (req, res) => {
  try {
    const [[{ total_products }]] = await db.execute('SELECT COUNT(*) as total_products FROM products');
    const [[{ low_stock }]] = await db.execute('SELECT COUNT(*) as low_stock FROM products WHERE stock <= min_stock AND stock > 0');
    const [[{ out_of_stock }]] = await db.execute('SELECT COUNT(*) as out_of_stock FROM products WHERE stock = 0');
    const [[{ total_receipts }]] = await db.execute('SELECT COUNT(*) as total_receipts FROM receipts');
    const [[{ total_deliveries }]] = await db.execute('SELECT COUNT(*) as total_deliveries FROM deliveries');
    const [[{ total_transfers }]] = await db.execute('SELECT COUNT(*) as total_transfers FROM transfers');
    const [[{ total_stock }]] = await db.execute('SELECT COALESCE(SUM(stock),0) as total_stock FROM products');
    const [[{ total_users }]] = await db.execute('SELECT COUNT(*) as total_users FROM users');

    const [categoryData] = await db.execute(`
      SELECT category, COUNT(*) as count, SUM(stock) as total_stock
      FROM products WHERE category IS NOT NULL
      GROUP BY category ORDER BY total_stock DESC
    `);

    const [topProducts] = await db.execute(`
      SELECT name, sku, stock, min_stock, category FROM products ORDER BY stock DESC LIMIT 6
    `);

    const [lowStockProducts] = await db.execute(`
      SELECT name, sku, stock, min_stock, category FROM products WHERE stock <= min_stock ORDER BY stock ASC LIMIT 5
    `);

    const [recentActivity] = await db.execute(`
      SELECT al.*, u.name as user_name FROM activity_log al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.created_at DESC LIMIT 10
    `);

    const [receiptsByDay] = await db.execute(`
      SELECT DATE(created_at) as date, SUM(quantity) as total
      FROM receipts WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at) ORDER BY date ASC
    `);

    const [deliveriesByDay] = await db.execute(`
      SELECT DATE(created_at) as date, SUM(quantity) as total
      FROM deliveries WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at) ORDER BY date ASC
    `);

    const [warehouseStats] = await db.execute('SELECT * FROM warehouses');

    res.json({
      success: true,
      data: {
        kpis: { total_products, low_stock, out_of_stock, total_receipts, total_deliveries, total_transfers, total_stock, total_users },
        categoryData, topProducts, lowStockProducts, recentActivity, warehouseStats,
        charts: { receiptsByDay, deliveriesByDay }
      }
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
};

module.exports = { getStats };
