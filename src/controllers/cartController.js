const db = require('../config/db');

/** GET /api/cart */
async function getCart(req, res) {
  try {
    const [items] = await db.query(
      `SELECT c.id, c.quantity, c.product_id,
              p.name, p.price, p.original_price, p.image, p.stock, p.badge
       FROM carts c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? AND p.is_active = 1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const count = items.reduce((sum, i) => sum + i.quantity, 0);

    res.json({ success: true, data: { items, total, count } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** POST /api/cart */
async function addToCart(req, res) {
  try {
    const { product_id, quantity = 1 } = req.body;
    if (!product_id)
      return res.status(400).json({ success: false, message: 'product_id wajib diisi.' });

    // cek stok
    const [prod] = await db.query('SELECT id, stock FROM products WHERE id = ? AND is_active = 1', [product_id]);
    if (prod.length === 0)
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    if (prod[0].stock < quantity)
      return res.status(400).json({ success: false, message: 'Stok tidak cukup.' });

    await db.query(
      `INSERT INTO carts (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [req.user.id, product_id, quantity]
    );
    res.json({ success: true, message: 'Produk ditambahkan ke keranjang.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** PUT /api/cart/:id */
async function updateCart(req, res) {
  try {
    const { quantity } = req.body;
    if (!quantity || quantity < 1)
      return res.status(400).json({ success: false, message: 'Quantity minimal 1.' });

    const [result] = await db.query(
      'UPDATE carts SET quantity = ? WHERE id = ? AND user_id = ?',
      [quantity, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Item cart tidak ditemukan.' });
    res.json({ success: true, message: 'Quantity diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** DELETE /api/cart/:id */
async function removeFromCart(req, res) {
  try {
    const [result] = await db.query(
      'DELETE FROM carts WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Item cart tidak ditemukan.' });
    res.json({ success: true, message: 'Item dihapus dari keranjang.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** DELETE /api/cart  (clear all) */
async function clearCart(req, res) {
  try {
    await db.query('DELETE FROM carts WHERE user_id = ?', [req.user.id]);
    res.json({ success: true, message: 'Keranjang dikosongkan.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { getCart, addToCart, updateCart, removeFromCart, clearCart };
