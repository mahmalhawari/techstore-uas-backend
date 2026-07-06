const router = require('express').Router();
const { getCart, addToCart, updateCart, removeFromCart, clearCart } = require('../controllers/cartController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);
router.get('/',       getCart);
router.post('/',      addToCart);
router.put('/:id',    updateCart);
router.delete('/clear', clearCart);
router.delete('/:id', removeFromCart);

module.exports = router;
