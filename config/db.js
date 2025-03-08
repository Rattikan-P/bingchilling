const mysql = require('mysql2'); // Import mysql2 library for connecting to MySQL database

// Create a connection to the database
const db = mysql.createConnection({
  host: 'localhost',            // Database host address
  user: 'root',                 // Username
  password: 'root',                 // User password
  database: 'webstore_db'// Database name
});

// Test the connection
db.connect((err) => {
  if (err) {
    console.error('Error connecting to the database:', err.stack);
    return;
  }
  console.log('Connected to the database');
});

module.exports = db; // Export the connection to use in other files
