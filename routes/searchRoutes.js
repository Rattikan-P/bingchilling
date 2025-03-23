const express = require('express');
const router = express.Router();
const db = require('../config/db');
const Category = require('../models/category');

// API สำหรับดึงสินค้าขายดี
router.get('/best-selling-products', async (req, res) => { 

    try {
      // SQL query สำหรับดึงสินค้าที่ขายดีที่สุดโดยเรียงตามจำนวนที่ขายได้
      const query = `
        SELECT p.product_id, p.product_name, p.product_images, 
               SUM(od.quantity) as total_sold
        FROM order_details od
        JOIN products p ON od.product_id = p.product_id
        GROUP BY p.product_id, p.product_name, p.product_images
        ORDER BY total_sold DESC
        LIMIT 2
      `;
      
      const [results] = await db.query(query);
      res.json(results);
    } catch (error) {
        console.error('Error fetching best-selling products:', error);
        res.status(500).json({ 
          error: 'Failed to fetch best-selling products',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
      }
  });
  
// API สำหรับค้นหาสินค้าตามชื่อ
router.get('/search', async (req, res) => {
  try {
    const searchQuery = req.query.q;
    
    if (!searchQuery || searchQuery.trim() === '') {
      return res.json([]);
    }
    
    const query = `
      SELECT 
        product_id, 
        product_name, 
        product_images, 
        product_normal_price, 
        product_price_promotion
      FROM products
      WHERE product_name LIKE ?
      ORDER BY 
        CASE WHEN product_name LIKE ? THEN 0
             WHEN product_name LIKE ? THEN 1
             ELSE 2
        END,
        product_name
      LIMIT 10
    `;
    
    const [results] = await db.query(query, [
      `%${searchQuery}%`,
      `${searchQuery}%`,  // Starts with search term (highest priority)
      `%${searchQuery}%`  // Contains search term (lower priority)
    ]);
    
    const formattedResults = results.map(product => {
      return {
        id: product.product_id,
        name: product.product_name,
        image: product.product_images,
        price: product.product_price_promotion || product.product_normal_price
      };
    });
    
    res.json(formattedResults);
  } catch (error) {
    console.error('Error searching products:', error);
    res.status(500).json({ error: 'Failed to search products' });
  }
});

// API endpoint สำหรับค้นหาหมวดหมู่ (แก้ไขใหม่)
router.get('/search/categories', async (req, res) => {
  console.log("API search/categories called with query:", req.query);
  try {
    const searchQuery = req.query.q || '';
    const sortOrder = req.query.sort || 'asc';
    
    // ใช้การ query โดยตรงแทนการเรียก Category.searchCategoriesAll
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const query = `
      SELECT * FROM categories 
      WHERE category_name LIKE ? 
      ORDER BY category_name ${order}
    `;
    
    console.log("Executing query:", query.replace('?', `'%${searchQuery}%'`));
    
    const [categories] = await db.query(query, [`%${searchQuery}%`]);
    const total = categories.length;
    
    console.log(`Found ${total} categories matching "${searchQuery}"`);
    
    // ส่งผลลัพธ์กลับไป
    res.json({
      success: true,
      total: total,
      categories: categories
    });
  } catch (error) {
    console.error("Error searching categories:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while searching categories",
      error: error.message
    });
  }
});

module.exports = router;