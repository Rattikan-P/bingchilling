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

// Add file upload middleware
const fileUpload = require('express-fileupload');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload({
    limits: { fileSize: 50 * 1024 * 1024 },
    useTempFiles: true,
    createParentPath: true,
    parseNested: true,
    debug: false, // ปิด debug mode
    safeFileNames: true,
    preserveExtension: true
}));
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
// แก้ไขส่วนที่ดึงข้อมูลสินค้าใน routes หรือ app.js
// Enhanced product backend route to properly show discount_percentage and stock_quantity
// แก้ไข query ใน route /admin/product-backend ในไฟล์ app.js
// แก้ไข query ใน route /admin/product-backend เพื่อให้แสดงราคาที่ถูกต้อง
app.get("/admin/product-backend", async (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }

    try {
        // ดึงข้อมูลหมวดหมู่
        const categories = await Category.getAllCategories();

        // ดึงพารามิเตอร์จาก URL
        const page = parseInt(req.query.page) || 1;
        const selectedCategory = req.query.category || 'All';
        const searchQuery = req.query.search || '';
        const sortDirection = req.query.sort || 'asc';
        const itemsPerPage = 10;
        const offset = (page - 1) * itemsPerPage;

        let products = [];
        let totalProducts = 0;

        // แก้ไข query เพื่อดึงราคาต่ำสุดจากตัวเลือกของสินค้า
        const baseQuery = `
            SELECT 
                p.*,
                c.category_name,
                (
                    SELECT MIN(pv.price) 
                    FROM product_variation pv 
                    WHERE pv.product_id = p.product_id
                ) AS min_price,
                (
                    SELECT pv2.discount_percentage 
                    FROM product_variation pv2 
                    WHERE pv2.product_id = p.product_id 
                    ORDER BY pv2.price ASC LIMIT 1
                ) AS discount_percentage,
                (
                    SELECT pv3.stock_quantity 
                    FROM product_variation pv3 
                    WHERE pv3.product_id = p.product_id 
                    ORDER BY pv3.price ASC LIMIT 1
                ) AS stock_quantity
        `;

        // สร้าง query ตามเงื่อนไข
        if (selectedCategory && selectedCategory !== 'All') {
            if (searchQuery) {
                // ค้นหาสินค้าในหมวดหมู่ที่เลือกและตามคำค้นหา
                const query = `
                    ${baseQuery}
                    FROM 
                        products p
                    LEFT JOIN 
                        categories c ON p.category_id = c.category_id
                    WHERE 
                        p.category_id = ? AND p.product_name LIKE ?
                    ORDER BY 
                        p.product_name ${sortDirection === 'asc' ? 'ASC' : 'DESC'}
                    LIMIT ? OFFSET ?
                `;

                const [result] = await db.query(query, [selectedCategory, `%${searchQuery}%`, itemsPerPage, offset]);
                products = result;

                // นับจำนวนรายการทั้งหมดเพื่อแบ่งหน้า
                const [countResult] = await db.query(`
                    SELECT COUNT(*) as total
                    FROM products
                    WHERE category_id = ? AND product_name LIKE ?
                `, [selectedCategory, `%${searchQuery}%`]);

                totalProducts = countResult[0].total;
            } else {
                // ดึงสินค้าเฉพาะหมวดหมู่ที่เลือก
                const query = `
                    ${baseQuery}
                    FROM 
                        products p
                    LEFT JOIN 
                        categories c ON p.category_id = c.category_id
                    WHERE 
                        p.category_id = ?
                    ORDER BY 
                        p.product_name ${sortDirection === 'asc' ? 'ASC' : 'DESC'}
                    LIMIT ? OFFSET ?
                `;

                const [result] = await db.query(query, [selectedCategory, itemsPerPage, offset]);
                products = result;

                // นับจำนวนรายการทั้งหมดเพื่อแบ่งหน้า
                const [countResult] = await db.query(`
                    SELECT COUNT(*) as total
                    FROM products
                    WHERE category_id = ?
                `, [selectedCategory]);

                totalProducts = countResult[0].total;
            }
        } else {
            if (searchQuery) {
                // ค้นหาสินค้าตามคำค้นหาในทุกหมวดหมู่
                const query = `
                    ${baseQuery}
                    FROM 
                        products p
                    LEFT JOIN 
                        categories c ON p.category_id = c.category_id
                    WHERE 
                        p.product_name LIKE ?
                    ORDER BY 
                        p.product_name ${sortDirection === 'asc' ? 'ASC' : 'DESC'}
                    LIMIT ? OFFSET ?
                `;

                const [result] = await db.query(query, [`%${searchQuery}%`, itemsPerPage, offset]);
                products = result;

                // นับจำนวนรายการทั้งหมดเพื่อแบ่งหน้า
                const [countResult] = await db.query(`
                    SELECT COUNT(*) as total
                    FROM products
                    WHERE product_name LIKE ?
                `, [`%${searchQuery}%`]);

                totalProducts = countResult[0].total;
            } else {
                // ดึงสินค้าทั้งหมด
                const query = `
                    ${baseQuery}
                    FROM 
                        products p
                    LEFT JOIN 
                        categories c ON p.category_id = c.category_id
                    ORDER BY 
                        p.product_name ${sortDirection === 'asc' ? 'ASC' : 'DESC'}
                    LIMIT ? OFFSET ?
                `;

                const [result] = await db.query(query, [itemsPerPage, offset]);
                products = result;

                // นับจำนวนรายการทั้งหมดเพื่อแบ่งหน้า
                const [countResult] = await db.query(`
                    SELECT COUNT(*) as total
                    FROM products
                `);

                totalProducts = countResult[0].total;
            }
        }

        // อัปเดตราคาปกติและราคาโปรโมชัน (นำไปใช้ใน view)
        products.forEach(product => {
            if (product.min_price) {
                product.product_normal_price = product.min_price;
            }

            if (product.discount_percentage && product.discount_percentage !== '0') {
                product.product_price_promotion = product.min_price - (product.min_price * parseInt(product.discount_percentage) / 100);
            } else {
                product.product_price_promotion = null;
            }
        });

        // ส่งข้อมูลไปยัง template
        res.render("product-backend", {
            admin: req.session.admin,
            categories: categories,
            products: products,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / itemsPerPage),
            selectedCategory: selectedCategory,
            searchQuery: searchQuery,
            sortDirection: sortDirection
        });
    } catch (error) {
        console.error("Error fetching data for product backend:", error);
        res.status(500).send("Internal Server Error: " + error.message);
    }
});


