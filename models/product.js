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

  // ดึงสินค้าล่าสุด 2 รายการ
  static async findNewArrivals() {
    const [rows] = await db.query('SELECT * FROM products ORDER BY created_at DESC LIMIT 2;');
    if (!rows || rows.length === 0) {
      return []; // หรืออาจจะส่งค่า null หรือ error
    }
    console.log('Rows from DB:', rows);
    return rows;
  }

}
module.exports = Product;
