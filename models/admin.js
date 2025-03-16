const db = require("../config/db");

const Admin = {
  // ✅ ดึงข้อมูล Admin ตาม email
  getAdminByEmail: async (email) => {
    try {
      const sql = `SELECT admin_id, first_name, last_name, email, phone_number FROM admins WHERE email = ?`;
      const [result] = await db.query(sql, [email]);

      if (result.length === 0) return null;
      return result[0];
    } catch (err) {
      console.error("❌ Error in getAdminByEmail:", err);
      throw err;
    }
  },

  // ✅ ดึงข้อมูล Admin ตาม admin_id
  getAdminById: async (adminId) => {
    try {
      const sql = `SELECT admin_id, first_name, last_name, email, phone_number FROM admins WHERE admin_id = ?`;
      const [result] = await db.query(sql, [adminId]);

      if (result.length === 0) return null;
      return result[0];
    } catch (err) {
      console.error("❌ Error in getAdminById:", err);
      throw err;
    }
  }
};

module.exports = Admin;
