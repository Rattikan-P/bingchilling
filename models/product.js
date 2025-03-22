const db = require('../config/db');

class Product {
    // ดึงข้อมูลสินค้าทั้งหมด พร้อม category_name
    static async findAll() {
        const [rows] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
        `);
        return rows;
    }

    // ดึงข้อมูลสินค้าตาม ID พร้อม category_name
    static async findById(productId) {
        const [rows] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
            WHERE p.product_id = ?
        `, [productId]);
        return rows[0] || null;
    }

    // เพิ่มสินค้าใหม่
    static async create({ category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity }) {
        const [result] = await db.query(
            'INSERT INTO products (category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity]
        );
        return result.insertId;
    }

    // ดึงสินค้าล่าสุด 9 รายการ พร้อม category_name
    static async findNewArrivals() {
        const [rows] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
            ORDER BY p.created_at DESC 
            LIMIT 12
        `);
        return rows;
    }

    // ดึงสินค้าที่มีราคาลด พร้อม category_name
    static async findPriceDown() {
        try {
            const [rows] = await db.query(`
                SELECT p.*, c.category_name 
                FROM products p
                JOIN categories c ON p.category_id = c.category_id
                WHERE p.product_price_promotion IS NOT NULL AND p.product_price_promotion < p.product_normal_price
                LIMIT 12
            `);
            return rows;
        } catch (error) {
            console.error('Error fetching price down products:', error);
            throw error;
        }
    }

    // ดึงสินค้าตามหมวดหมู่ พร้อม category_name
    static async findByCategory(categoryId) {
        const [products] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
            WHERE p.category_id = ?
        `, [categoryId]);
        return products;
    }

    // ดึงสินค้าพร้อมแบ่งหน้า
    static async findWithPagination(limit, offset) {
        const [rows] = await db.query(`
            SELECT p.*, c.category_name 
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
            ORDER BY p.product_id DESC 
            LIMIT ? OFFSET ?
        `, [limit, offset]);
        return rows;
    }

    // นับจำนวนสินค้าทั้งหมด
    static async countAll() {
        const [[{ count }]] = await db.query(`SELECT COUNT(*) AS count FROM products`);
        return count;
    }

    static async findByCategoryWithPagination(categoryId, limit, offset) {
        try {
            const [results] = await db.query(
                `SELECT p.*, c.category_name 
                FROM products p
                JOIN categories c ON p.category_id = c.category_id 
                WHERE p.category_id = ? 
                LIMIT ? OFFSET ?`,
                [categoryId, limit, offset]
            );
            return results;
        } catch (error) {
            console.error('Error in findByCategoryWithPagination:', error);
            throw error;
        }
    }

    static async countByCategory(categoryId) {
        try {
            const [[{ count }]] = await db.query(
                'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
                [categoryId]
            );
            return count;
        } catch (error) {
            console.error('Error in countByCategory:', error);
            throw error;
        }
    }

    static async findVariationByProductId(productId) {
        const [rows] = await db.query('SELECT * FROM product_variation WHERE product_id = ?', [productId]);
        return rows;
    }

    // ดึงรายละเอียดสินค้า พร้อมรูปภาพและ variation
    static async getProductDetail(productId) {
        try {
            // ดึงข้อมูลสินค้าหลัก
            const [productRows] = await db.query(
                'SELECT * FROM products WHERE product_id = ?',
                [productId]
            );

            if (!productRows || productRows.length === 0) {
                return null;
            }

            const product = productRows[0];

            // ดึงรูปภาพจากตาราง product_images
            const [imageRows] = await db.query(
                'SELECT image_url FROM product_images WHERE product_id = ? ORDER BY sort_order',
                [productId]
            );

            // แปลงผลลัพธ์รูปภาพให้เป็น array
            const imageUrls = imageRows.map(img => img.image_url);
            product.product_images = imageUrls;

            // ดึงข้อมูล variation
            const [variationRows] = await db.query(
                'SELECT * FROM product_variations WHERE product_id = ?',
                [productId]
            );

            return {
                product,
                productVariations: variationRows
            };
        } catch (error) {
            console.error('Error fetching product details:', error);
            throw error;
        }
    }

    // Add this new method to check if a category has any products
    static async hasProductsInCategory(categoryId) {
        try {
            const [rows] = await db.query(
                'SELECT COUNT(*) AS product_count FROM products WHERE category_id = ?', 
                [categoryId]
            );
            
            // Return true if there are any products in the category, false otherwise
            return rows[0].product_count > 0;
        } catch (error) {
            console.error('Error checking products in category:', error);
            throw error;
        }
    }
}

module.exports = Product;
