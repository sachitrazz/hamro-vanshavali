// MySQL connection pool. Configure via env (works with cPanel MySQL too):
//   DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "hamro_vanshavali",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
  charset: "utf8mb4",
  // Return DECIMAL/BIGINT as JS numbers where safe; keep dates as strings.
  dateStrings: true,
});

module.exports = pool;
