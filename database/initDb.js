require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { getDbConfig } = require('../config/db');

async function initDatabase() {
  const dbName = process.env.DB_NAME || 'meridian_erm';
  const connectionConfig = {
    ...getDbConfig(false),
    multipleStatements: true,
  };

  console.log(
    `Connecting to MySQL/TiDB at ${connectionConfig.host}:${connectionConfig.port} (SSL: ${Boolean(connectionConfig.ssl)})...`
  );
  const connection = await mysql.createConnection(connectionConfig);

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await connection.query(`USE \`${dbName}\`;`);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await connection.query(schemaSql);
    console.log(`Schema applied successfully to database "${dbName}".`);

    // Seed initial admin user if configured and not already present
    const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@meridiancorp.com').trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@123';
    const adminName = process.env.SEED_ADMIN_NAME || 'David Vance';

    const [existing] = await connection.query(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [adminEmail]
    );

    if (existing.length === 0) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await connection.query(
        `INSERT INTO users (employee_id, name, email, password_hash, role, department, position, phone, location, is_active)
         VALUES (?, ?, ?, ?, 'Admin', 'Executive Operations', 'Chief Operations Officer', '+1 (312) 555-0148', 'Chicago, IL', 1)`,
        ['EMP-1001', adminName, adminEmail, passwordHash]
      );
      console.log(`Seeded admin account: ${adminEmail}`);
    } else {
      console.log(`Admin account already exists: ${adminEmail}`);
    }

    console.log('Database initialization complete.');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('Failed to initialize database:', err.message);
  process.exit(1);
});
