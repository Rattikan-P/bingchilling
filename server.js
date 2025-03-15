const express = require('express');
const path = require('path');
const productRoutes = require('./routes/productRoutes');
const Product = require('./models/product'); 
const Category = require('./models/category');
const db = require('./config/db'); // ดึงไฟล์เชื่อมต่อฐานข้อมูล
const session = require('express-session');
const bcrypt = require('bcrypt'); // ใช้สำหรับเข้ารหัสรหัสผ่าน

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

    // เพิ่ม category_name ให้กับสินค้าแต่ละรายการ
    for (const category of categories) {
      category.products = await Product.findByCategory(category.category_id);
      category.products.forEach(product => {
        product.category_name = category.category_name; // เพิ่ม category_name ให้กับสินค้า
      });
    }

    // ส่งข้อมูลไปยัง EJS template
    res.render('home', { newArrivals, priceDown, categories });

  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).send('Internal Server Error');
  }
});

// เริ่มต้นเซิร์ฟเวอร์
app.use('/public',express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));


app.use(session({
  secret: 'secretkey', // คีย์ลับสำหรับ session
  resave: false,
  saveUninitialized: false
}));


app.get('/', (req, res) => {
  res.render('login', { error: null });
});

// แสดงหน้า Login
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// แสดงหน้า Register
app.get('/register', (req, res) => {
  res.render('register');
});

// ตรวจสอบข้อมูล login
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  // เช็คในตาราง user_accounts
  const sqlUser = `SELECT * FROM user_accounts 
                   JOIN users ON user_accounts.user_id = users.user_id 
                   WHERE users.email = ?`;

  db.query(sqlUser, [email], (err, userResult) => {
    if (err) return res.send('Error querying database');

    if (userResult.length > 0) {
      bcrypt.compare(password, userResult[0].password, (err, isMatch) => {
        if (isMatch) {
          req.session.user = userResult[0];
          return res.redirect('/home');
        } else {
          return res.render('login', { error: 'Incorrect email or password' });
        }
      });
    } else {
      // เช็คในตาราง admin_account
      const sqlAdmin = `SELECT * FROM admin_account 
                        JOIN admins ON admin_account.admin_id = admins.admin_id 
                        WHERE admins.email = ?`;

      db.query(sqlAdmin, [email], (err, adminResult) => {
        if (err) return res.send('Error querying database');

        if (adminResult.length > 0) {
          bcrypt.compare(password, adminResult[0].password, (err, isMatch) => {
            if (isMatch) {
              req.session.admin = adminResult[0];
              return res.redirect('/dashboard');
            } else {
              return res.render('login', { error: 'Incorrect email or password' });
            }
          });
        } else {
          return res.render('login', { error: 'Incorrect email or password' });
        }
      });
    }
  });
});

// หน้าหลักสำหรับผู้ใช้ทั่วไป
app.get('/home', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('home', { user: req.session.user });
});

// หน้าหลักสำหรับผู้ดูแลระบบ
app.get('/dashboard', (req, res) => {
  if (!req.session.admin) return res.redirect('/login');
  res.render('dashboard', { admin: req.session.admin });
});

app.get('/product', async (req, res) => {
  try {
      // Fetch all categories (since your navbar needs them)
      const categories = await Category.getAllCategories();

      let page = parseInt(req.query.page) || 1; // หน้าที่เลือก (ค่าเริ่มต้น 1)
      let limit = 1; // จำนวนสินค้าต่อหน้า
      let offset = (page - 1) * limit; // คำนวณ OFFSET

      // ดึงสินค้าพร้อมแบ่งหน้า
      const allProducts = await Product.findWithPagination(limit, offset);
      const totalProducts = await Product.countAll(); // นับจำนวนสินค้าทั้งหมด
      const totalPages = Math.ceil(totalProducts / limit); // จำนวนหน้าทั้งหมด

      // Render the template with products, categories, pagination info, and error status
      res.render('product', {
          allProducts: allProducts,
          categories: categories,
          currentPage: page,
          totalPages: totalPages,
          error: null
      });

  } catch (error) {
      console.error('Error fetching products or categories:', error);
      res.status(500).send('Internal Server Error: ' + error.message);
  }
});

// Contact
app.get('/contact', async (req, res) => {
  try {
      // Fetch all categories (since your navbar needs them)
      const categories = await Category.getAllCategories();

      // Render the contact page and pass the categories
      res.render('contact', { error: null, categories: categories });
  } catch (error) {
      console.error('Error fetching categories for contact page:', error);
      res.status(500).send('Internal Server Error: ' + error.message);
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
