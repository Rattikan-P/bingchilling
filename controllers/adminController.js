const bcrypt = require("bcrypt");
const Admin = require("../models/admin");

const adminController = {
  // ฟังก์ชันสำหรับตรวจสอบ Login ของ Admin
  loginAdmin: async (req, res) => {
    const { email, password } = req.body;

    try {
      const admin = await Admin.getAdminByEmail(email);
      if (!admin) {
        return res.status(401).json({ message: "Incorrect email or password" });
      }

      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Incorrect email or password" });
      }

      // บันทึกข้อมูล admin ลง session
      req.session.admin = admin;
      console.log("✅ Admin logged in:", req.session.admin);

      return res.status(200).json({ message: "Login successful", redirect: "/dashboard" });

    } catch (error) {
      console.error("❌ Error in admin login:", error);
      res.status(500).json({ message: "Internal Server Error" });
    }
  },

  // ฟังก์ชัน Logout
  logoutAdmin: (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ success: true });
    });
  }
};

module.exports = adminController;
