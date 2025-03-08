const User = require('../models/user');

// ฟังก์ชันสำหรับสมัครสมาชิก
const registerUser = (req, res) => {
    const { first_name, last_name, email, password, address } = req.body;

    // การเข้ารหัสรหัสผ่าน
    bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) return res.status(500).json({ message: 'Error encrypting password' });

        const userData = { first_name, last_name, email, password: hashedPassword, address };
        User.createUser(userData, (err, result) => {
            if (err) return res.status(500).json({ message: 'Error registering user' });

            res.status(200).json({ message: 'User registered successfully!' });
        });
    });
};

// ฟังก์ชันสำหรับเข้าสู่ระบบ
const loginUser = (req, res) => {
    const { email, password } = req.body;

    User.getUserByEmail(email, (err, user) => {
        if (err || !user) return res.status(400).json({ message: 'User not found' });

        // ตรวจสอบรหัสผ่าน
        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err || !isMatch) return res.status(400).json({ message: 'Invalid credentials' });

            // สร้าง JWT Token
            const token = jwt.sign({ userId: user.user_id }, 'secret_key', { expiresIn: '1h' });

            res.status(200).json({ message: 'Login successful', token });
        });
    });
};

// ฟังก์ชันสำหรับดึงข้อมูลโปรไฟล์ของผู้ใช้
const getUserProfile = (req, res) => {
    const userId = req.params.userId;  // สมมติว่า userId มาจาก URL parameter

    User.getUserById(userId, (err, user) => {
        if (err) {
            return res.status(500).json({ message: 'Error fetching user data' });
        }

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({ user });
    });
};

module.exports = {
    registerUser,
    loginUser,
    getUserProfile
};