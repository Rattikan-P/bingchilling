const Product = require('../models/product');

// แสดงสินค้าทั้งหมด
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.findAll();  // สมมุติว่าใช้ Sequelize หรือ ORM อื่น
    res.render('product', { allProducts: products });  // ส่ง allProducts ไปยัง view
  } catch (error) {
    console.error('Error fetching all products:', error);
    res.status(500).send('Internal Server Error');
  }
};

// แสดงสินค้าตาม ID
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// เพิ่มสินค้าใหม่
exports.createProduct = async (req, res) => {
  try {
    const { category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity } = req.body;
    const productId = await Product.create({ category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity });
    res.status(201).json({ message: 'Product created', productId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// แสดงสินค้าทั้งหมดและสินค้าล่าสุด

exports.getNewArrivals = async (req, res) => {
  try {
      const products = await Product.find().sort({ created_at: -1 }).limit(3);
      res.render('home', { products });  // ส่งข้อมูลไปยัง home.ejs
  } catch (error) {
      res.status(500).json({ error: 'Internal Server Error' });
  }

};

