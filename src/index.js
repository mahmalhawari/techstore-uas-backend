require('dotenv').config();
const express = require('express');
const cors    = require('cors');

const app = express();

// ── Middleware ──────────────────────────────────────
app.use(cors({ origin: '*', methods: ['GET','POST','PUT','PATCH','DELETE'], allowedHeaders: ['Content-Type','Authorization'] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──────────────────────────────────────────
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart',     require('./routes/cart'));
app.use('/api/orders',   require('./routes/orders'));

// ── Health check ────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 TechStore API is running!',
    version: '1.0.0',
    endpoints: {
      auth:     ['/api/auth/register', '/api/auth/login', '/api/auth/me'],
      products: ['/api/products', '/api/products/:id', '/api/products/categories'],
      cart:     ['/api/cart'],
      orders:   ['/api/orders', '/api/orders/checkout', '/api/orders/admin/all', '/api/orders/admin/stats'],
    },
  });
});

// ── 404 handler ─────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} tidak ditemukan.` });
});

// ── Error handler ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error.' });
});

// ── Start ───────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 TechStore API running on port ${PORT}`);
  console.log(`📖 Health check: http://localhost:${PORT}/`);
});
