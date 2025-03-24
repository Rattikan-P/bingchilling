const db = require("../config/db");

const User = {
  // ✅ แก้ให้รองรับ async/await และใช้ db.query() ตรงๆ
  checkEmailExists: async (email) => {
    try {
      const sql = "SELECT * FROM users WHERE email = ?";
      const [results] = await db.query(sql, [email]); // 🔥 แก้ไขตรงนี้
      return results.length > 0;
    } catch (err) {
      throw err;
    }
  },

  createUser: async (userData) => {
    const { first_name, last_name, email, password, address, dob } = userData;
    try {
      // ตรวจสอบอีเมลซ้ำก่อนสร้างผู้ใช้ใหม่
      const exists = await User.checkEmailExists(email);
      if (exists) {
        console.log("⚠️ Email already exists:", email);
        throw { code: "ER_DUP_ENTRY", message: "Email already exists" };
      }

      // เพิ่มผู้ใช้ใหม่ในตาราง users
      const userSql =
        "INSERT INTO users (first_name, last_name, email, dob, address) VALUES (?, ?, ?, ?, ?)";
      const [userResult] = await db.query(userSql, [first_name, last_name, email, dob || null, address]); // 🔥 แก้ตรงนี้

      const userId = userResult.insertId;
      console.log("✅ User added to users table with ID:", userId);

      // เพิ่มบัญชีผู้ใช้ในตาราง user_accounts
      const username = (first_name + "_" + last_name).toLowerCase();
      const accountSql =
        "INSERT INTO user_accounts (user_id, email, username, password) VALUES (?, ?, ?, ?)";
      const [accountResult] = await db.query(accountSql, [userId, email, username, password]); // 🔥 แก้ตรงนี้

      console.log("✅ User account added with account ID:", accountResult.insertId);

      return { userId, accountId: accountResult.insertId };
    } catch (err) {
      console.error("❌ Error in createUser:", err);
      throw err;
    }
  },

  getUserByEmail: async (email) => {
    try {
      const sql =
        "SELECT ua.*, u.* FROM user_accounts ua JOIN users u ON ua.user_id = u.user_id WHERE u.email = ?";
      const [result] = await db.query(sql, [email]); // 🔥 แก้ตรงนี้

      if (result.length === 0) return null;
      return result[0];
    } catch (err) {
      console.error("❌ Error in getUserByEmail:", err);
      throw err;
    }
  },

  getUserById: async (userId) => {
    try {
      const sql =
        "SELECT ua.*, u.* FROM user_accounts ua JOIN users u ON ua.user_id = u.user_id WHERE u.user_id = ?";
      const [result] = await db.query(sql, [userId]); // 🔥 แก้ตรงนี้

      if (result.length === 0) return null;
      return result[0];
    } catch (err) {
      console.error("❌ Error in getUserById:", err);
      throw err;
    }
  },
};

module.exports = User;
