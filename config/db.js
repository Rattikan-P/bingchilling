const mysql = require('mysql2/promise');

// Function to wait for a specified time
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Retry connection function
async function connectWithRetry(maxRetries = 5, delay = 5000) {
  let retries = 0;
  
  const db = mysql.createPool({
    host: process.env.DB_HOST || 'mysql-db',
    user: process.env.DB_USER || 'docker_app',
    password: process.env.DB_PASSWORD || 'docker_password',
    database: process.env.DB_NAME || 'webstore_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });
  
  while (retries < maxRetries) {
    try {
      const connection = await db.getConnection();
      console.log('Connected to the database successfully');
      connection.release();
      return db;
    } catch (err) {
      retries++;
      console.error(`Connection attempt ${retries} failed:`, err.message);
      if (retries === maxRetries) {
        throw err;
      }
      console.log(`Retrying in ${delay}ms...`);
      await sleep(delay);
    }
  }
}

// Connect with retry and export the connection pool
let dbPromise = connectWithRetry();

// Export the database connection promise
module.exports = {
  getDb: async () => {
    return await dbPromise;
  },
  query: async (sql, params) => {
    const db = await dbPromise;
    return db.query(sql, params);
  }
};