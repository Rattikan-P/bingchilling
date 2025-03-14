const db = require('../config/db');

const User = {
    // ฟังก์ชันสำหรับสร้างผู้ใช้
    createUser: (userData, callback) => {
        const { first_name, last_name, email, address } = userData;

        const sql = 'INSERT INTO users (first_name, last_name, email, address) VALUES (?, ?, ?, ?)';
        db.query(sql, [first_name, last_name, email, address], (err, result) => {
            if (err) {
                return callback(err);
            }
            callback(null, result);
        });
    },

    // ฟังก์ชันดึงข้อมูลผู้ใช้จาก user_id
    getUserById: (userId, callback) => {
        const sql = 'SELECT user_id, first_name, last_name, email, phone_number, address FROM users WHERE user_id = ?';
        db.query(sql, [userId], (err, result) => {
            if (err) {
                return callback(err);
            }
            // ส่งกลับข้อมูลผู้ใช้
            callback(null, result[0]);
        });
    },

};

module.exports = User;
