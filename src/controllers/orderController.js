const db    = require('../config/db');
const axios = require('axios');

/** Generate TX ID: TS-YYYYMMDD-XXXXXX */
function generateTxId() {
  const now    = new Date();
  const date   = now.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TS-${date}-${random}`;
}

/** Format Rupiah */
function formatRupiah(n) {
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

/** Kirim notif WhatsApp via Fonnte */
async function sendWANotif(order, items) {
  try {
    const itemList = items.map(i => `  • ${i.name} x${i.quantity} = ${formatRupiah(i.price * i.quantity)}`).join('\n');

    const message = `🛒 *ORDERAN MASUK - TechStore*\n\n` +
      `📋 *ID Transaksi:* ${order.tx_id}\n` +
      `👤 *Pelanggan:* ${order.ship_name}\n` +
      `📞 *HP:* ${order.ship_phone}\n` +
      `📍 *Alamat:* ${order.ship_address}, ${order.ship_city} ${order.ship_postal}\n\n` +
      `🛍️ *Produk:*\n${itemList}\n\n` +
      `💰 *Total:* ${formatRupiah(order.total)}\n` +
      `💳 *Pembayaran:* ${order.payment_method}\n` +
      `📅 *Waktu:* ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}\n\n` +
      `_Segera konfirmasi pesanan ini!_`;

    if (process.env.FONNTE_TOKEN && process.env.FONNTE_TOKEN !== 'your_fonnte_token_here') {
      await axios.post('https://api.fonnte.com/send', {
        target:  process.env.WA_OWNER_NUMBER,
        message,
      }, {
        headers: { Authorization: process.env.FONNTE_TOKEN },
        timeout: 8000,
      });
      console.log('✅ WA notif sent to', process.env.WA_OWNER_NUMBER);
    } else {
      // Fallback: log ke console jika token belum diset
      console.log('📱 WA Notif (Fonnte token not set):');
      console.log(message);
    }
  } catch (err) {
    console.error('WA notif error:', err.message);
    // Jangan gagalkan checkout hanya karena WA gagal
  }
}

/** POST /api/checkout */
async function checkout(req, res) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { name, phone, address, city, postal, payment = 'Transfer Bank', notes } = req.body;
    if (!name || !phone || !address || !city || !postal)
      return res.status(400).json({ success: false, message: 'Semua field pengiriman wajib diisi.' });

    // Ambil cart user
    const [cartItems] = await conn.query(
      `SELECT c.quantity, c.product_id, p.name, p.price, p.stock, p.image
       FROM carts c JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? AND p.is_active = 1`,
      [req.user.id]
    );

    if (cartItems.length === 0)
      return res.status(400).json({ success: false, message: 'Keranjang kosong.' });

    // Validasi stok semua item
    for (const item of cartItems) {
      if (item.stock < item.quantity) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Stok ${item.name} tidak cukup. Tersisa ${item.stock} item.`,
        });
      }
    }

    const total = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const txId  = generateTxId();

    // Insert order
    const [orderResult] = await conn.query(
      `INSERT INTO orders (tx_id,user_id,total,payment_method,ship_name,ship_phone,ship_address,ship_city,ship_postal,notes)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [txId, req.user.id, total, payment, name, phone, address, city, postal, notes || null]
    );
    const orderId = orderResult.insertId;

    // Insert order items + kurangi stok
    for (const item of cartItems) {
      await conn.query(
        'INSERT INTO order_items (order_id,product_id,name,price,quantity,image) VALUES (?,?,?,?,?,?)',
        [orderId, item.product_id, item.name, item.price, item.quantity, item.image]
      );
      await conn.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    // Kosongkan cart
    await conn.query('DELETE FROM carts WHERE user_id = ?', [req.user.id]);

    await conn.commitTransaction();

    // Kirim notif WA (async, tidak blocking)
    const orderData = { tx_id: txId, ship_name: name, ship_phone: phone, ship_address: address, ship_city: city, ship_postal: postal, total, payment_method: payment };
    sendWANotif(orderData, cartItems);

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat!',
      data: { txId, orderId, total },
    });
  } catch (err) {
    await conn.rollback();
    console.error('checkout error:', err);
    res.status(500).json({ success: false, message: 'Server error saat checkout.' });
  } finally {
    conn.release();
  }
}

/** GET /api/orders  (user punya sendiri) */
async function getOrders(req, res) {
  try {
    const [orders] = await db.query(
      `SELECT o.*, COUNT(oi.id) AS item_count
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/orders/:id */
async function getOrder(req, res) {
  try {
    const [orders] = await db.query(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (orders.length === 0)
      return res.status(404).json({ success: false, message: 'Order tidak ditemukan.' });

    const [items] = await db.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [req.params.id]
    );

    res.json({ success: true, data: { ...orders[0], items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/admin/orders  [admin] */
async function adminGetOrders(req, res) {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let where = [], params = [];
    if (status) { where.push('o.status = ?'); params.push(status); }
    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [orders] = await db.query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email,
              COUNT(oi.id) AS item_count
       FROM orders o
       JOIN users u ON u.id = o.user_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${whereStr}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(DISTINCT o.id) AS total FROM orders o ${whereStr}`,
      params
    );

    res.json({
      success: true,
      data: orders,
      pagination: { total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/admin/orders/:id  [admin] */
async function adminGetOrder(req, res) {
  try {
    const [orders] = await db.query(
      `SELECT o.*, u.name AS user_name, u.email AS user_email
       FROM orders o JOIN users u ON u.id = o.user_id
       WHERE o.id = ?`,
      [req.params.id]
    );
    if (orders.length === 0)
      return res.status(404).json({ success: false, message: 'Order tidak ditemukan.' });

    const [items] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    res.json({ success: true, data: { ...orders[0], items } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** PATCH /api/admin/orders/:id/status  [admin] */
async function updateOrderStatus(req, res) {
  try {
    const { status } = req.body;
    const valid = ['Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
    if (!valid.includes(status))
      return res.status(400).json({ success: false, message: 'Status tidak valid.' });

    const [result] = await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'Order tidak ditemukan.' });
    res.json({ success: true, message: 'Status order diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/** GET /api/admin/stats  [admin] */
async function adminStats(req, res) {
  try {
    const [[{ totalRevenue }]] = await db.query(
      "SELECT COALESCE(SUM(total),0) AS totalRevenue FROM orders WHERE status != 'Dibatalkan'"
    );
    const [[{ totalOrders }]]  = await db.query('SELECT COUNT(*) AS totalOrders FROM orders');
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products WHERE is_active=1');
    const [[{ totalUsers }]]   = await db.query("SELECT COUNT(*) AS totalUsers FROM users WHERE role='user'");

    const [recentOrders] = await db.query(
      `SELECT o.tx_id, o.total, o.status, o.created_at, u.name AS user_name
       FROM orders o JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC LIMIT 5`
    );

    const [topProducts] = await db.query(
      `SELECT p.name, SUM(oi.quantity) AS sold, SUM(oi.price * oi.quantity) AS revenue
       FROM order_items oi JOIN products p ON p.id = oi.product_id
       GROUP BY oi.product_id ORDER BY sold DESC LIMIT 5`
    );

    res.json({
      success: true,
      data: { totalRevenue, totalOrders, totalProducts, totalUsers, recentOrders, topProducts },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { checkout, getOrders, getOrder, adminGetOrders, adminGetOrder, updateOrderStatus, adminStats };
