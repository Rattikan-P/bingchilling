const db = require('../config/db');

class Category {
    
  static async getAllCategories() {
    try {
      const [rows] = await db.query('SELECT * FROM categories');
      return rows;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error; // Re-throw error for handling in controller or service layer
    }
  }
}

module.exports = Category;
