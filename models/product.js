const db = require('../config/db');

class Product {
  // ดึงข้อมูลสินค้าทั้งหมด
  static async findAll() {
    const [rows] = await db.query('SELECT * FROM products');
    return rows;
  }

  // ดึงข้อมูลสินค้าตาม ID
  static async findById(productId) {
    const [rows] = await db.query('SELECT * FROM products WHERE product_id = ?', [productId]);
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

  // ดึงสินค้าล่าสุด 3 รายการ
  static async findNewArrivals() {
    const [rows] = await db.query('SELECT * FROM products ORDER BY created_at DESC LIMIT 3');
    if (!rows || rows.length === 0) {
      return [];
    }
    console.log('Rows from DB:', rows);
    return rows;
  }

  // ดึงสินค้าที่มีราคาลด
  static async findPriceDown() {
    try {
      const [rows] = await db.query('SELECT * FROM products WHERE product_price_promotion IS NOT NULL AND product_price_promotion < product_normal_price LIMIT 3');
      return rows;
    } catch (error) {
      console.error('Error fetching price down products:', error);
      throw error;
    }
  }

  // ดึงสินค้าตามหมวดหมู่
  static async findByCategory(categoryId) {
    const query = 'SELECT * FROM products WHERE category_id = ?';
    const [products] = await db.execute(query, [categoryId]);
    return products;
  }
}

module.exports = Product;
