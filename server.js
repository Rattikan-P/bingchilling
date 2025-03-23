const express = require("express");
const path = require("path");
const session = require("express-session");
const bcrypt = require("bcrypt"); // ใช้สำหรับเข้ารหัสรหัสผ่าน
const db = require("./config/db"); // ดึงไฟล์เชื่อมต่อฐานข้อมูล
const fs = require("fs");
const app = express();


// ตั้งค่า Middleware ป้องกันการแคช
app.use((req, res, next) => {
    res.header('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.header('Expires', '-1');
    res.header('Pragma', 'no-cache');
    next();
});

// สร้างโฟลเดอร์ uploads ถ้ายังไม่มี
const publicDir = path.join(__dirname, 'public');
if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
}

// สร้างโฟลเดอร์สำหรับอัปโหลดรูปภาพ
const uploadsDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// สร้างโฟลเดอร์สำหรับรูปภาพหมวดหมู่
const categoriesUploadDir = path.join(__dirname, 'public/uploads/categories');
if (!fs.existsSync(categoriesUploadDir)) {
    fs.mkdirSync(categoriesUploadDir, { recursive: true });
}


// ตั้งค่า Middleware ทั้งหมดก่อน
app.use(express.json()); // Middleware เพื่ออ่าน JSON จาก Request Body
app.use(express.urlencoded({ extended: true })); // URL encoded
app.use(express.static(path.join(__dirname, "public"))); // Static files
app.use("/public", express.static(path.join(__dirname, "public"))); // Static files ด้วย prefix /public
app.use('/public/uploads', express.static(path.join(__dirname, 'public/uploads'))); // เพิ่ม static path สำหรับ uploads
app.use("/images", express.static(path.join(__dirname, "public/images"))); // เพิ่ม static path สำหรับรูปภาพ

// ตั้งค่า Session (ควรตั้งค่าก่อนกำหนด Routes)
app.use(
    session({
        secret: "secretkey", // คีย์ลับสำหรับ session
        resave: false,
        saveUninitialized: false,
    })
);

// ตั้งค่า EJS
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// นำเข้า Models
const Product = require("./models/product");
const Category = require("./models/category");
const User = require("./models/user");
const Admin = require("./models/admin");


// นำเข้า Controllers
const userController = require("./controllers/userController");
const adminController = require("./controllers/adminController");
const contactController = require("./controllers/contactController");

// นำเข้า Routes
const productRoutes = require("./routes/productRoutes");
const adminRoutes = require("./routes/adminRoutes");
const dashboardRoute = require('./routes/dashboard');
const categoryRoutes = require('./routes/categoryRoutes');
const cartRoutes = require('./routes/cartRoutes');

// กำหนด Routes
app.use("/products", productRoutes);
app.use("/admin", adminRoutes);
app.use('/dashboard', dashboardRoute);
app.use('/category', categoryRoutes);




// หน้าแรก
app.get("/", async (req, res) => {
    try {
        const newArrivalsPromise = Product.findNewArrivals();
        const priceDownPromise = Product.findPriceDown();
        const categoriesPromise = Category.getAllCategories();

        const [newArrivals, priceDown, categories] = await Promise.all([
            newArrivalsPromise,
            priceDownPromise,
            categoriesPromise,
        ]);

        // เพิ่ม category_name ให้กับสินค้าแต่ละรายการ
        for (const category of categories) {
            category.products = await Product.findByCategory(category.category_id);
            category.products.forEach(product => {
                product.category_name = category.category_name; // เพิ่ม category_name ให้กับสินค้า
            });
        }
        res.render("home", { newArrivals, priceDown, categories, user: req.session.user || null });
    } catch (error) {
        console.error("❌ Error fetching data:", error);
        res.status(500).send("Internal Server Error");
    }
});

// แสดงหน้า Login
app.get("/login", (req, res) => {
    res.render("login", { error: null, user: req.session.user || null });
});

// แสดงหน้า Register
app.get("/register", (req, res) => {
    res.render("register", { user: req.session.user || null });
});

// POST route สำหรับการลงทะเบียน
app.post("/register", (req, res) => {
    console.log("📩 Received Register Request:", req.body);
    userController.registerUser(req, res);
});

// ตรวจสอบข้อมูล login (User หรือ Admin)
app.post("/login", async (req, res) => {
    const { email, password } = req.body;

    try {
        const userQuery = `SELECT * FROM user_accounts
                                    JOIN users ON user_accounts.user_id = users.user_id
                                    WHERE users.email = ?`;

        const adminQuery = `SELECT * FROM admin_accounts
                                    JOIN admins ON admin_accounts.admin_id = admins.admin_id
                                    WHERE LOWER(admin_accounts.email) = LOWER(?)`;

        // ตรวจสอบทั้ง User และ Admin
        const [userResult] = await db.query(userQuery, [email]);
        const [adminResult] = await db.query(adminQuery, [email]);

        if (adminResult.length > 0) {
            // ถ้าเป็น Admin
            const admin = adminResult[0];
            // 🔥 เช็คว่า Password ในฐานข้อมูลถูกเข้ารหัส bcrypt หรือไม่
            const isPasswordHashed = admin.password.startsWith("$2b$");

            if (isPasswordHashed) {
                // ถ้ารหัสผ่านถูกเข้ารหัส ให้ใช้ bcrypt.compare()
                const isMatch = await bcrypt.compare(password, admin.password);
                if (!isMatch) {
                    return res
                        .status(401)
                        .json({ message: "Incorrect email or password" });
                }
            } else {
                // ถ้ารหัสผ่านเป็น plaintext → ต้องเข้ารหัสใหม่
                console.log("⚠️ Admin password is not hashed, updating...");
                const hashedPassword = await bcrypt.hash(admin.password, 10);
                await db.query(
                    "UPDATE admin_accounts SET password = ? WHERE email = ?",
                    [hashedPassword, admin.email]
                );
            }

            req.session.admin = admin; // เก็บ session
            console.log("✅ Admin logged in:", req.session.admin);
            return res
                .status(200)
                .json({ message: "Login successful", redirect: "/dashboard" });

        } else if (userResult.length > 0) {
            // ถ้าเป็น User
            const user = userResult[0];
            const isMatch = await bcrypt.compare(password, user.password);

            if (isMatch) {
                req.session.user = user; // เก็บ session สำหรับ User
                console.log("✅ User logged in:", req.session.user);
                return res
                    .status(200)
                    .json({ message: "Login successful", redirect: "/home" });
            } else {
                return res.status(401).json({ message: "Incorrect email or password" });
            }
        } else {
            return res.status(401).json({ message: "Incorrect email or password" });
        }
    } catch (error) {
        console.error("❌ Error querying database:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});

// Logout Route
app.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: "Logout failed" });
        }
        res.json({ success: true, redirect: "/" }); // เปลี่ยนเส้นทางไปหน้าแรก
    });
});

