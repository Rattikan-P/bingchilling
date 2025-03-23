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

    // เพิ่มเมธอดใหม่ที่จำเป็น
    // นับจำนวนหมวดหมู่ทั้งหมด
    static async countAllCategories() {
        try {
            const [rows] = await db.query('SELECT COUNT(*) as total FROM categories');
            return rows[0].total;
        } catch (error) {
            console.error('Error counting categories:', error);
            throw error;
        }
    }

    // ดึงข้อมูลหมวดหมู่แบบแบ่งหน้า
    static async getCategoriesWithPagination(limit, offset) {
        try {
            const [rows] = await db.query(
                'SELECT * FROM categories ORDER BY category_name ASC LIMIT ? OFFSET ?',
                [limit, offset]
            );
            return rows;
        } catch (error) {
            console.error('Error fetching categories with pagination:', error);
            throw error;
        }
    }

    // เพิ่มเมธอดใหม่: ดึงข้อมูลหมวดหมู่แบบแบ่งหน้าพร้อมการเรียงลำดับ
    static async getCategoriesWithSort(sortOrder = 'asc', limit, offset) {
        try {
            const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
            const [rows] = await db.query(
                `SELECT * FROM categories ORDER BY category_name ${order} LIMIT ? OFFSET ?`,
                [limit, offset]
            );
            return rows;
        } catch (error) {
            console.error('Error fetching categories with sorting:', error);
            throw error;
        }
    }

    // ค้นหาหมวดหมู่ตามชื่อพร้อมแบ่งหน้า
    static async searchCategories(searchTerm, limit, offset) {
        try {
            const [rows] = await db.query(
                'SELECT * FROM categories WHERE category_name LIKE ? ORDER BY category_name ASC LIMIT ? OFFSET ?',
                [`%${searchTerm}%`, limit, offset]
            );
            return rows;
        } catch (error) {
            console.error('Error searching categories:', error);
            throw error;
        }
    }

    // เพิ่มเมธอดใหม่: ค้นหาหมวดหมู่ตามชื่อพร้อมแบ่งหน้าและการเรียงลำดับ
    static async searchCategoriesWithSort(searchTerm, sortOrder = 'asc', limit, offset) {
        try {
            const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
            const [rows] = await db.query(
                `SELECT * FROM categories WHERE category_name LIKE ? ORDER BY category_name ${order} LIMIT ? OFFSET ?`,
                [`%${searchTerm}%`, limit, offset]
            );
            return rows;
        } catch (error) {
            console.error('Error searching categories with sorting:', error);
            throw error;
        }
    }

    // นับจำนวนหมวดหมู่ที่ค้นหา
    static async countSearchCategories(searchTerm) {
        try {
            const [rows] = await db.query(
                'SELECT COUNT(*) as total FROM categories WHERE category_name LIKE ?',
                [`%${searchTerm}%`]
            );
            return rows[0].total;
        } catch (error) {
            console.error('Error counting search categories:', error);
            throw error;
        }
    }

    // เพิ่มหมวดหมู่ใหม่
    static async createCategory(categoryData) {
        try {
            const { category_name, description, category_images } = categoryData;

            // ตรวจสอบว่าชื่อหมวดหมู่ซ้ำหรือไม่
            const [existing] = await db.query(
                'SELECT * FROM categories WHERE category_name = ?',
                [category_name]
            );

            if (existing.length > 0) {
                throw new Error('Category name already exists');
            }

            const [result] = await db.query(
                'INSERT INTO categories (category_name, description, category_images) VALUES (?, ?, ?)',
                [category_name, description, category_images]
            );

            return {
                category_id: result.insertId,
                category_name,
                description,
                category_images
            };
        } catch (error) {
            console.error('Error creating category:', error);
            throw error;
        }
    }

    // อัพเดตข้อมูลหมวดหมู่
    static async updateCategory(categoryId, categoryData) {
        try {
            const { category_name, description, category_images } = categoryData;

            // ตรวจสอบว่าชื่อหมวดหมู่ซ้ำหรือไม่ (ยกเว้นหมวดหมู่ปัจจุบัน)
            const [existing] = await db.query(
                'SELECT * FROM categories WHERE category_name = ? AND category_id != ?',
                [category_name, categoryId]
            );

            if (existing.length > 0) {
                throw new Error('Category name already exists');
            }

            // ถ้ามีการอัพโหลดรูปภาพใหม่
            if (category_images) {
                const [result] = await db.query(
                    'UPDATE categories SET category_name = ?, description = ?, category_images = ? WHERE category_id = ?',
                    [category_name, description, category_images, categoryId]
                );
                return result.affectedRows > 0;
            } else {
                // ถ้าไม่มีการอัพโหลดรูปภาพใหม่
                const [result] = await db.query(
                    'UPDATE categories SET category_name = ?, description = ? WHERE category_id = ?',
                    [category_name, description, categoryId]
                );
                return result.affectedRows > 0;
            }
        } catch (error) {
            console.error('Error updating category:', error);
            throw error;
        }
    }

    // ลบหมวดหมู่
    static async deleteCategory(categoryId) {
        try {
            const [result] = await db.query('DELETE FROM categories WHERE category_id = ?', [categoryId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting category:', error);
            throw error;
        }
    }
    
    // เพิ่มฟังก์ชันใหม่: ค้นหาหมวดหมู่ทั้งหมดที่ตรงกับคำค้นหา (ไม่มีการแบ่งหน้า)
    static async searchCategoriesAll(searchTerm, sortOrder = 'asc') {
        try {
            const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
            const [rows] = await db.query(
                `SELECT * FROM categories WHERE category_name LIKE ? ORDER BY category_name ${order}`,
                [`%${searchTerm}%`]
            );
            return rows;
        } catch (error) {
            console.error('Error searching all categories:', error);
            throw error;
        }
    }
}

module.exports = Category;