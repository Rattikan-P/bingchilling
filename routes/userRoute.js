const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticateToken = require('../middleware/authMiddleware');

// เส้นทางสำหรับการสมัครสมาชิก
router.post('/register', userController.registerUser);

// เส้นทางสำหรับการเข้าสู่ระบบ
router.post('/login', userController.loginUser);

// เส้นทางสำหรับดึงข้อมูลโปรไฟล์ของผู้ใช้
router.get('/profile/:userId', authenticateToken, userController.getUserProfile);

module.exports = router;