// Route for editing products in back-end
// In app.js, find the route for editing products
app.get("/product-backend/edit/:productId", async (req, res) => {
    if (!req.session.admin) {
        return res.redirect("/login");
    }

    try {
        const productId = req.params.productId;

        // Fetch all variations for this product
        const [variationRows] = await db.query(`
            SELECT 
                variation_id, 
                variation_value, 
                stock_quantity, 
                price, 
                discount_percentage, 
                discount_price
            FROM 
                product_variation 
            WHERE 
                product_id = ?
            ORDER BY 
                CASE variation_value
                    WHEN 'Whole set' THEN 1
                    WHEN 'Single Box' THEN 2
                    ELSE 3
                END
        `, [productId]);

        // แยกประเภท variations
        const standardVariations = {
            'Whole set': null,
            'Single Box': null
        };

        const customVariations = [];

        // จัดกลุ่ม variations
        variationRows.forEach(variation => {
            if (variation.variation_value === 'Whole set') {
                standardVariations['Whole set'] = {
                    variation_id: variation.variation_id,
                    name: variation.variation_value,
                    amount: variation.stock_quantity,
                    price: variation.price,
                    discount: variation.discount_percentage
                };
            } else if (variation.variation_value === 'Single Box') {
                standardVariations['Single Box'] = {
                    variation_id: variation.variation_id,
                    name: variation.variation_value,
                    amount: variation.stock_quantity,
                    price: variation.price,
                    discount: variation.discount_percentage
                };
            } else {
                // variations อื่นๆ
                customVariations.push({
                    variation_id: variation.variation_id,
                    name: variation.variation_value,
                    amount: variation.stock_quantity,
                    price: variation.price,
                    discount: variation.discount_percentage
                });
            }
        });

        // Fetch product and other necessary data
        const [productRows] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_id = ?
        `, [productId]);

        const product = productRows[0];

        // Fetch all categories
        const [categories] = await db.query('SELECT * FROM categories');

        // Fetch additional product images
        const [product_images] = await db.query(
            'SELECT * FROM product_images WHERE product_id = ?',
            [productId]
        );

        // Render edit product page with variations
        res.render("product-backend-edit", {
            admin: req.session.admin,
            product: product,
            categories: categories,
            product_images: product_images || [],
            variations: variationRows, // ตัวนี้ส่งข้อมูล variation ทั้งหมด
            wholeSetVariation: standardVariations['Whole set'] || {},
            singleBoxVariation: standardVariations['Single Box'] || {},
            customVariations: customVariations,
            errors: []
        });
    } catch (error) {
        console.error("Error fetching product for edit:", error);
        res.status(500).send("Internal Server Error: " + error.message);
    }
});

// Improved route for updating product with variations
app.post("/product-backend/update/:productId", async (req, res) => {
    // Check if user is logged in as admin
    if (!req.session.admin) {
        return res.redirect("/login");
    }

    const productId = req.params.productId;
    const uploadDir = path.join(__dirname, 'public/uploads/products');

    // Check if uploads/products folder exists, create if not
    if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
    }

    try {
        // แสดงข้อมูลทั้งหมดที่ได้รับจาก request เพื่อตรวจสอบ
        console.log('Request body keys:', Object.keys(req.body));
        console.log('Files received:', req.files ? Object.keys(req.files) : 'No files');

        // ถ้ามีไฟล์ แสดงข้อมูลเพิ่มเติมเกี่ยวกับไฟล์
        if (req.files) {
            const fileDetails = {};
            Object.keys(req.files).forEach(key => {
                if (Array.isArray(req.files[key])) {
                    fileDetails[key] = `Array of ${req.files[key].length} files`;
                } else {
                    fileDetails[key] = req.files[key].name;
                }
            });
            console.log('File details:', fileDetails);
        }

        // ดึงข้อมูลจาก form
        const {
            category_id,
            product_name,
            current_image,
            existing_image_ids,
            variations_to_delete
        } = req.body;

        // ฟังก์ชันบันทึกรูปภาพ
        const saveImage = async (fileObject, namePrefix) => {
            try {
                const timestamp = Date.now();
                const random = Math.floor(Math.random() * 10000);
                const fileName = `${namePrefix}_${timestamp}_${random}.jpg`;
                const filePath = path.join(uploadDir, fileName);

                await fileObject.mv(filePath);
                console.log(`Saved image to ${filePath}`);

                return `/public/uploads/products/${fileName}`;
            } catch (error) {
                console.error('Error saving image:', error);
                // ไม่ throw error เพื่อให้ทำงานต่อได้
                return null;
            }
        };

        // ตรวจสอบข้อมูลพื้นฐาน
        if (!product_name || product_name.trim() === '') {
            throw new Error('Product name is required and cannot be empty');
        }

        // เริ่ม transaction
        await db.query('START TRANSACTION');

        // อัพเดทข้อมูลสินค้าในตาราง products
        const updateFields = [];
        const updateValues = [];

        // ข้อมูลพื้นฐานที่ต้องอัพเดทเสมอ
        updateFields.push('category_id = ?');
        updateValues.push(category_id || null);

        updateFields.push('product_name = ?');
        updateValues.push(product_name.trim());

        // บันทึกรูปหลักของสินค้า
        if (req.files && req.files.product_images) {
            try {
                const mainImage = req.files.product_images;
                const savedPath = await saveImage(mainImage, `product_${productId}_main`);

                if (savedPath) {
                    updateFields.push('product_images = ?');
                    updateValues.push(savedPath);
                    console.log('Updated main product image:', savedPath);
                }
            } catch (error) {
                console.error('Error saving main product image:', error);
            }
        }

        // บันทึกรูปคำอธิบายสินค้า
        if (req.files && req.files.product_description) {
            try {
                const descImage = req.files.product_description;
                const savedPath = await saveImage(descImage, `product_${productId}_desc`);

                if (savedPath) {
                    updateFields.push('product_description = ?');
                    updateValues.push(savedPath);
                    console.log('Updated product description image:', savedPath);
                }
            } catch (error) {
                console.error('Error saving product description image:', error);
            }
        }

        // เพิ่ม ID ของสินค้าสำหรับการอัพเดท
        updateValues.push(productId);

        // อัพเดทข้อมูลในตาราง products
        if (updateFields.length > 0) {
            const updateQuery = `UPDATE products SET ${updateFields.join(', ')} WHERE product_id = ?`;
            console.log('Products update query:', updateQuery);

            await db.query(updateQuery, updateValues);
            console.log('Updated product information successfully');
        }

        // ตรวจสอบหาก variations_to_delete มีค่า
        if (variations_to_delete) {
            const variationsToDelete = variations_to_delete.split(',').filter(id => id);

            if (variationsToDelete.length > 0) {
                await db.query(
                    'DELETE FROM product_variation WHERE variation_id IN (?) AND product_id = ?',
                    [variationsToDelete, productId]
                );
                console.log(`ลบ variations จำนวน ${variationsToDelete.length} รายการ`);
            }
        }

        // ดึงข้อมูล variations จาก req.body
        const variations = [];

        // ตรวจสอบรูปแบบของข้อมูล variations ที่ส่งมา
        if (req.body.variations) {
            if (Array.isArray(req.body.variations)) {
                for (const variation of req.body.variations) {
                    variations.push(variation);
                }
            } else {
                // กรณีส่งเป็น object
                for (const key in req.body.variations) {
                    variations.push(req.body.variations[key]);
                }
            }
        }

        // จัดการกับ variations
        for (const variation of variations) {
            // ข้ามหากไม่มีข้อมูล
            if (!variation || !variation.name) continue;

            const variationName = variation.name;
            const amount = parseInt(variation.amount) || 0;
            const price = parseFloat(variation.price) || 0;
            const discountPercentage = variation.discount || '0';
            let discountPrice;

            // ถ้าไม่มีส่วนลด ให้ใช้ราคาเต็ม
            if (parseInt(discountPercentage) === 0) {
                discountPrice = price;
            } else {
                // คำนวณราคาส่วนลดและปัดเศษให้เป็นทศนิยม 2 ตำแหน่ง
                discountPrice = parseFloat((price - (price * parseInt(discountPercentage) / 100)).toFixed(2));
            }

            // ตรวจสอบว่าเป็น variation ที่มีอยู่แล้วหรือสร้างใหม่
            if (variation.variation_id) {
                // อัพเดท variation ที่มีอยู่แล้ว
                await db.query(
                    `UPDATE product_variation 
                     SET variation_value = ?, stock_quantity = ?, price = ?, 
                         discount_percentage = ?, discount_price = ? 
                     WHERE variation_id = ? AND product_id = ?`,
                    [
                        variationName,
                        amount,
                        price,
                        discountPercentage,
                        discountPrice,
                        variation.variation_id,
                        productId
                    ]
                );
                console.log(`อัพเดท variation ID ${variation.variation_id} สำเร็จ`);
            } else {
                // สร้าง variation ใหม่
                await db.query(
                    `INSERT INTO product_variation 
                     (product_id, variation_value, stock_quantity, price, discount_percentage, discount_price) 
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [
                        productId,
                        variationName,
                        amount,
                        price,
                        discountPercentage,
                        discountPrice
                    ]
                );
                console.log(`เพิ่ม variation ใหม่ "${variationName}" สำเร็จ`);
            }
        }

        // ---- จัดการกับการอัพเดท thumbnail ที่มีอยู่แล้ว ----
        if (req.files) {
            // ตรวจหาไฟล์ที่มีชื่อขึ้นต้นด้วย update_thumbnail_
            const updateThumbnailKeys = Object.keys(req.files).filter(key =>
                key.startsWith('update_thumbnail_')
            );

            console.log('Found keys for updating thumbnails:', updateThumbnailKeys);

            for (const key of updateThumbnailKeys) {
                try {
                    // ดึง ID ของรูปภาพจากชื่อไฟล์ (update_thumbnail_123 -> 123)
                    const imageId = key.split('_').pop();

                    if (imageId && !isNaN(imageId)) {
                        const thumbnailFile = req.files[key];
                        const savedPath = await saveImage(thumbnailFile, `product_${productId}_thumb_update`);

                        if (savedPath) {
                            await db.query(
                                'UPDATE product_images SET product_img_list = ? WHERE product_img_id = ? AND product_id = ?',
                                [savedPath, imageId, productId]
                            );

                            console.log(`อัพเดท thumbnail ID: ${imageId} สำเร็จ`);
                        }
                    }
                } catch (error) {
                    console.error(`Error updating thumbnail with key ${key}:`, error);
                }
            }
        }

        // 2. จัดการกับ thumbnail ใหม่
        if (req.files) {
            console.log('All files received:', Object.keys(req.files));
            console.log('Full req.files object:', req.files);
            console.log('Full req.body object:', req.body);

            // ตรวจสอบ new_product_thumbnail_image
            const newThumbnailFiles = req.files['new_product_thumbnail_image'];

            if (newThumbnailFiles) {
                // แปลงให้เป็น array เสมอ
                const thumbnailArray = Array.isArray(newThumbnailFiles)
                    ? newThumbnailFiles
                    : [newThumbnailFiles];

                console.log(`Found ${thumbnailArray.length} new thumbnail files`);

                for (const thumbnailFile of thumbnailArray) {
                    try {
                        // บันทึกรูป thumbnail
                        const savedPath = await saveImage(
                            thumbnailFile,
                            `product_${productId}_new_thumb_${Date.now()}`
                        );

                        if (savedPath) {
                            // บันทึกข้อมูลรูปลงฐานข้อมูล
                            await db.query(
                                'INSERT INTO product_images (product_id, product_img_list) VALUES (?, ?)',
                                [productId, savedPath]
                            );

                            console.log(`Added new thumbnail: ${savedPath}`);
                        }
                    } catch (thumbnailError) {
                        console.error('Error processing new thumbnail:', thumbnailError);
                    }
                }
            } else {
                console.log('No new_product_thumbnail_image files found');
            }
        }

        // อัพเดตราคาสินค้าจาก variations
        try {
            await Product.updateProductPrices(productId);
            console.log(`อัพเดตราคาสินค้า ID ${productId} จาก variations สำเร็จ`);
        } catch (priceUpdateError) {
            console.error(`เกิดข้อผิดพลาดในการอัพเดตราคาสินค้า:`, priceUpdateError);
            // ไม่ทำให้เกิดข้อผิดพลาดในขั้นตอนนี้ เพื่อให้สามารถทำขั้นตอนอื่นต่อไปได้
        }

        // ยืนยันการทำรายการทั้งหมด
        await db.query('COMMIT');

        // กลับไปยังหน้ารายการสินค้า
        return res.redirect('/admin/product-backend');
    } catch (error) {
        // ยกเลิกการทำรายการทั้งหมดหากเกิดข้อผิดพลาด
        await db.query('ROLLBACK');

        console.error('Error updating product:', error);

        // ดึงข้อมูลสินค้าเพื่อแสดงในหน้า edit อีกครั้ง
        try {
            const [productRows] = await db.query(`
                SELECT p.*, c.category_name 
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.category_id
                WHERE p.product_id = ?
            `, [productId]);

            const product = productRows[0];

            // ดึงข้อมูล variations
            const [variationRows] = await db.query(`
                SELECT 
                    variation_id, 
                    variation_value, 
                    stock_quantity, 
                    price, 
                    discount_percentage, 
                    discount_price
                FROM 
                    product_variation 
                WHERE 
                    product_id = ?
                ORDER BY 
                    CASE variation_value
                        WHEN 'Whole set' THEN 1
                        WHEN 'Single Box' THEN 2
                        ELSE 3
                    END
            `, [productId]);

            // แยกประเภท variations
            const standardVariations = {
                'Whole set': null,
                'Single Box': null
            };

            const customVariations = [];

            // จัดกลุ่ม variations
            variationRows.forEach(variation => {
                if (variation.variation_value === 'Whole set') {
                    standardVariations['Whole set'] = {
                        variation_id: variation.variation_id,
                        name: variation.variation_value,
                        amount: variation.stock_quantity,
                        price: variation.price,
                        discount: variation.discount_percentage
                    };
                } else if (variation.variation_value === 'Single Box') {
                    standardVariations['Single Box'] = {
                        variation_id: variation.variation_id,
                        name: variation.variation_value,
                        amount: variation.stock_quantity,
                        price: variation.price,
                        discount: variation.discount_percentage
                    };
                } else {
                    // variations อื่นๆ
                    customVariations.push({
                        variation_id: variation.variation_id,
                        name: variation.variation_value,
                        amount: variation.stock_quantity,
                        price: variation.price,
                        discount: variation.discount_percentage
                    });
                }
            });

            // ดึงข้อมูลหมวดหมู่
            const [categories] = await db.query('SELECT * FROM categories');

            // ดึงข้อมูลรูปเพิ่มเติม
            const [product_images] = await db.query(
                'SELECT * FROM product_images WHERE product_id = ?',
                [productId]
            );

            // แสดงหน้า edit พร้อมข้อความผิดพลาด
            return res.render('product-backend-edit', {
                admin: req.session.admin,
                product,
                categories,
                product_images: product_images || [],
                variations: variationRows,
                wholeSetVariation: standardVariations['Whole set'] || {},
                singleBoxVariation: standardVariations['Single Box'] || {},
                customVariations: customVariations,
                errors: [error.message || 'เกิดข้อผิดพลาดในการอัพเดทสินค้า']
            });
        } catch (renderError) {
            console.error('Error rendering edit page after update error:', renderError);
            return res.status(500).send('Error updating product: ' + error.message);
        }
    }
});

