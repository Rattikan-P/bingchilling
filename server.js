const express = require('express');
const path = require('path');
const productRoutes = require('./routes/productRoutes');
const Product = require('./models/product'); 
const Category = require('./models/category');

const app = express();

// Middleware เพื่ออ่าน JSON จาก Request Body
app.use(express.json());

// ตั้งค่า EJS และ Static Files
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/products', productRoutes);

app.get('/', async (req, res) => {
  try {
    const newArrivalsPromise = Product.findNewArrivals();
    const priceDownPromise = Product.findPriceDown();
    const categoriesPromise = Category.getAllCategories();

    const [newArrivals, priceDown, categories] = await Promise.all([
      newArrivalsPromise,
      priceDownPromise,
      categoriesPromise
    ]);

    // Log categories with products
    console.log("Categories with products:", categories);

    for (const category of categories) {
      category.products = await Product.findByCategory(category.category_id);
    }

    res.render('home', { newArrivals, priceDown, categories });

  } catch (error) {
    console.error('❌ Error fetching data:', error);
    res.status(500).send('Internal Server Error');
  }
});


// เริ่มต้นเซิร์ฟเวอร์
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
