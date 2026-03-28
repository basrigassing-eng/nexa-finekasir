const { Pool } = require('pg');

async function testPass(password) {
  const uri = `postgresql://postgres.oyicurskeomulirlhrkr:${password}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;
  const pool = new Pool({ connectionString: uri, ssl: { rejectUnauthorized: false } });
  try {
    await pool.query('SELECT NOW()');
    console.log(`SUKSES DENGAN PASSWORD: ${password}`);
    process.exit(0);
  } catch (err) {
    console.error(`GAGAL DENGAN PASSWORD ${password}:`, err.message);
  }
}

async function run() {
  console.log("Testing with Bagasataya1977...");
  await testPass('Bagasataya1977');
  console.log("Testing with Bagasataya1977. ...");
  await testPass('Bagasataya1977.');
  console.log("KEDUA PASSWORD GAGAL");
  process.exit(1);
}
run();
