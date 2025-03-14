const express = require('express');
const path = require('path');
const productRoutes = require('./routes/productRoutes');
const Product = require('./models/product'); // ⬅️ เพิ่มบรรทัดนี้เพื่อนำเข้า Model

const app = express();

// Middleware เพื่ออ่าน JSON จาก Request Body
app.use(express.json());

// ตั้งค่า EJS และ Static Files
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/products', productRoutes);

// ดึงสินค้าใหม่ล่าสุด 2 รายการ และส่งไปที่ `home.ejs`
app.get('/', async (req, res) => {
  try {
      const products = await Product.findNewArrivals(); // เรียกใช้ Model ที่แก้ไขแล้ว
      res.render('home', { products });  
  } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).send('Internal Server Error');
  }
});

// เริ่มต้นเซิร์ฟเวอร์
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
