const router = require('express').Router();
const { getProducts, getProduct, createProduct, updateProduct, deleteProduct, getCategories } = require('../controllers/productController');
const { adminMiddleware } = require('../middleware/auth');

router.get('/',            getProducts);
router.get('/categories',  getCategories);
router.get('/:id',         getProduct);
router.post('/',           adminMiddleware, createProduct);
router.put('/:id',         adminMiddleware, updateProduct);
router.delete('/:id',      adminMiddleware, deleteProduct);

module.exports = router;
