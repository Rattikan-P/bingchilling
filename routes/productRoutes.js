const express = require('express');
const productController = require('../controllers/productController');

const router = express.Router();

// แสดงสินค้าทั้งหมด
router.get('/', productController.getAllProducts);

// แสดงสินค้าตาม ID
router.get('/:id', productController.getProductById);

// แสดงสินค้าที่มาใหม่
router.get('/new-arrivals', productController.getNewArrivals);

// เพิ่มสินค้าใหม่
router.post('/', productController.createProduct);




module.exports = router;
