const db = require("../config/db");

const Admin = {
  // ตรวจสอบการมีอยู่ของอีเมลใน admin_accounts
  getAdminByEmail: async (email) => {
    try {
      const sql = `SELECT * FROM admin_accounts WHERE email = ?`;
      const [result] = await db.query(sql, [email]);

      if (result.length === 0) return null;
      return result[0];
    } catch (err) {
      console.error("❌ Error in getAdminByEmail:", err);
      throw err;
    }
  }
};

module.exports = Admin;
