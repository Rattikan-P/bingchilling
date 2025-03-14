const mysql = require('mysql2/promise'); // Using mysql2/promise for async/await support

// Create a database connection pool
const db = mysql.createPool({
  host: 'localhost',            // Database host address
  user: 'root',                 // Username
  password: 'root',             // User's password
  database: 'webstore_db',      // Database name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test the database connection
async function testConnection() {
  try {
    const connection = await db.getConnection();
    console.log('Connected to the database');
    connection.release(); // Release the connection after the test
  } catch (err) {
    console.error('Error connecting to the database:', err.stack);
  }
}

// Test the connection
testConnection();

module.exports = db; // Export the connection for use in other files
