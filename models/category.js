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

    static async getCategoryById(categoryId) {
        try {
            const [rows] = await db.query('SELECT * FROM categories WHERE category_id = ?', [categoryId]);
            return rows[0]; // Return the first row (category object)
        } catch (error) {
            console.error('Error fetching category by ID:', error);
            throw error;
        }
    }
}

module.exports = Category;