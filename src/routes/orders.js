const router = require('express').Router();
const { checkout, getOrders, getOrder, adminGetOrders, adminGetOrder, updateOrderStatus, adminStats } = require('../controllers/orderController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// User routes
router.post('/checkout',   authMiddleware, checkout);
router.get('/',            authMiddleware, getOrders);
router.get('/:id',         authMiddleware, getOrder);

// Admin routes
router.get('/admin/stats',          adminMiddleware, adminStats);
router.get('/admin/all',            adminMiddleware, adminGetOrders);
router.get('/admin/:id',            adminMiddleware, adminGetOrder);
router.patch('/admin/:id/status',   adminMiddleware, updateOrderStatus);

module.exports = router;
