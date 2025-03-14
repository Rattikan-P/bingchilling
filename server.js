const express = require('express');
const app = express();
const path = require('path');
const db = require('./config/db'); // ดึงไฟล์เชื่อมต่อฐานข้อมูล
const session = require('express-session');
const bcrypt = require('bcrypt'); // ใช้สำหรับเข้ารหัสรหัสผ่าน

app.set('view engine', 'ejs');
app.use('/public',express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));


app.use(session({
  secret: 'secretkey', // คีย์ลับสำหรับ session
  resave: false,
  saveUninitialized: false
}));


app.get('/', (req, res) => {
  res.render('login', { error: null });
});

// แสดงหน้า Login
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// แสดงหน้า Register
app.get('/register', (req, res) => {
  res.render('register');
});

// ตรวจสอบข้อมูล login
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  // เช็คในตาราง user_accounts
  const sqlUser = `SELECT * FROM user_accounts 
                   JOIN users ON user_accounts.user_id = users.user_id 
                   WHERE users.email = ?`;

  db.query(sqlUser, [email], (err, userResult) => {
    if (err) return res.send('Error querying database');

    if (userResult.length > 0) {
      bcrypt.compare(password, userResult[0].password, (err, isMatch) => {
        if (isMatch) {
          req.session.user = userResult[0];
          return res.redirect('/home');
        } else {
          return res.render('login', { error: 'Incorrect email or password' });
        }
      });
    } else {
      // เช็คในตาราง admin_account
      const sqlAdmin = `SELECT * FROM admin_account 
                        JOIN admins ON admin_account.admin_id = admins.admin_id 
                        WHERE admins.email = ?`;

      db.query(sqlAdmin, [email], (err, adminResult) => {
        if (err) return res.send('Error querying database');

        if (adminResult.length > 0) {
          bcrypt.compare(password, adminResult[0].password, (err, isMatch) => {
            if (isMatch) {
              req.session.admin = adminResult[0];
              return res.redirect('/dashboard');
            } else {
              return res.render('login', { error: 'Incorrect email or password' });
            }
          });
        } else {
          return res.render('login', { error: 'Incorrect email or password' });
        }
      });
    }
  });
});

// หน้าหลักสำหรับผู้ใช้ทั่วไป
app.get('/home', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('home', { user: req.session.user });
});

// หน้าหลักสำหรับผู้ดูแลระบบ
app.get('/dashboard', (req, res) => {
  if (!req.session.admin) return res.redirect('/login');
  res.render('dashboard', { admin: req.session.admin });
});




const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
