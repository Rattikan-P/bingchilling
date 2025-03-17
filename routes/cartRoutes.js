const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.post('/add-to-cart', async (req, res) => {
    try {
        const { user_id, product_id, quantity, variation_id } = req.body;

        console.log('ข้อมูลที่ได้รับ:', { user_id, product_id, quantity, variation_id });

        if (!product_id || !quantity || !variation_id) {
            return res.status(400).json({ success: false, message: 'ข้อมูลไม่ครบถ้วน กรุณาระบุ product_id, quantity และ variation_id' });
        }

        if (quantity < 1) {
            return res.status(400).json({ success: false, message: 'จำนวนสินค้าต้องมากกว่า 0' });
        }

        if (!user_id) {
            return res.status(401).json({ success: false, message: 'กรุณาเข้าสู่ระบบก่อนเพิ่มสินค้าในตะกร้า' });
        }

        // ตรวจสอบ variation_id และ stock
        const [variation] = await db.query('SELECT stock_quantity FROM productVariations WHERE id = ?', [variation_id]);

        if (variation.length === 0) {
            return res.status(400).json({ success: false, message: 'ไม่พบตัวเลือกสินค้านี้' });
        }

        const stockQuantity = variation[0].stock_quantity;
        if (quantity > stockQuantity) {
            return res.status(400).json({ success: false, message: 'จำนวนสินค้าในสต็อกไม่เพียงพอ' });
        }

        // เพิ่มสินค้าลงตะกร้า
        const [result] = await db.query(
            `INSERT INTO shopping_cart (user_id, product_id, quantity, variation_id, added_at) VALUES (?, ?, ?, ?, NOW())`,
            [user_id, product_id, quantity, variation_id]
        );

        return res.json({ success: true, message: 'เพิ่มสินค้าลงตะกร้าสำเร็จ', cart_id: result.insertId });

    } catch (error) {
        console.error('Error adding to cart:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'สินค้านี้มีอยู่ในตะกร้าแล้ว' });
        }

        // เพิ่มการตรวจสอบข้อผิดพลาดอื่นๆ ที่อาจเกิดขึ้น
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ success: false, message: 'ข้อมูล product_id, user_id หรือ variation_id ไม่ถูกต้อง' });
        }

        return res.status(500).json({ success: false, message: 'เกิดข้อผิดพลาดในการเพิ่มสินค้าลงตะกร้า', error: error.message });
    }
});

module.exports = router;