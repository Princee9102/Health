const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'healthcare_booking',
});

const initializeDatabase = async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database successfully');
    
    // Read and execute schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await client.query(schemaSql);
      console.log('✅ Database tables initialized successfully');

      // Seed default admin user if not exists
      const adminCheck = await client.query("SELECT * FROM users WHERE role = 'admin' LIMIT 1");
      if (adminCheck.rows.length === 0) {
        const bcrypt = require('bcryptjs');
        const { v4: uuidv4 } = require('uuid');
        const adminId = uuidv4();
        const salt = await bcrypt.genSalt(12);
        const hash = await bcrypt.hash('admin123', salt);
        await client.query(
          `INSERT INTO users (id, name, email, password_hash, role) 
           VALUES ($1, 'System Admin', 'admin@healthclinic.com', $2, 'admin')`,
          [adminId, hash]
        );
        console.log('✅ Default system admin user seeded successfully');
      }
    } else {
      console.warn('⚠️ schema.sql not found in config directory');
    }
    
    client.release();
  } catch (error) {
    console.error('❌ Failed to connect or initialize PostgreSQL database:', error.message);
    console.log('ℹ️ Make sure PostgreSQL is running and your connection credentials are correct in backend/.env');
  }
};

initializeDatabase();

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
