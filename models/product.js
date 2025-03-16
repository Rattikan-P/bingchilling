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
    return rows[0];
  }

  // เพิ่มสินค้าใหม่
  static async create({ category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity }) {
    const [result] = await db.query(
      'INSERT INTO products (category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [category_id, product_name, product_description, product_normal_price, product_price_promotion, product_images, stock_quantity]
    );
    return result.insertId;
  }

  // ดึงสินค้าล่าสุด 3 รายการ พร้อม category_name
  static async findNewArrivals() {
    const [rows] = await db.query(`
      SELECT p.*, c.category_name 
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      ORDER BY p.created_at DESC 
      LIMIT 9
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
        LIMIT 9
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
          `SELECT products.*, categories.category_name 
           FROM products 
           JOIN categories ON products.category_id = categories.category_id 
           WHERE products.category_id = ? 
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

}



module.exports = Product;
