const db = require('../config/db');

/** GET /api/products */
async function getProducts(req, res) {
  try {
    const { search, category, min_price, max_price, sort, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ['p.is_active = 1'];
    let params = [];

    if (search) {
      where.push('(p.name LIKE ? OR p.description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category && category !== 'all') {
      where.push('c.name = ?');
      params.push(category);
    }
    if (min_price) { where.push('p.price >= ?'); params.push(parseInt(min_price)); }
    if (max_price) { where.push('p.price <= ?'); params.push(parseInt(max_price)); }

    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const orderMap = {
      'price_asc':  'p.price ASC',
      'price_desc': 'p.price DESC',
      'rating':     'p.rating DESC',
      'newest':     'p.created_at DESC',
      'default':    'p.id ASC',
    };
    const orderStr = orderMap[sort] || orderMap['default'];

    const sql = `
      SELECT p.*, c.name AS category, c.icon AS category_icon
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${whereStr}
      ORDER BY ${orderStr}
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), offset);

    const [products] = await db.query(sql, params);

    // total count
    const countSql = `
      SELECT COUNT(*) AS total
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ${whereStr}
    `;
    const [countRows] = await db.query(countSql, params.slice(0, -2));
    const total = countRows[0].total;

    res.json({
      success: true,
      data: products.map(p => ({
        ...p,
        specs: typeof p.specs === 'string' ? JSON.parse(p.specs) : p.specs,
      })),
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error('getProducts error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/products/:id */
async function getProduct(req, res) {
  try {
    const [rows] = await db.query(
      `SELECT p.*, c.name AS category, c.icon AS category_icon
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? AND p.is_active = 1`,
      [req.params.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });

    const p = rows[0];
    res.json({
      success: true,
      data: { ...p, specs: typeof p.specs === 'string' ? JSON.parse(p.specs) : p.specs },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** POST /api/products  [admin] */
async function createProduct(req, res) {
  try {
    const { name, category_id, price, original_price, image, rating, reviews, stock, badge, description, specs } = req.body;
    if (!name || !category_id || !price)
      return res.status(400).json({ success: false, message: 'name, category_id, price wajib diisi.' });

    const [result] = await db.query(
      `INSERT INTO products (name,category_id,price,original_price,image,rating,reviews,stock,badge,description,specs)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [name, category_id, price, original_price || null, image || null,
       rating || 0, reviews || 0, stock || 0, badge || null, description || null,
       specs ? JSON.stringify(specs) : null]
    );
    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', data: { id: result.insertId } });
  } catch (err) {
    console.error('createProduct error:', err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** PUT /api/products/:id  [admin] */
async function updateProduct(req, res) {
  try {
    const { name, category_id, price, original_price, image, rating, reviews, stock, badge, description, specs, is_active } = req.body;
    const [result] = await db.query(
      `UPDATE products SET name=?,category_id=?,price=?,original_price=?,image=?,
       rating=?,reviews=?,stock=?,badge=?,description=?,specs=?,is_active=?
       WHERE id=?`,
      [name, category_id, price, original_price || null, image || null,
       rating || 0, reviews || 0, stock || 0, badge || null, description || null,
       specs ? JSON.stringify(specs) : null, is_active !== undefined ? is_active : 1,
       req.params.id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    res.json({ success: true, message: 'Produk berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** DELETE /api/products/:id  [admin] */
async function deleteProduct(req, res) {
  try {
    const [result] = await db.query(
      'UPDATE products SET is_active = 0 WHERE id = ?',
      [req.params.id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/categories */
async function getCategories(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM categories ORDER BY name');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct, getCategories };
