const mysql = require('mysql2/promise');

// Pool de conexiuni la MySQL, folosit de toate rutele
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Necesar pentru MySQL 8 (autentificarea caching_sha2_password).
  // Serverul MySQL e pe acelasi calculator (localhost), deci e sigur.
  allowPublicKeyRetrieval: true,
  // Datele si orele vin ca text (ex. "2026-12-20 19:00:00"), nu convertite in UTC
  dateStrings: true,
});

module.exports = pool;