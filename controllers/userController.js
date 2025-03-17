const bcrypt = require("bcrypt");
const User = require("../models/user");

// ฟังก์ชันสำหรับสมัครสมาชิก
const registerUser = async (req, res) => {
  const { first_name, last_name, email, password, address, dob } = req.body;
  console.log("📩 Received Registration Request:", req.body);

  try {
    // ตรวจสอบว่า password ถูกส่งมาหรือไม่
    if (!password || password.trim() === "") {
      console.log("❌ Password is required!");
      return res.status(400).json({ message: "Password is required" }); // 🔥 RETURN ออกจากฟังก์ชัน
    }

    // ตรวจสอบอีเมลซ้ำ
    const existingUser = await User.checkEmailExists(email);
    if (existingUser) {
      console.log("⚠️ Email already exists:", email);
      return res.status(409).json({ message: "Email already exists" }); // 🔥 RETURN ออกจากฟังก์ชัน
    }

    // เข้ารหัสรหัสผ่าน
    const hashedPassword = await bcrypt.hash(password, 10);
    if (!hashedPassword) {
      throw new Error("Password hashing failed");
    }

    console.log("🔒 Hashed Password:", hashedPassword);

    // สร้างข้อมูลผู้ใช้
    const userData = {
      first_name,
      last_name,
      email,
      password: hashedPassword,
      address,
      dob,
    };

    // เพิ่มข้อมูลผู้ใช้ลงในฐานข้อมูล
    const result = await User.createUser(userData);
    console.log("✅ User registered successfully:", result);

    // ตั้งค่า session
    req.session.user = result;
    console.log("🛠 Session Set:", req.session.user);

    // ส่ง response กลับไปให้ client เพื่อให้ redirect ไปหน้า login
    return res
      .status(200)
      .json({ message: "Registration successful", redirect: "/login" });
  } catch (err) {
    console.error("❌ Error registering user:", err);
    return res.status(500).json({ message: "Error registering user" });
  }
};

/// ฟังก์ชันสำหรับเข้าสู่ระบบ
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.getUserByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // สร้าง session หรือ JWT token ที่ต้องการ
    req.session.user = user;
    console.log("🔓 User logged in:", req.session.user);

    res.status(200).json({ message: "Login successful", redirect: "/home" });
  } catch (err) {
    console.error("❌ Error logging in:", err);
    return res.status(500).json({ message: "Error logging in" });
  }
};

// ฟังก์ชันสำหรับดึงข้อมูลโปรไฟล์ของผู้ใช้
const getUserProfile = async (req, res) => {
  const userId = req.params.userId;

  try {
    const user = await User.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ user });
  } catch (err) {
    console.error("❌ Error fetching user data:", err);
    return res.status(500).json({ message: "Error fetching user data" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
};
