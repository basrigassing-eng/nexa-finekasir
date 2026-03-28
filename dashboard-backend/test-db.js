require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  ssl: {
    rejectUnauthorized: false
  }
}); // Uses PG* env vars

async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW()');
    console.log("SUKSES: Koneksi ke Supabase berhasil! Waktu server:", res.rows[0].now);
    process.exit(0);
  } catch (err) {
    console.error("GAGAL KONEK KE SUPABASE:", err.message);
    process.exit(1);
  }
}
testConnection();
