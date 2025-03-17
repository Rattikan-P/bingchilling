const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Category = require('../models/category');

// เส้นทางสำหรับเพิ่มหมวดหมู่
router.get('/add', (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }
    res.render('category-backend-add', { // แก้ไขจาก 'add-category' เป็น 'category-backend-add'
        admin: req.session.admin,
        error: null
    });
});

// เส้นทางสำหรับบันทึกหมวดหมู่ใหม่
router.post('/create', async (req, res) => {
    if (!req.session.admin) {
        return res.status(401).send('Unauthorized');
    }

    try {
        const { category_name, description, image_data } = req.body;
        
        // ตรวจสอบข้อมูล
        if (!category_name) {
            return res.render('category-backend-add', { // แก้ไขจาก 'add-category' เป็น 'category-backend-add'
                admin: req.session.admin,
                error: 'กรุณาระบุชื่อหมวดหมู่'
            });
        }

        // จัดการกับรูปภาพ base64
        let category_images = null;
        if (image_data && image_data.includes('base64')) {
            // แยก metadata จาก base64 string
            const matches = image_data.match(/^data:(.+);base64,(.+)$/);
            if (matches && matches.length === 3) {
                const imageType = matches[1].split('/')[1];
                const base64Data = matches[2];
                const fileName = `category-${Date.now()}.${imageType}`;
                const uploadDir = path.join(__dirname, '../public/uploads/categories');
                
                // สร้างโฟลเดอร์ถ้ายังไม่มี
                if (!fs.existsSync(uploadDir)) {
                    fs.mkdirSync(uploadDir, { recursive: true });
                }
                
                const filePath = path.join(uploadDir, fileName);
                
                // บันทึกไฟล์
                fs.writeFileSync(filePath, base64Data, 'base64');
                
                // เก็บเส้นทางของไฟล์
                category_images = `/public/uploads/categories/${fileName}`;
            }
        }

        // บันทึกข้อมูลลงฐานข้อมูล
        const newCategory = await Category.createCategory({
            category_name,
            description,
            category_images
        });

        // เปลี่ยนเส้นทางไปหน้ารายการหมวดหมู่
        res.redirect('/admin/category-backend');
    } catch (error) {
        console.error('Error creating category:', error);
        res.render('category-backend-add', { // แก้ไขจาก 'add-category' เป็น 'category-backend-add'
            admin: req.session.admin,
            error: error.message || 'เกิดข้อผิดพลาดในการสร้างหมวดหมู่'
        });
    }
});

// เส้นทางสำหรับแก้ไขหมวดหมู่
router.get('/edit/:id', async (req, res) => {
    if (!req.session.admin) {
        return res.redirect('/login');
    }

    try {
        const categoryId = req.params.id;
        const category = await Category.getCategoryById(categoryId);

        if (!category) {
            return res.status(404).send('Category not found');
        }

        res.render('category-backend-edit', { // แก้ไขจาก 'edit-category' เป็น 'category-backend-edit'
            admin: req.session.admin,
            category: category,
            error: null
        });
    } catch (error) {
        console.error('Error fetching category for edit:', error);
        res.status(500).send('Internal Server Error: ' + error.message);
    }
});

// เส้นทางสำหรับอัปเดตหมวดหมู่
router.post('/update/:id', async (req, res) => {
    if (!req.session.admin) {
        return res.status(401).send('Unauthorized');
    }

    try {
        const categoryId = req.params.id;
        const { category_name, description, image_data } = req.body;
        
        // ตรวจสอบข้อมูล
        if (!category_name) {
            const category = await Category.getCategoryById(categoryId);
            return res.render('category-backend-edit', { // แก้ไขจาก 'edit-category' เป็น 'category-backend-edit'
                admin: req.session.admin,
                category: category,
                error: 'กรุณาระบุชื่อหมวดหมู่'
            });
        }

        // ดึงข้อมูลปัจจุบันของหมวดหมู่
        const currentCategory = await Category.getCategoryById(categoryId);
        
        // จัดการกับรูปภาพ base64
        let category_images = currentCategory.category_images;
        if (image_data && image_data.includes('base64')) {
            // แยก metadata จาก base64 string
            const matches = image_data.match(/^data:(.+);base64,(.+)$/);
            if (matches && matches.length === 3) {
                const imageType = matches[1].split('/')[1];
                const base64Data = matches[2];
                const fileName = `category-${Date.now()}.${imageType}`;
                const uploadDir = path.join(__dirname, '../public/uploads/categories');
                
                // สร้างโฟลเดอร์ถ้ายังไม่มี
                if (!fs.existsSync(uploadDir)) {
                    fs.mkdirSync(uploadDir, { recursive: true });
                }
                
                const filePath = path.join(uploadDir, fileName);
                
                // บันทึกไฟล์
                fs.writeFileSync(filePath, base64Data, 'base64');
                
                // เก็บเส้นทางของไฟล์
                category_images = `/public/uploads/categories/${fileName}`;
                
                // ลบไฟล์เก่าถ้ามี
                if (currentCategory.category_images && !currentCategory.category_images.includes('/images/')) {
                    const oldImagePath = path.join(__dirname, '..', currentCategory.category_images);
                    if (fs.existsSync(oldImagePath)) {
                        fs.unlinkSync(oldImagePath);
                    }
                }
            }
        }

        // อัปเดตข้อมูลในฐานข้อมูล
        await Category.updateCategory(categoryId, {
            category_name,
            description,
            category_images
        });

        // เปลี่ยนเส้นทางไปหน้ารายการหมวดหมู่
        res.redirect('/admin/category-backend');
    } catch (error) {
        console.error('Error updating category:', error);
        const category = await Category.getCategoryById(req.params.id);
        res.render('category-backend-edit', { // แก้ไขจาก 'edit-category' เป็น 'category-backend-edit'
            admin: req.session.admin,
            category: category,
            error: error.message || 'เกิดข้อผิดพลาดในการอัปเดตหมวดหมู่'
        });
    }
});

module.exports = router;