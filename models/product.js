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

// เพิ่มในไฟล์ models/product.js ของ back end
// เพิ่มในไฟล์ models/product.js

// ดึงสินค้าพร้อมแบ่งหน้าและเรียงลำดับตามชื่อ
static async findWithPaginationSorted(sortDirection, limit, offset) {
    const order = sortDirection === 'desc' ? 'DESC' : 'ASC';
    const [rows] = await db.query(`
        SELECT p.*, c.category_name 
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        ORDER BY p.product_name ${order}
        LIMIT ? OFFSET ?
    `, [limit, offset]);
    return rows;
}

// ค้นหาสินค้าตามชื่อและเรียงลำดับ
static async searchByNameSorted(searchTerm, sortDirection, limit, offset) {
    const order = sortDirection === 'desc' ? 'DESC' : 'ASC';
    const [rows] = await db.query(`
        SELECT p.*, c.category_name 
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        WHERE p.product_name LIKE ?
        ORDER BY p.product_name ${order}
        LIMIT ? OFFSET ?
    `, [`%${searchTerm}%`, limit, offset]);
    return rows;
}

// ดึงสินค้าตามหมวดหมู่พร้อมแบ่งหน้าและเรียงลำดับ
static async findByCategoryWithPaginationSorted(categoryId, sortDirection, limit, offset) {
    const order = sortDirection === 'desc' ? 'DESC' : 'ASC';
    const [rows] = await db.query(`
        SELECT p.*, c.category_name 
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        WHERE p.category_id = ?
        ORDER BY p.product_name ${order}
        LIMIT ? OFFSET ?
    `, [categoryId, limit, offset]);
    return rows;
}

// ค้นหาสินค้าตามหมวดหมู่และชื่อ พร้อมเรียงลำดับ
static async searchByCategoryAndNameSorted(categoryId, searchTerm, sortDirection, limit, offset) {
    const order = sortDirection === 'desc' ? 'DESC' : 'ASC';
    const [rows] = await db.query(`
        SELECT p.*, c.category_name 
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        WHERE p.category_id = ? AND p.product_name LIKE ?
        ORDER BY p.product_name ${order}
        LIMIT ? OFFSET ?
    `, [categoryId, `%${searchTerm}%`, limit, offset]);
    return rows;
}

// ในไฟล์ models/product.js
static async create(productData) {
    try {
      const [result] = await db.query(
        'INSERT INTO products (category_id, product_name, product_normal_price, discount_percentage, stock_quantity, product_images, product_description) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          productData.category_id,
          productData.product_name,
          productData.product_normal_price,
          productData.discount_percentage || 0,
          productData.stock_quantity || 0,
          productData.product_images || null,
          productData.product_description || null
        ]
      );
      
      return result.insertId;
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  // ฟังก์ชันสำหรับดึงข้อมูลสินค้าพร้อม variation
static async findByIdWithVariation(productId) {
    try {
      const [productRows] = await db.query(
        `SELECT p.*, c.category_name 
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.category_id
         WHERE p.product_id = ?`,
        [productId]
      );
  
      if (!productRows || productRows.length === 0) {
        return null;
      }
  
      const product = productRows[0];
  
      // ดึงข้อมูล variation
      const [variationRows] = await db.query(
        `SELECT * FROM product_variation 
         WHERE product_id = ?`,
        [productId]
      );
  
      if (variationRows && variationRows.length > 0) {
        product.variations = variationRows;
        // กำหนดค่า variation หลักให้กับสินค้า
        const defaultVariation = variationRows.find(v => v.variation_value === 'Default') || variationRows[0];
        product.stock_quantity = defaultVariation.stock_quantity;
        product.variation_value = defaultVariation.variation_value;
        product.discount_percentage = defaultVariation.discount_percentage;
      } else {
        product.variations = [];
        product.stock_quantity = 0;
        product.variation_value = 'Default';
        product.discount_percentage = 0;
      }
  
      return product;
    } catch (error) {
      console.error('Error in findByIdWithVariation:', error);
      throw error;
    }
  }

// อัพเดทราคาสินค้าในตาราง products ตามข้อมูลในตาราง product_variation
static async updateProductPrices(productId) {
    try {
        // ดึงการเชื่อมต่อฐานข้อมูล
        const db = require('../config/db');
        
        // หาราคาต่ำสุดจากตาราง product_variation สำหรับสินค้านี้
        const [minPriceResult] = await db.query(`
            SELECT MIN(price) as min_price
            FROM product_variation
            WHERE product_id = ?
        `, [productId]);
        
        // ดึงค่าราคาต่ำสุด หรือกำหนดเป็น 0 ถ้าไม่พบ
        const minPrice = minPriceResult[0]?.min_price || 0;
        
        // หาราคาและเปอร์เซ็นต์ส่วนลดจาก variation ที่มีราคาต่ำสุด
        const [minVariationResult] = await db.query(`
            SELECT price, discount_percentage, discount_price
            FROM product_variation
            WHERE product_id = ? AND price = ?
            LIMIT 1
        `, [productId, minPrice]);
        
        // คำนวณราคาโปรโมชั่นและเช็คส่วนลด
        let promotionalPrice = null;
        
        if (minVariationResult && minVariationResult.length > 0) {
            const variation = minVariationResult[0];
            
            // ตรวจสอบ discount_percentage ว่าเป็น '0' หรือไม่
            if (variation.discount_percentage && variation.discount_percentage !== '0') {
                // กรณีไม่ใช่ '0' ให้คำนวณราคาโปรโมชั่น
                promotionalPrice = variation.discount_price || 
                    (variation.price - (variation.price * parseInt(variation.discount_percentage) / 100));
            } else {
                // กรณีเป็น '0' หรือไม่มีค่า ให้กำหนด promotionalPrice เป็น null
                promotionalPrice = null;
            }
        }
        
        // อัพเดทข้อมูลสินค้าในตาราง products
        await db.query(`
            UPDATE products
            SET product_normal_price = ?,
                product_price_promotion = ?
            WHERE product_id = ?
        `, [minPrice, promotionalPrice, productId]);
        
        console.log(`Updated product ID ${productId}: Normal Price = ${minPrice}, Promotional Price = ${promotionalPrice}`);

        return { minPrice, promotionalPrice };
    } catch (error) {
        console.error(`An error occurred while updating product ID ${productId}:`, error);
        throw error;
    }
}
}

module.exports = Product;
