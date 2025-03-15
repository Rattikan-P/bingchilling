const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");

// Route สำหรับ Admin Login
router.post("/login", adminController.loginAdmin);

// Route สำหรับ Admin Logout
router.post("/logout", adminController.logoutAdmin);

module.exports = router;
