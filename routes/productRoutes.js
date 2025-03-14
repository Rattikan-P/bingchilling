const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

// แสดงสินค้าทั้งหมด
router.get('/', productController.getAllProducts);

// แสดงสินค้าตาม ID
router.get('/:id', productController.getProductById);

// เพิ่มสินค้าใหม่
router.post('/', productController.createProduct);

router.get('/', productController.getNewArrivals);



module.exports = router;