// เส้นทางสำหรับหน้า Popnow (Random Box)
app.get('/popnow', async (req, res) => {
    try {
        const categories = await Category.getAllCategories(); // ดึงหมวดหมู่สำหรับแถบนำทาง
        res.render('popnow', {
            user: req.session.user || null,
            categories: categories
        });
    } catch (error) {
        console.error('Error loading popnow page:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

// หน้า Home สำหรับผู้ใช้ทั่วไปที่ต้องการข้อมูลสินค้า
app.get("/home", async (req, res) => {
    if (!req.session.user) {
        console.log("No session found for user");
        return res.redirect("/login");
    }

    try {
        const newArrivalsPromise = Product.findNewArrivals();
        const priceDownPromise = Product.findPriceDown();
        const categoriesPromise = Category.getAllCategories();

        const [newArrivals, priceDown, categories] = await Promise.all([
            newArrivalsPromise,
            priceDownPromise,
            categoriesPromise,
        ]);

        console.log("✅ Data loaded for home page");

        for (const category of categories) {
            category.products = await Product.findByCategory(category.category_id);
        }

        res.render("home", {
            user: req.session.user,
            newArrivals,
            priceDown,
            categories,
        });
    } catch (error) {
        console.error("❌ Error loading home page:", error);
        res.status(500).send("Internal Server Error");
    }
});

// หน้า Dashboard สำหรับผู้ดูแลระบบ
app.get("/dashboard", (req, res) => {
    if (!req.session.admin) {
        console.log("No session found for admin");
        return res.redirect("/login");
    }
    res.render("dashboard", { admin: req.session.admin, user: req.session.user || null });
});

// admin-account
app.get("/admin-account", (req, res) => {
    if (!req.session.admin) {
        return res.redirect("/login");
    }
    console.log("✅ Admin Session:", req.session.admin);
    res.render("admin-account", { admin: req.session.admin });
});

// category-backend
app.get("/admin/category-backend", async (req, res) => {
    if (!req.session.admin) {
        return res.redirect("/login");
    }

    try {
        // ดึงคำค้นหาจาก query parameter (ถ้ามี)
        const search = req.query.search || '';

        // ดึงลำดับการเรียงจาก query parameter (ถ้ามี)
        const sortOrder = req.query.sort || 'asc';

        // ดึงข้อมูลหน้าที่ต้องการแสดงจาก query parameter
        const page = parseInt(req.query.page) || 1;
        const itemsPerPage = 6; // จำนวนรายการต่อหน้า
        const offset = (page - 1) * itemsPerPage;

        let categories, totalCategories;

        // ถ้ามีการค้นหา
        if (search) {
            // ดึงข้อมูลหมวดหมู่ที่ตรงกับคำค้นหา
            categories = await Category.searchCategoriesWithSort(search, sortOrder, itemsPerPage, offset);
            totalCategories = await Category.countSearchCategories(search);
        } else {
            // ดึงข้อมูลหมวดหมู่ทั้งหมดพร้อมเรียงลำดับ
            categories = await Category.getCategoriesWithSort(sortOrder, itemsPerPage, offset);
            totalCategories = await Category.countAllCategories();
        }

        const totalPages = Math.ceil(totalCategories / itemsPerPage);

        // แสดงข้อมูล debug
        console.log(`Retrieved ${categories.length} categories, page ${page}/${totalPages} , sort: ${sortOrder}`);

        // ดึงข้อความสำเร็จจาก session ถ้ามี
        const success = req.session.success;
        req.session.success = null; // ล้างข้อความหลังจากใช้งาน

        // ส่งข้อมูลไปยังเทมเพลต
        res.render("category-backend", {
            admin: req.session.admin,
            categories: categories,
            currentPage: page,
            totalPages: totalPages,
            searchQuery: search,
            sortOrder: sortOrder,
            success: success
        });
    } catch (error) {
        console.error("Error fetching categories:", error);
        res.status(500).send("Internal Server Error");
    }

});

// เพิ่มเส้นทางรูปภาพทั้งหมดที่เป็นไปได้
app.use("/images", express.static(path.join(__dirname, "images")));
app.use("/public/images", express.static(path.join(__dirname, "public/images")));
app.use("/categorypage/images", express.static(path.join(__dirname, "public/categorypage/images")));

// API สำหรับลบหมวดหมู่
app.delete("/api/categories/:id", async (req, res) => {
    if (!req.session.admin) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    try {
        const categoryId = req.params.id;

        // ตรวจสอบว่ามีสินค้าในหมวดหมู่นี้หรือไม่
        const hasProducts = await Product.hasProductsInCategory(categoryId);

        if (hasProducts) {
            return res.status(400).json({
                error: "Cannot delete category that has associated products"
            });
        }

        const result = await Category.deleteCategory(categoryId);

        if (result) {
            res.json({ success: true });
        } else {
            res.status(404).json({ error: "Category not found" });
        }
    } catch (error) {
        console.error("Error deleting category:", error);
        res.status(500).json({ error: error.message || "Internal Server Error" });
    }
});

// product-backend
app.get("/admin/product-backend", (req, res) => {
    if (!req.session.admin) {
        return res.redirect("/login");
    }
    res.render("product-backend", { admin: req.session.admin });
});

app.get('/category/:categoryId', async (req, res) => {
    try {
        const categoryId = req.params.categoryId;
        const page = parseInt(req.query.page) || 1;
        const limit = 6; // จำนวนสินค้าต่อหน้า
        const offset = (page - 1) * limit;

        const products = await Product.findByCategoryWithPagination(categoryId, limit, offset);
        const totalProducts = await Product.countByCategory(categoryId);
        const totalPages = Math.ceil(totalProducts / limit);

        const category = await Category.getCategoryById(categoryId);
        const categories = await Category.getAllCategories(); // for navbar

        res.render('category', {
            products: products,
            category: category,
            categories: categories, // for navbar
            currentPage: page,
            totalPages: totalPages,
            error: null,
            user: req.session.user || null
        });
    } catch (error) {
        console.error('Error fetching products by category:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

app.get('/category', async (req, res) => {
    try {
        const categories = await Category.getAllCategories();
        const page = parseInt(req.query.page) || 1;
        const limit = 12; // จำนวนสินค้าต่อหน้า
        const offset = (page - 1) * limit;

        const products = await Product.findWithPagination(limit, offset);
        const totalProducts = await Product.countAll();
        const totalPages = Math.ceil(totalProducts / limit);

        res.render('category', {
            products: products,
            categories: categories,
            currentPage: page,
            totalPages: totalPages,
            user: req.session.user || null
        });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

app.get('/product', async (req, res) => {
    try {
        const categories = await Category.getAllCategories();

        let page = parseInt(req.query.page) || 1;
        let limit = 12; // จำนวนสินค้าต่อหน้า
        let offset = (page - 1) * limit;

        const allProducts = await Product.findWithPagination(limit, offset);
        const totalProducts = await Product.countAll();
        const totalPages = Math.ceil(totalProducts / limit);

        // เพิ่ม category_name ให้กับสินค้าแต่ละรายการ
        for (const product of allProducts) {
            const category = categories.find(cat => cat.category_id === product.category_id);
            if (category) {
                product.category_name = category.category_name;
            }
        }

        res.render('product', {
            allProducts: allProducts,
            categories: categories,
            currentPage: page,
            totalPages: totalPages,
            error: null,
            user: req.session.user || null
        });

    } catch (error) {
        console.error('Error fetching products or categories:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

const ProductImages = require("./models/productImages"); // Import ProductImages model
app.get('/product_detail/:productId', async (req, res) => {
    try {
        const productId = req.params.productId;
        const product = await Product.findById(productId);
        const productVariations = await Product.findVariationByProductId(productId);
        const categories = await Category.getAllCategories(); // เพิ่มการดึง categories
        const productImages = await ProductImages.findByProductId(productId); // Fetch product images
        if (!product) {
            return res.status(404).send('Product not found');
        }

        res.render('product_detail', {
            product,
            productVariations,
            categories, // เพิ่ม categories
            productImages, // Pass productImages to the view
            user: req.session.user || null
        });
    } catch (error) {
        console.error('Error fetching product details:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});


// Contact
app.get('/contact', async (req, res) => {
    try {
        // Fetch all categories (since your navbar needs them)
        const categories = await Category.getAllCategories();

        // Render the contact page and pass the categories
        res.render('contact', { error: null, categories: categories, user: req.session.user || null });
    } catch (error) {
        console.error('Error fetching categories for contact page:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

// Route สำหรับจัดการการส่ง Contact Form (POST Request)
app.post('/submit-contact', contactController.submitContact);

const Order = require('./models/order');

// User Account
app.get("/useraccount", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login"); // Redirect if not logged in
    }
    try {
        const categories = await Category.getAllCategories();
        const userId = req.session.user.user_id; // Get the user ID from the session

        // Fetch orders with details for the logged-in user using the Order model
        const orders = await Order.findByUserIdWithDetails(userId);

        res.render("useraccount", { user: req.session.user, categories: categories, orders: orders });
    } catch (error) {
        console.error("❌ Error fetching data for user account:", error);
        res.status(500).send("Internal Server Error");
    }
});

// Address
app.get("/address", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    try {
        const categories = await Category.getAllCategories();
        res.render("address", { user: req.session.user, categories: categories });
    } catch (error) {
        console.error("❌ Error fetching categories for address page:", error);
        res.status(500).send("Internal Server Error");
    }
});

app.post("/address", async (req, res) => {
    if (!req.session.user) {
        return res.redirect("/login");
    }

    const { phone_number, address } = req.body;
    const userId = req.session.user.user_id;

    try {
        // Update the user's phone number and address in the database
        const [result] = await db.query(
            "UPDATE users SET phone_number = ?, address = ? WHERE user_id = ?",
            [phone_number, address, userId]
        );

        if (result.affectedRows > 0) {
            // Update the session with the new user information
            const [updatedUserResult] = await db.query(
                "SELECT * FROM users WHERE user_id = ?",
                [userId]
            );

            // Keep the existing session data and only update the phone and address
            req.session.user = {
                ...req.session.user,
                phone_number: phone_number,
                address: address
            };

            // Redirect back to the user account page with a success message
            return res.redirect("/useraccount?message=address_updated");
        } else {
            // Handle the case where the update failed
            return res.status(500).send("Failed to update address.");
        }
    } catch (error) {
        console.error("Error updating address:", error);
        return res.status(500).send("Internal Server Error");
    }
});

// เส้นทางสำหรับเพิ่มหมวดหมู่ใหม่
app.get('/category/add', (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }
    res.render('add-category', { admin: req.session.admin });
});

// เส้นทางสำหรับแก้ไขหมวดหมู่
app.get('/category/edit/:id', async (req, res) => {
    if (!req.session.admin) {
        console.log('Debug: No admin session, redirecting to login');
        return res.redirect('/login');
    }

    try {
        const categoryId = req.params.id;
        console.log(`Debug: Attempting to edit category with ID: ${categoryId}`);

        // ตรวจสอบความถูกต้องของ categoryId
        if (!categoryId || categoryId === 'undefined') {
            console.error('Debug: Invalid category ID');
            return res.status(400).send('Invalid Category ID');
        }

        const category = await Category.getCategoryById(categoryId);

        if (!category) {
            console.log(`Debug: Category with ID ${categoryId} not found`);
            return res.status(404).send('Category not found');
        }

        console.log('Debug: Category found, rendering edit page');
        res.render('edit-category', {
            admin: req.session.admin,
            category: category,
            error: null
        });
    } catch (error) {
        console.error('Error fetching category for edit:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

// API endpoint สำหรับการอัปเดตจำนวนสินค้าในตะกร้า
app.get('/cart', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.redirect('/login');
        }

        const userId = req.session.user.user_id;

        // ดึงข้อมูลตะกร้าพร้อมรายละเอียดสินค้าและ variations
        const [cartItems] = await db.query(`
            SELECT 
                sc.cart_id,
                sc.user_id,
                sc.product_id,
                sc.quantity,
                sc.variation_id,
                sc.added_at,
                p.category_id,
                p.product_name,
                p.product_normal_price,
                p.product_price_promotion,
                p.product_images,
                p.product_description,
                pv.variation_id AS pv_variation_id,
                pv.variation_value,
                pv.stock_quantity,
                pv.price,
                pv.discount_percentage,
                pv.discount_price
            FROM 
                shopping_cart sc
            JOIN 
                products p ON sc.product_id = p.product_id
            LEFT JOIN 
                product_variation pv ON sc.product_id = pv.product_id 
                         AND sc.variation_id = pv.variation_id
            WHERE 
                sc.user_id = ?
            `, [userId]);

        // กรณีไม่มีสินค้าในตะกร้า
        if (!cartItems || cartItems.length === 0) {
            const categories = await getAllCategories();
            return res.render('shopping-cart', {
                cart: { items: [], subtotal: 0, discount: 0, total: 0, totalItems: 0 },
                config: { /* ... */ },
                user: req.session.user,
                navigation: { /* ... */ },
                searchPlaceholder: 'Search...',
                categories: categories,
            });
        }

        // ประมวลผลผลลัพธ์
        const processedItems = cartItems.map(item => ({
            cart_id: item.cart_id,
            user_id: item.user_id,
            product_id: item.product_id,
            quantity: item.quantity,
            variation_id: item.variation_id,
            variation_value: item.variation_value,
            stock_quantity: item.stock_quantity || 0,
            added_at: item.added_at,
            product: {
                product_id: item.product_id,
                product_name: item.product_name,
                product_normal_price: item.product_normal_price,
                product_price_promotion: item.product_price_promotion,
                product_images: item.product_images,
                product_description: item.product_description,
            },
            price: item.variation_id ? item.price : (item.product_price_promotion || item.product_normal_price),
            discountPrice: item.variation_id ? item.discount_price : null,
            variations: [] // เก็บ variations ของสินค้านี้
        }));

        // ดึงข้อมูล variations ของสินค้าแต่ละรายการ
        for (let item of processedItems) {
            const [variations] = await db.query(`
                SELECT 
                    variation_id, 
                    variation_value, 
                    price, 
                    discount_price, 
                    stock_quantity
                FROM 
                    product_variation
                WHERE 
                    product_id = ?
            `, [item.product_id]);

            item.variations = variations;
        }

        // คำนวณยอดรวม
        let subtotal = processedItems.reduce((sum, item) => {
            let itemPrice = item.variation_id && item.discountPrice ? item.discountPrice :
                item.variation_id ? item.price :
                    item.product.product_price_promotion || item.product.product_normal_price;
            return sum + (itemPrice * item.quantity);
        }, 0);

        const discount = 0; // เพิ่ม logic ส่วนลดหากต้องการ
        const total = subtotal - discount;

        // ดึงข้อมูลหมวดหมู่
        const categories = await getAllCategories();

        res.render('shopping-cart', {
            cart: {
                items: processedItems,
                subtotal: subtotal,
                discount: discount,
                total: total,
                totalItems: processedItems.length,
            },
            config: { /* ... */ },
            user: req.session.user,
            navigation: { /* ... */ },
            searchPlaceholder: 'Search...',
            categories: categories,
        });
    } catch (error) {
        console.error("Error in /cart route:", error);
        res.status(500).render('error', {
            message: 'Could not load shopping cart',
            error: process.env.NODE_ENV === 'development' ? error : {}
        });
    }
});

app.post('/cart/add-to-cart', async (req, res) => {
    try {
        // Check if user is logged in
        console.log("Session data:", req.session);

        if (!req.session || !req.session.user) {
            console.log("User not logged in");
            return res.status(401).json({ message: 'Please log in before adding products to the cart', redirect: '/login' });
        }

        // Get data from request body
        const { user_id, product_id, quantity, variation_id } = req.body;

        console.log("Received data:", { user_id, product_id, quantity, variation_id });

        // Validate required data
        if (!user_id || !product_id || !quantity) {
            return res.status(400).json({ message: 'Incomplete information' });
        }

        // Check for existing item in cart with same user_id, product_id, and variation_id
        const [existingCartItem] = await db.query(
            'SELECT cart_id, quantity FROM shopping_cart WHERE user_id = ? AND product_id = ? AND variation_id = ?',
            [user_id, product_id, variation_id]
        );

        // Get stock quantity for validation
        let stockQuantity = 999999; // Default high value if no variation
        if (variation_id) {
            const [stockResult] = await db.query(
                'SELECT stock_quantity FROM product_variation WHERE product_id = ? AND variation_id = ?',
                [product_id, variation_id]
            );
            if (stockResult && stockResult.length > 0) {
                stockQuantity = stockResult[0].stock_quantity;
            }
        }

        // If item exists, update quantity instead of inserting new row
        if (existingCartItem && existingCartItem.length > 0) {
            const newQuantity = parseInt(existingCartItem[0].quantity) + parseInt(quantity);

            // Check if total quantity exceeds stock
            if (newQuantity > stockQuantity) {
                return res.status(400).json({
                    message: `Cannot add ${quantity} more items. You already have ${existingCartItem[0].quantity} in your cart and only ${stockQuantity} are available in stock.`
                });
            }

            await db.query(
                'UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?',
                [newQuantity, existingCartItem[0].cart_id]
            );
            return res.json({ message: 'Product quantity updated in cart' });
        }

        // For new items, check if requested quantity exceeds stock
        if (parseInt(quantity) > stockQuantity) {
            return res.status(400).json({
                message: `Cannot add ${quantity} items. Only ${stockQuantity} are available in stock.`
            });
        }

        // Insert new cart item
        const result = await db.query(
            'INSERT INTO shopping_cart (user_id, product_id, quantity, variation_id, added_at) VALUES (?, ?, ?, ?, NOW())',
            [user_id, product_id, quantity, variation_id]
        );

        res.json({ message: 'Product successfully added to the cart' });
    } catch (error) {
        console.error("Add to cart error:", error);
        res.status(500).json({ message: 'An error occurred while adding the product' });
    }
});

// API endpoint สำหรับการอัปเดตจำนวนสินค้าในตะกร้า
app.post('/api/cart/update', async (req, res) => {
    try {
        // Check if user is logged in
        if (!req.session.user) {
            return res.status(401).json({ success: false, message: 'Please login to update cart' });
        }

        const userId = req.session.user.user_id;
        const { cart_id, action } = req.body;

        // Validate required parameters
        if (!cart_id || !action) {
            return res.status(400).json({ success: false, message: 'Missing required parameters' });
        }

        // Get cart item with stock information
        const [cartItemWithStock] = await db.query(`
            SELECT 
                sc.*,
                COALESCE(pv.stock_quantity, 999999) as stock_quantity
            FROM 
                shopping_cart sc
            LEFT JOIN 
                product_variation pv ON sc.product_id = pv.product_id AND sc.variation_id = pv.variation_id
            WHERE 
                sc.cart_id = ? AND sc.user_id = ?
        `, [cart_id, userId]);

        if (!cartItemWithStock || cartItemWithStock.length === 0) {
            return res.status(404).json({ success: false, message: 'Cart item not found' });
        }

        const cartItem = cartItemWithStock[0];
        let newQuantity = cartItem.quantity;
        const stockQuantity = cartItem.stock_quantity;

        if (action === 'increase') {
            // Check stock before increasing quantity
            if (newQuantity < stockQuantity) {
                newQuantity += 1;
            } else {
                return res.status(400).json({
                    success: false,
                    message: `Cannot add more items. Maximum available stock is ${stockQuantity}.`
                });
            }
        } else if (action === 'decrease' && newQuantity > 1) {
            newQuantity -= 1;
        }

        // Update cart quantity
        await db.query('UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?', [newQuantity, cart_id]);

        // Get updated cart items
        const [updatedCartItems] = await db.query(`
            SELECT 
                sc.cart_id,
                sc.product_id,
                sc.quantity,
                sc.variation_id,
                p.product_name,
                p.product_normal_price,
                p.product_price_promotion,
                pv.price,
                pv.discount_price
            FROM 
                shopping_cart sc
            JOIN 
                products p ON sc.product_id = p.product_id
            LEFT JOIN 
                product_variation pv ON sc.variation_id = pv.variation_id AND sc.product_id = pv.product_id
            WHERE 
                sc.user_id = ?
        `, [userId]);

        // Calculate total
        let subtotal = updatedCartItems.reduce((sum, item) => {
            let itemPrice = 0;
            if (item.variation_id && item.discount_price) {
                itemPrice = item.discount_price;
            } else if (item.variation_id && item.price) {
                itemPrice = item.price;
            } else if (item.product_price_promotion) {
                itemPrice = item.product_price_promotion;
            } else {
                itemPrice = item.product_normal_price;
            }
            return sum + (itemPrice * item.quantity);
        }, 0);

        const discount = 0; // Add discount logic if needed
        const total = subtotal - discount;

        // Send response to client
        res.json({
            success: true,
            cartItem: {
                cart_id,
                quantity: newQuantity,
                stock_quantity: stockQuantity,
                product_name: cartItem.product_name,
            },
            cart: {
                subtotal,
                discount,
                total,
                itemCount: updatedCartItems.length
            }
        });
    } catch (error) {
        console.error("Error updating cart:", error);
        res.status(500).json({
            success: false,
            message: 'Failed to update cart',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Server error'
        });
    }
});

app.get('/api/variations/:variationId', async (req, res) => {
    try {
        const { variationId } = req.params;
        const [variationData] = await pool.query('SELECT price, discount_price FROM product_variation WHERE _id = ?', [variationId]);

        if (variationData.length === 0) {
            return res.status(404).json({ message: 'Variation not found' });
        }

        res.json(variationData[0]);
    } catch (error) {
        console.error('Error fetching variation:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

app.post('/api/cart/update-variation', async (req, res) => {
    const { cart_id, variation_id } = req.body;
    console.log('Received cart_id:', cart_id, 'and variation_id:', variation_id);
    try {

        if (!cart_id || !variation_id) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        const [variationData] = await pool.query('SELECT price, discount_price FROM product_variation WHERE _id = ?', [variation_id]);

        if (variationData.length === 0) {
            return res.status(400).json({ message: 'Invalid variation ID' });
        }

        const price = variationData[0].price;
        const discountPrice = variationData[0].discount_price;

        const updateQuery = 'UPDATE shopping_cart SET variation_id = ?, price = ?, discountPrice = ? WHERE _id = ?';
        const updateValues = [variation_id, price, discountPrice, cart_id];

        console.log('Update Query:', updateQuery, 'Values:', updateValues); // ตรวจสอบ query และ values

        await pool.query(updateQuery, updateValues);

        res.json({ message: 'Cart item updated' });
    } catch (error) {
        console.error('Error updating cart item:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// API endpoint สำหรับการลบสินค้าออกจากตะกร้า
app.post('/api/cart/remove', async (req, res) => {
    try {
        // ตรวจสอบว่าผู้ใช้เข้าสู่ระบบหรือไม่
        if (!req.session.user) {
            return res.status(401).json({ success: false, message: 'Please login to remove item from cart' });
        }

        const userId = req.session.user.user_id;
        const { cart_id } = req.body;

        // ตรวจสอบว่ามี cart_id หรือไม่
        if (!cart_id) {
            return res.status(400).json({ success: false, message: 'Missing cart_id parameter' });
        }

        // ตรวจสอบว่า cart_id นี้เป็นของผู้ใช้นี้หรือไม่
        const [cartItem] = await db.query('SELECT * FROM shopping_cart WHERE cart_id = ? AND user_id = ?', [cart_id, userId]);

        if (!cartItem || cartItem.length === 0) {
            return res.status(404).json({ success: false, message: 'Cart item not found' });
        }

        // ลบสินค้าออกจากตะกร้า
        await db.query('DELETE FROM shopping_cart WHERE cart_id = ?', [cart_id]);

        // ดึงข้อมูลตะกร้าทั้งหมดหลังจากลบ
        const [updatedCartItems] = await db.query(`
            SELECT 
                sc.cart_id,
                sc.product_id,
                sc.quantity,
                sc.variation_id,
                p.product_name,
                p.product_normal_price,
                p.product_price_promotion,
                pv.price,
                pv.discount_price
            FROM 
                shopping_cart sc
            JOIN 
                products p ON sc.product_id = p.product_id
            LEFT JOIN 
                product_variation pv ON sc.variation_id = pv.variation_id AND sc.product_id = pv.product_id
            WHERE 
                sc.user_id = ?
        `, [userId]);

        // คำนวณยอดรวมใหม่
        let subtotal = updatedCartItems.reduce((sum, item) => {
            let itemPrice = 0;
            if (item.variation_id && item.discount_price) {
                itemPrice = item.discount_price;
            } else if (item.variation_id && item.price) {
                itemPrice = item.price;
            } else if (item.product_price_promotion) {
                itemPrice = item.product_price_promotion;
            } else {
                itemPrice = item.product_normal_price;
            }
            return sum + (itemPrice * item.quantity);
        }, 0);

        const discount = 0; // เพิ่ม logic ส่วนลดหากต้องการ
        const total = subtotal - discount;

        // ส่งข้อมูลกลับไปยังไคลเอนต์
        res.json({
            success: true,
            cart: {
                subtotal,
                discount,
                total,
                itemCount: updatedCartItems.length
            }
        });
    } catch (error) {
        console.error("Error removing item from cart:", error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove item from cart',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Server error'
        });
    }
});

// ฟังก์ชั่นสำหรับดึงข้อมูลหมวดหมู่
async function getAllCategories() {
    try {
        const [categories] = await db.query('SELECT * FROM categories');
        return categories;
    } catch (error) {
        console.error("Error fetching categories:", error);
        return [];
    }
}

// สำหรับดึงจำนวนสินค้าในตะกร้า
app.get('/cart/count', async (req, res) => {
    try {
        if (!req.session.user) {
            return res.json({ success: true, cartItemCount: 0 }); // ถ้าไม่ Login ตะกร้าเป็น 0
        }

        const userId = req.session.user.user_id;

        // ดึงข้อมูลตะกร้าของผู้ใช้
        const [cartItems] = await db.query('SELECT SUM(quantity) AS totalItems FROM shopping_cart WHERE user_id = ?', [userId]);

        const cartItemCount = cartItems[0].totalItems || 0;

        res.json({ success: true, cartItemCount: cartItemCount });

    } catch (error) {
        console.error('Error fetching cart item count:', error);
        res.status(500).json({ success: false, message: 'Failed to load cart item count' });
    }
});

app.post('/cart/update-quantity', async (req, res) => {
    try {
        const { productId, variationId, quantity } = req.body;
        const userId = req.session.user.user_id;

        // อัปเดตจำนวนสินค้าในตะกร้าในฐานข้อมูล
        const [result] = await db.query(
            'UPDATE shopping_cart SET quantity = ? WHERE user_id = ? AND product_id = ? AND (variation_id = ? OR variation_id IS NULL)',
            [quantity, userId, productId, variationId || null]
        );

        if (result.affectedRows > 0) {
            // ดึงจำนวนสินค้ารวมในตะกร้าล่าสุด
            const [cartItems] = await db.query(
                'SELECT SUM(quantity) AS totalItems FROM shopping_cart WHERE user_id = ?',
                [userId]
            );
            const cartItemCount = cartItems[0].totalItems || 0;
            res.json({ success: true, cartItemCount: cartItemCount });
        } else {
            res.status(404).json({ success: false, message: 'cart is empty.' });
        }
    } catch (error) {
        console.error('Error updating cart quantity:', error);
        res.status(500).json({ success: false, message: 'There was an error updating the product quantity.' });
    }
});

app.get('/checkout', async (req, res) => {
    console.log('cartIds:', req.query.cart_ids);
    console.log('userId:', req.session.user ? req.session.user.user_id : null);
    try {
        const categories = await Category.getAllCategories();
        const cartIds = req.query.cart_ids ? req.query.cart_ids.split(',') : [];

        let cartItemsWithDetails = [];
        let totalPrice = 0;
        let totalDiscount = 0; // Initialize totalDiscount
        const originalShippingPrice = 0;

        if (cartIds && cartIds.length > 0) {
            for (const cartId of cartIds) {
                const [cartItemsFromDb] = await db.query(`
                    SELECT
                        sc.cart_id,
                        sc.quantity,
                        p.*,
                        pv.variation_value AS variation_name,
                        IFNULL(pv.discount_price, pv.price) AS variation_price,
                        pv.price AS variation_original_price
                    FROM shopping_cart sc
                    JOIN products p ON sc.product_id = p.product_id
                    LEFT JOIN product_variation pv ON sc.variation_id = pv.variation_id
                    WHERE sc.cart_id = ? AND sc.user_id = ?
                `, [cartId, req.session.user.user_id]);

                if (cartItemsFromDb && cartItemsFromDb.length > 0) {
                    const cartItem = cartItemsFromDb[0];
                    const discountedPrice = cartItem.variation_price ? parseFloat(cartItem.variation_price) : parseFloat(cartItem.product_price_promotion || cartItem.product_normal_price);
                    const originalPrice = parseFloat(cartItem.variation_original_price || cartItem.product_normal_price);
                    const quantity = parseInt(cartItem.quantity);

                    if (!isNaN(discountedPrice) && !isNaN(originalPrice) && !isNaN(quantity)) {
                        const itemTotalPrice = discountedPrice * quantity;
                        totalPrice += itemTotalPrice;
                        const itemDiscount = (originalPrice - discountedPrice) * quantity;
                        totalDiscount += itemDiscount; // Calculate and accumulate discount

                        cartItemsWithDetails.push({
                            cartId: cartItem.cart_id,
                            product: cartItem,
                            quantity: cartItem.quantity,
                            total: itemTotalPrice.toFixed(2),
                            price: discountedPrice.toFixed(2),
                            variation_name: cartItem.variation_name,
                            variation_original_price: cartItem.variation_original_price ? parseFloat(cartItem.variation_original_price).toFixed(2) : null,
                            original_price: originalPrice.toFixed(2), // Add original price for potential display in item details
                            discount: itemDiscount.toFixed(2), // Add individual item discount
                        });
                    } else {
                        console.error('Error: Invalid price or quantity for cartId:', cartId);
                    }
                }
            }
        }

        res.render('checkout', {
            cartItems: cartItemsWithDetails,
            totalPrice: totalPrice.toFixed(2),
            totalDiscount: totalDiscount.toFixed(2), // Pass totalDiscount to the template
            user: req.session.user || null,
            categories: categories,
            originalShippingPrice: originalShippingPrice,
        });
    } catch (error) {
        console.error('Error fetching data for checkout:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

const ShippingMethod = require('./models/shippingMethod');

app.post('/api/get-shipping-price', async (req, res) => {
    try {
        const { deliveryMethod } = req.body;
        const shippingPrice = await ShippingMethod.getShippingPriceByName(deliveryMethod);

        if (shippingPrice !== null) {
            res.json({ success: true, shippingPrice: shippingPrice });
        } else {
            res.json({ success: false, message: `Delivery method "${deliveryMethod}" not found.` });
        }
    } catch (error) {
        console.error('Error getting shipping price:', error);
        res.status(500).json({ success: false, message: 'Failed to get shipping price.' });
    }
});

const apiRoutes = require('./routes/searchRoutes');
app.use('/api', apiRoutes);

app.use('/api/products', productRoutes);
const Cart = require('./models/cart');

app.post('/order-completed', async (req, res) => {
    try {
        const categories = await Category.getAllCategories();
        const user = req.session.user || null;

        if (!user) {
            return res.status(401).render('error', { message: 'Please log in before placing your order.' });
        }

        const { totalPrice, paymentMethod, cartItemIds } = req.body;

        const cartItems = await db.query(`
            SELECT
                sc.cart_id,
                sc.quantity,
                p.*,
                pv.variation_value AS variation_name,
                IFNULL(pv.discount_price, pv.price) AS variation_price,
                pv.price AS variation_original_price
            FROM shopping_cart sc
            JOIN products p ON sc.product_id = p.product_id
            LEFT JOIN product_variation pv ON sc.variation_id = pv.variation_id
            WHERE sc.cart_id IN (?) AND sc.user_id = ?
        `, [cartItemIds, user.user_id]);

        if (!cartItems || cartItems[0].length === 0) {
            return res.redirect('/');
        }

        let subtotalBeforeDiscount = 0;
        let totalDiscount = 0;
        const cartItemsWithDetails = cartItems[0];

        cartItemsWithDetails.forEach(item => {
            const normalPrice = parseFloat(item.variation_original_price || item.product_normal_price); // ใช้ราคาปกติของ Variation ก่อน
            const discountedPrice = parseFloat(item.variation_price || item.product_price_promotion || normalPrice); // ใช้ราคาส่วนลดของ Variation ก่อน
            const quantity = parseInt(item.quantity);

            subtotalBeforeDiscount += normalPrice * quantity;
            totalDiscount += (normalPrice - discountedPrice) * quantity;
        });

        const shipping_price = 0;
        const finalTotalPrice = subtotalBeforeDiscount - totalDiscount + shipping_price;
        const orderDate = new Date();

        // บันทึกข้อมูลลงในตาราง orders
        const orderResult = await db.query(`
            INSERT INTO orders (user_id, shipping_price, total_price, created_at)
            VALUES (?, ?, ?, ?)
        `, [user.user_id, shipping_price, finalTotalPrice, orderDate]);

        if (orderResult.affectedRows === 0) {
            return res.status(500).render('error', {
                message: 'There was an error saving the order information.'
            });
        }

        const [lastInsertIdResult] = await db.query("SELECT LAST_INSERT_ID() as orderId");
        const orderId = lastInsertIdResult[0].orderId;

        // บันทึกข้อมูลลงในตาราง sale_history โดยใช้ข้อมูลจากออเดอร์ที่เพิ่งสร้าง
        const saleHistoryResult = await db.query(`
            INSERT INTO sales_history (order_id, total_revenue, sold_at)
            VALUES (?, ?, ?)
        `, [orderId, finalTotalPrice, orderDate]);

        if (saleHistoryResult.affectedRows === 0) {
            console.error('Error saving order to sale_history');
        }

        for (const item of cartItemsWithDetails) {
            const price = parseFloat(item.variation_price || item.product_price_promotion || item.product_normal_price);
            const variationNameToInsert = item.variation_name || null;
            const insertQuery = `
                INSERT INTO order_details (order_id, product_id, variation, quantity, price, final_price)
                VALUES (?, ?, ?, ?, ?, ?)
            `;
            const insertValues = [orderId, item.product_id, variationNameToInsert, item.quantity, price, price * item.quantity];

            await db.query(insertQuery, insertValues);

            // ดึงข้อมูล variation เพื่อตรวจสอบ stock_quantity ปัจจุบัน
            const [variationResult] = await db.query(`
                SELECT variation_id, stock_quantity
                FROM product_variation
                WHERE product_id = ? AND variation_value = ?
            `, [item.product_id, item.variation_name]);

            if (variationResult && variationResult.length > 0) {
                const currentStock = variationResult[0].stock_quantity;
                const quantityPurchased = parseInt(item.quantity);

                if (!isNaN(currentStock) && !isNaN(quantityPurchased) && currentStock >= quantityPurchased) {
                    // อัปเดต stock_quantity ในตาราง product_variation
                    await db.query(`
                        UPDATE product_variation
                        SET stock_quantity = ?
                        WHERE variation_id = ?
                    `, [currentStock - quantityPurchased, variationResult[0].variation_id]);
                } else {
                    console.error(`Error: Insufficient stock for product_id: ${item.product_id}, variation: ${item.variation_name}`);
                }
            } else {
                console.error(`Error: Variation not found for product_id: ${item.product_id}, variation: ${item.variation_name}`);
            }
        }

        // ลบสินค้าออกจากตะกร้า
        await Cart.removeItems(cartItemIds, user.user_id);

        const orderDetails = {
            orderId: orderId,
            subtotal: subtotalBeforeDiscount.toFixed(2), // ราคาสินค้าเต็มรวมกัน
            shippingPrice: shipping_price.toFixed(2),
            discount: totalDiscount.toFixed(2), // ราคารวมส่วนลด
            totalPrice: finalTotalPrice.toFixed(2), // ราคาสุทธิ
            user: user,
            orderDate: orderDate.toISOString(),
            cartItems: cartItemsWithDetails.map(item => ({
                product: item,
                quantity: item.quantity,
                variation_name: item.variation_name,
                price: parseFloat(item.variation_price || item.product_price_promotion || item.product_normal_price).toFixed(2),
                original_price: parseFloat(item.variation_original_price || item.product_normal_price).toFixed(2),
            })),
        };

        res.render('order-completion', {
            user: user,
            categories: categories,
            orderDetails: orderDetails,
        });

    } catch (error) {
        console.error('Error completing order:', error);
        res.status(500).render('error', {
            message: 'There was an error processing your order and saving the information.',
            error: process.env.NODE_ENV === 'development' ? error : {}
        });
    }
});

app.get('/order-completed', async (req, res) => {
    try {
        const categories = await Category.getAllCategories();
        res.render('order-completion', {
            user: req.session.user || null,
            categories: categories,
            orderDetails: null
        });
    } catch (error) {
        console.error('Error loading order completion page:', error);
        res.status(500).render('error', {
            message: 'There was an error loading the order summary page.',
            error: process.env.NODE_ENV === 'development' ? error : {}
        });
    }
});

// เริ่มต้นเซิร์ฟเวอร์
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});