// แสดงหน้าเพิ่มสินค้า
app.get('/admin/product-backend/add', async (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }

    try {
        const categories = await Category.getAllCategories();
        
        res.render('product-backend-add', {
            admin: req.session.admin,
            categories: categories,
            product: {},
            product_images: [],
            errors: []
        });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

// รับข้อมูลจากฟอร์มเพิ่มสินค้า
// แก้ไขเป็น
// route สำหรับการบันทึกข้อมูลสินค้าใหม่พร้อม variations
app.post('/admin/product-backend/create', async (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }

    try {
        // แสดงข้อมูลจากฟอร์มเพื่อตรวจสอบ
        console.log('Form data received:', req.body);
        console.log('Files received:', req.files);

        // ดึงข้อมูลจากฟอร์ม
        const {
            category_id,
            product_name,
            all_variations // รับข้อมูล variations ในรูปแบบ JSON string
        } = req.body;

        // แปลง all_variations จาก JSON string เป็น array ของ objects
        let variations = [];
        if (all_variations) {
            try {
                variations = JSON.parse(all_variations);
                console.log('Parsed variations data:', variations);
            } catch (e) {
                console.error('Error parsing variations JSON:', e);
            }
        }

        // กรณีไม่มีข้อมูล all_variations ให้ตรวจสอบหารูปแบบอื่น
        if (variations.length === 0 && req.body.variations) {
            console.log('Using alternative variations format');

            // ตรวจสอบวิธีการส่งข้อมูล variations
            if (typeof req.body.variations === 'object') {
                variations = Object.values(req.body.variations);
            } else {
                console.log('Raw variations data:', req.body.variations);
            }
        }

        // ตรวจสอบค่าที่จำเป็น
        if (!product_name) {
            throw new Error('Product name is required');
        }

        // ตรวจสอบว่ามี variation อย่างน้อย 2 รายการ (Whole set และ Single Box)
        const hasWholeSet = variations.some(v => v.name === 'Whole set');
        const hasSingleBox = variations.some(v => v.name === 'Single Box');

        if (!hasWholeSet || !hasSingleBox) {
            throw new Error('Both Whole set and Single Box variations are required');
        }

        // สร้างโฟลเดอร์สำหรับอัปโหลดรูปภาพสินค้า (ถ้ายังไม่มี)
        const uploadDir = path.join(__dirname, 'public/uploads/products');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        // ใช้ราคาของ Whole set เป็นราคาพื้นฐานของสินค้า
        let product_normal_price = 0;

        // หาข้อมูล Whole set จาก variations
        const wholeSetVariation = variations.find(v => v.name === 'Whole set');
        if (wholeSetVariation && wholeSetVariation.price) {
            product_normal_price = parseFloat(wholeSetVariation.price) || 0;
        }

        // เริ่ม transaction
        await db.query('START TRANSACTION');

        // บันทึกข้อมูลสินค้าหลัก
        const productData = {
            category_id: category_id || null,
            product_name: product_name,
            product_description: null,
            product_normal_price: product_normal_price,
            product_price_promotion: null,
            product_images: null
        };

        // จัดการรูปภาพหลักของสินค้า
        if (req.files && req.files.product_images) {
            const mainImage = req.files.product_images;
            const mainImageName = `product_main_${Date.now()}.jpg`;
            const mainImagePath = path.join(uploadDir, mainImageName);

            await mainImage.mv(mainImagePath);
            productData.product_images = `/public/uploads/products/${mainImageName}`;
        }

        // จัดการรูปภาพคำอธิบายสินค้า
        if (req.files && req.files.product_description) {
            const descImage = req.files.product_description;
            const descImageName = `product_desc_${Date.now()}.jpg`;
            const descImagePath = path.join(uploadDir, descImageName);

            await descImage.mv(descImagePath);
            productData.product_description = `/public/uploads/products/${descImageName}`;
        }

        // บันทึกสินค้าหลัก
        const [result] = await db.query(
            'INSERT INTO products (category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images) VALUES (?, ?, ?, ?, ?, ?)',
            [
                productData.category_id,
                productData.product_name,
                productData.product_description,
                productData.product_normal_price,
                productData.product_price_promotion,
                productData.product_images
            ]
        );

        const productId = result.insertId;

        // บันทึกข้อมูล variations ลงในตาราง product_variation
        for (const variation of variations) {
            if (variation && variation.name) {
                // ตรวจสอบและแปลงข้อมูล
                const price = parseFloat(variation.price) || 0;

                // แปลง discount_percentage ให้เป็นสตริงที่ถูกต้องตาม enum
                let discount_percentage = '0'; // ค่าเริ่มต้นเป็นสตริง '0'
                if (variation.discount !== undefined && variation.discount !== null) {
                    // แปลงให้เป็นสตริงและตรวจสอบว่าตรงกับค่าที่อนุญาตหรือไม่
                    const discountStr = variation.discount.toString();
                    if (['0', '5', '10'].includes(discountStr)) {
                        discount_percentage = discountStr;
                    }
                }

                // คำนวณจากสตริงกลับเป็นตัวเลขก่อน
                const discountPercentNumber = parseInt(discount_percentage);
                const discount_price = price - (price * discountPercentNumber / 100);
                const stock_quantity = parseInt(variation.amount) || 0; // ต้องกำหนดค่าตรงนี้

                // บันทึกลงในตาราง product_variation
                const [variationResult] = await db.query(
                    'INSERT INTO product_variation (product_id, variation_value, stock_quantity, price, discount_percentage, discount_price) VALUES (?, ?, ?, ?, ?, ?)',
                    [
                        productId,
                        variation.name,
                        stock_quantity,
                        price,
                        discount_percentage,
                        discount_price
                    ]
                );

                console.log(`บันทึกข้อมูล variation: ${variation.name}, amount=${stock_quantity}, price=${price}, discount=${discount_percentage}%, discount_price=${discount_price}`);
            }
        }

        // เพิ่มการเรียกใช้ฟังก์ชันอัปเดตราคาตรงนี้
        await Product.updateProductPrices(productId);
        // จัดการรูปภาพ thumbnails
        if (req.files) {
            console.log('เริ่มประมวลผลรูปภาพ thumbnail...');

            // ตรวจสอบแต่ละ thumbnail
            for (let i = 0; i < 5; i++) {
                const thumbnailKey = `product_thumbnail_${i}`;

                if (req.files[thumbnailKey]) {
                    console.log(`พบไฟล์ thumbnail ${i}`);
                    const thumbnailFile = req.files[thumbnailKey];
                    const thumbnailName = `product_${productId}_thumb_${i}_${Date.now()}.jpg`;
                    const thumbnailPath = path.join(uploadDir, thumbnailName);

                    try {
                        // บันทึกไฟล์
                        await thumbnailFile.mv(thumbnailPath);
                        console.log(`บันทึกไฟล์ thumbnail ${i} สำเร็จ`);

                        // บันทึกข้อมูลลงฐานข้อมูล
                        const [insertResult] = await db.query(
                            'INSERT INTO product_images (product_id, product_img_list) VALUES (?, ?)',
                            [productId, `/public/uploads/products/${thumbnailName}`]
                        );

                        console.log(`บันทึกข้อมูล thumbnail ${i} ลงฐานข้อมูลสำเร็จ: ${insertResult.insertId}`);
                    } catch (error) {
                        console.error(`เกิดข้อผิดพลาดในการประมวลผล thumbnail ${i}:`, error);
                    }
                }
            }

            // ตรวจสอบ additional thumbnails (ถ้ามี)
            if (req.files['product_thumbnail_additional[]']) {
                let additionalFiles = req.files['product_thumbnail_additional[]'];
                if (!Array.isArray(additionalFiles)) {
                    additionalFiles = [additionalFiles];
                }

                for (let i = 0; i < additionalFiles.length; i++) {
                    const file = additionalFiles[i];
                    const fileName = `product_${productId}_additional_${i}_${Date.now()}.jpg`;
                    const filePath = path.join(uploadDir, fileName);

                    try {
                        await file.mv(filePath);
                        console.log(`บันทึกไฟล์ additional thumbnail ${i} สำเร็จ`);

                        await db.query(
                            'INSERT INTO product_images (product_id, product_img_list) VALUES (?, ?)',
                            [productId, `/public/uploads/products/${fileName}`]
                        );
                    } catch (error) {
                        console.error(`เกิดข้อผิดพลาดในการประมวลผล additional thumbnail ${i}:`, error);
                    }
                }
            }
        }

        // ยืนยันการทำธุรกรรมทั้งหมด
        await db.query('COMMIT');
        console.log(`สร้างสินค้า "${product_name}" พร้อม ${variations.length} variations สำเร็จ`);

        // กลับไปยังหน้ารายการสินค้า
        return res.redirect('/admin/product-backend');
    } catch (error) {
        // กรณีเกิดข้อผิดพลาด ยกเลิกการทำธุรกรรมทั้งหมด
        await db.query('ROLLBACK');
        console.error('Error creating product:', error);

        try {
            const categories = await Category.getAllCategories();
            res.render('product-backend-add', {
                admin: req.session.admin,
                categories: categories,
                product: {},
                product_images: [],
                errors: [error.message || 'เกิดข้อผิดพลาดในการสร้างสินค้า']
            });
        } catch (err) {
            console.error('Error rendering form after product creation error:', err);
            res.status(500).send('Internal Server Error');
        }
    }
});

app.delete("/api/products/:productId", async (req, res) => {
    if (!req.session.admin) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    const productId = req.params.productId;

    try {
        // ตรวจสอบว่ามีสินค้านี้หรือไม่
        const [productResult] = await db.query(
            'SELECT product_images, product_description FROM products WHERE product_id = ?',
            [productId]
        );

        if (productResult.length === 0) {
            return res.status(404).json({ error: "Product not found" });
        }

        const product = productResult[0];

        // เก็บรายการรูปภาพที่ต้องลบ
        const imagesToDelete = [];

        // เพิ่มรูปหลักของสินค้า
        if (product.product_images) {
            imagesToDelete.push(product.product_images);
        }

        // เพิ่มรูปคำอธิบายสินค้า
        if (product.product_description) {
            imagesToDelete.push(product.product_description);
        }

        // ค้นหาและเพิ่มรูปภาพเพิ่มเติม
        const [additionalImages] = await db.query(
            'SELECT product_img_list FROM product_images WHERE product_id = ?',
            [productId]
        );

        additionalImages.forEach(img => {
            if (img.product_img_list) {
                imagesToDelete.push(img.product_img_list);
            }
        });

        // ฟังก์ชันลบไฟล์
        const deleteFile = async (filePath) => {
            try {
                // แปลงพาธสัมพัทธ์เป็นพาธสมบูรณ์
                const absolutePath = path.join(__dirname, 'public', filePath.replace('/public', ''));

                // ตรวจสอบและลบไฟล์
                if (await fs.promises.access(absolutePath).then(() => true).catch(() => false)) {
                    await fs.promises.unlink(absolutePath);
                    console.log(`ลบไฟล์: ${absolutePath}`);
                }
            } catch (error) {
                console.error(`เกิดข้อผิดพลาดในการลบไฟล์: ${filePath}`, error);
            }
        };

        // ลบไฟล์รูปภาพทั้งหมด
        for (const imagePath of imagesToDelete) {
            await deleteFile(imagePath);
        }

        // ลบข้อมูลรูปภาพเพิ่มเติม
        await db.query('DELETE FROM product_images WHERE product_id = ?', [productId]);

        // ลบข้อมูลการแปรผันสินค้า
        await db.query('DELETE FROM product_variation WHERE product_id = ?', [productId]);

        // ลบสินค้าออกจากตาราง products
        const [deleteResult] = await db.query('DELETE FROM products WHERE product_id = ?', [productId]);

        // ตรวจสอบว่าลบสำเร็จหรือไม่
        if (deleteResult.affectedRows > 0) {
            res.json({
                success: true,
                message: 'ลบสินค้าและไฟล์ที่เกี่ยวข้องเรียบร้อยแล้ว'
            });
        } else {
            res.status(404).json({
                success: false,
                message: 'ไม่พบสินค้าที่ต้องการลบ'
            });
        }
    } catch (error) {
        console.error('เกิดข้อผิดพลาดในการลบสินค้า:', error);
        res.status(500).json({
            success: false,
            message: 'เกิดข้อผิดพลาดในการลบสินค้า',
            error: process.env.NODE_ENV === 'development' ? error.message : 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์'
        });
    }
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