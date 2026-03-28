const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Serve Static Frontend
app.use(express.static(path.join(__dirname, 'public')));

// License Checker Middleware
const fs = require('fs');
app.use('/api', (req, res, next) => {
  try {
    const license = fs.readFileSync(path.join(process.cwd(), 'Lisensi.key'), 'utf8');
    if (license.trim() !== 'NEXA-PRO-2026-X19') {
      return res.status(403).json({ error: 'Lisensi tidak valid. Silakan beli atau periksa file Lisensi.key Anda.' });
    }
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Aplikasi Terkunci! File "Lisensi.key" tidak ditemukan di sebelah aplikasi.' });
  }
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS accounts (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE,
      name TEXT,
      type TEXT,
      balance REAL DEFAULT 0
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      date TEXT,
      description TEXT,
      type TEXT,
      amount REAL
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS journal (
      id SERIAL PRIMARY KEY,
      transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE,
      account_code TEXT,
      type TEXT,
      amount REAL
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS inventory (
      id SERIAL PRIMARY KEY,
      code TEXT UNIQUE,
      name TEXT,
      category TEXT,
      stock INTEGER DEFAULT 0,
      unit_price REAL DEFAULT 0
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS inventory_trx (
      id SERIAL PRIMARY KEY,
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE CASCADE,
      date TEXT,
      type TEXT,
      qty INTEGER,
      notes TEXT
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS employees (
      id SERIAL PRIMARY KEY,
      nik TEXT UNIQUE,
      name TEXT,
      position TEXT,
      base_salary REAL DEFAULT 0
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS payroll (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER REFERENCES employees(id) ON DELETE CASCADE,
      period TEXT,
      date TEXT,
      base_salary REAL,
      bonus REAL DEFAULT 0,
      deduction REAL DEFAULT 0,
      net_salary REAL,
      transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS purchase_orders (
      id SERIAL PRIMARY KEY,
      po_number TEXT UNIQUE,
      supplier_name TEXT,
      date TEXT,
      status TEXT DEFAULT 'Pending',
      total_amount REAL,
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE CASCADE,
      qty INTEGER,
      transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS sales_orders (
      id SERIAL PRIMARY KEY,
      so_number TEXT UNIQUE,
      customer_name TEXT,
      date TEXT,
      inventory_id INTEGER REFERENCES inventory(id) ON DELETE CASCADE,
      qty INTEGER,
      selling_price REAL,
      total_amount REAL,
      cogs_total REAL,
      transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE
    )`);

    await client.query(`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT
    )`);

    const { rows: accRows } = await client.query("SELECT COUNT(*) as count FROM accounts");
    if (parseInt(accRows[0].count) === 0) {
      const defaultAccounts = [
        ['1100', 'Kas', 'Asset'],
        ['1200', 'Bank', 'Asset'],
        ['1300', 'Piutang Usaha', 'Asset'],
        ['1400', 'Persediaan Barang', 'Asset'],
        ['2100', 'Hutang Usaha', 'Liability'],
        ['3100', 'Modal Badan Usaha', 'Equity'],
        ['4100', 'Pendapatan Penjualan', 'Revenue'],
        ['5100', 'Harga Pokok Penjualan', 'Expense'],
        ['6100', 'Beban Gaji', 'Expense'],
        ['6200', 'Beban Operasional', 'Expense']
      ];
      for (const [code, name, type] of defaultAccounts) {
        await client.query("INSERT INTO accounts (code, name, type) VALUES ($1, $2, $3)", [code, name, type]);
      }
    }

    const { rows: userRows } = await client.query("SELECT COUNT(*) as count FROM users");
    if (parseInt(userRows[0].count) === 0) {
      const defaultUsers = [
        ['admin', 'admin123', 'Admin'],
        ['kasir', 'kasir123', 'Kasir']
      ];
      for (const [username, password, role] of defaultUsers) {
        await client.query("INSERT INTO users (username, password, role) VALUES ($1, $2, $3)", [username, password, role]);
      }
    }

  } catch (err) {
    console.error("DB Initialization Error:", err);
  } finally {
    client.release();
  }
}
initDB();

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const { rows } = await pool.query("SELECT id, username, role FROM users WHERE username = $1 AND password = $2", [username, password]);
    if (rows.length === 0) return res.status(401).json({ error: "Username atau Password keliru!" });
    res.json({ message: "Login berhasil", user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/accounts', async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM accounts ORDER BY code ASC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/transactions', async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM transactions ORDER BY date DESC, id DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transactions', async (req, res) => {
  const { date, description, type, amount, mainAccount, categoryAccount } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resTx = await client.query(
      "INSERT INTO transactions (date, description, type, amount) VALUES ($1, $2, $3, $4) RETURNING id",
      [date, description, type, amount]
    );
    const txId = resTx.rows[0].id;

    let debitAccount = type === 'Income' ? mainAccount : categoryAccount;
    let creditAccount = type === 'Income' ? categoryAccount : mainAccount;

    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, $2, $3, $4)", [txId, debitAccount, 'Debit', amount]);
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, $2, $3, $4)", [txId, creditAccount, 'Credit', amount]);

    const mainOp = type === 'Income' ? '+' : '-';
    await client.query(`UPDATE accounts SET balance = balance ${mainOp} $1 WHERE code = $2`, [amount, mainAccount]);
    await client.query(`UPDATE accounts SET balance = balance + $1 WHERE code = $2`, [amount, categoryAccount]);

    await client.query('COMMIT');
    res.json({ id: txId, message: "Transaction recorded successfully" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  const txId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: journals } = await client.query("SELECT * FROM journal WHERE transaction_id = $1", [txId]);

    if (journals && journals.length > 0) {
      for (const j of journals) {
        let op = '';
        const isAssetOrExpense = ['1', '5', '6'].includes(j.account_code[0]);
        if (j.type === 'Debit') {
          op = isAssetOrExpense ? '-' : '+';
        } else {
          op = isAssetOrExpense ? '+' : '-';
        }
        await client.query(`UPDATE accounts SET balance = balance ${op} $1 WHERE code = $2`, [j.amount, j.account_code]);
      }
    }

    await client.query("DELETE FROM journal WHERE transaction_id = $1", [txId]);
    await client.query("DELETE FROM sales_orders WHERE transaction_id = $1", [txId]);
    await client.query("DELETE FROM purchase_orders WHERE transaction_id = $1", [txId]);
    await client.query("DELETE FROM payroll WHERE transaction_id = $1", [txId]);
    await client.query("DELETE FROM transactions WHERE id = $1", [txId]);

    await client.query('COMMIT');
    res.json({ message: "Transaction deleted and journals reversed successfully" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/journal', async (req, res) => {
  try {
    const query = `
      SELECT j.*, t.date, t.description, a.name as account_name 
      FROM journal j
      JOIN transactions t ON j.transaction_id = t.id
      JOIN accounts a ON j.account_code = a.code
      ORDER BY t.date DESC, j.transaction_id DESC, j.type DESC
    `;
    const { rows } = await pool.query(query);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports/pl', async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM accounts WHERE type IN ('Revenue', 'Expense')");
    const revenues = rows.filter(r => r.type === 'Revenue');
    const expenses = rows.filter(r => r.type === 'Expense');
    
    const totalRev = revenues.reduce((s, r) => s + r.balance, 0);
    const totalExp = expenses.reduce((s, r) => s + r.balance, 0);
    const netProfit = totalRev - totalExp;
    
    res.json({ revenues, expenses, totalRev, totalExp, netProfit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/reports/bs', async (req, res) => {
  try {
    const { rows: allRows } = await pool.query("SELECT * FROM accounts");
    const assets = allRows.filter(r => r.type === 'Asset');
    const liabilities = allRows.filter(r => r.type === 'Liability');
    const equity = allRows.filter(r => r.type === 'Equity');
    
    const plRows = allRows.filter(r => r.type === 'Revenue' || r.type === 'Expense');
    const netProfit = plRows.filter(r => r.type === 'Revenue').reduce((s, r) => s + r.balance, 0)
                    - plRows.filter(r => r.type === 'Expense').reduce((s, r) => s + r.balance, 0);
                    
    const totalAssets = assets.reduce((s, r) => s + r.balance, 0);
    const totalLiabilities = liabilities.reduce((s, r) => s + r.balance, 0);
    const totalEquityBase = equity.reduce((s, r) => s + r.balance, 0);
    const totalEquityAndLiabilities = totalLiabilities + totalEquityBase + netProfit;
    
    res.json({ 
      assets, liabilities, equity, netProfit,
      totalAssets, totalLiabilities, totalEquityBase,
      totalEquityAndLiabilities,
      isBalanced: Math.abs(totalAssets - totalEquityAndLiabilities) < 0.01
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const { rows: accounts } = await pool.query("SELECT * FROM accounts");
    
    const revenues = accounts.filter(a => a.type === 'Revenue').reduce((sum, a) => sum + a.balance, 0);
    const expenses = accounts.filter(a => a.type === 'Expense').reduce((sum, a) => sum + a.balance, 0);
    const netProfit = revenues - expenses;
    
    const cashBalance = accounts.filter(a => ['1100', '1200'].includes(a.code)).reduce((sum, a) => sum + a.balance, 0);
    
    const { rows: recentTransactions } = await pool.query("SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT 5");
    
    res.json({
      revenue: revenues,
      expense: expenses,
      netProfit,
      cashBalance,
      recentTransactions: recentTransactions || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/inventory', async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM inventory ORDER BY name ASC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/inventory', async (req, res) => {
  const { code, name, category, unit_price } = req.body;
  try {
    const { rows } = await pool.query(
      "INSERT INTO inventory (code, name, category, unit_price) VALUES ($1, $2, $3, $4) RETURNING id", 
      [code, name, category, unit_price]
    );
    res.json({ id: rows[0].id, message: "Inventory Item Created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/inventory/:id', async (req, res) => {
  const inventoryId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: rowSO } = await client.query("SELECT COUNT(*) as count FROM sales_orders WHERE inventory_id = $1", [inventoryId]);
    if (parseInt(rowSO[0].count) > 0) throw new Error("Barang ini sudah memiliki riwayat Penjualan (SO). Hapus riwayat pendapatannya terlebih dahulu jika Anda ingin menghapus barang ini.");
    
    const { rows: rowPO } = await client.query("SELECT COUNT(*) as count FROM purchase_orders WHERE inventory_id = $1", [inventoryId]);
    if (parseInt(rowPO[0].count) > 0) throw new Error("Barang ini sudah memiliki riwayat Pembelian (PO). Hapus riwayat pengeluaran kasnya terlebih dahulu jika Anda ingin menghapus barang ini.");
    
    await client.query("DELETE FROM inventory_trx WHERE inventory_id = $1", [inventoryId]);
    await client.query("DELETE FROM inventory WHERE id = $1", [inventoryId]);
    
    await client.query('COMMIT');
    res.json({ message: "Inventory Item Deleted Successfully" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.post('/api/inventory/transaction', async (req, res) => {
  const { inventory_id, date, type, qty, notes } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: items } = await client.query("SELECT * FROM inventory WHERE id = $1", [inventory_id]);
    if (items.length === 0) throw new Error("Item not found");
    const item = items[0];

    const amount = qty * item.unit_price;
    const desc = `Mutasi Stok ${type} - ${item.name} (${notes})`;

    const { rows: resTx } = await client.query(
      "INSERT INTO transactions (date, description, type, amount) VALUES ($1, $2, 'Adjustment', $3) RETURNING id", 
      [date, desc, amount]
    );
    const txId = resTx[0].id;

    if (type === 'IN') {
      await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1400', 'Debit', $2)", [txId, amount]);
      await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '3100', 'Credit', $2)", [txId, amount]);
      await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '1400'", [amount]);
      await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '3100'", [amount]);
    } else {
      await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '6200', 'Debit', $2)", [txId, amount]);
      await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1400', 'Credit', $2)", [txId, amount]);
      await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '6200'", [amount]);
      await client.query("UPDATE accounts SET balance = balance - $1 WHERE code = '1400'", [amount]);
    }

    await client.query("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES ($1, $2, $3, $4, $5)", [inventory_id, date, type, qty, notes]);
    
    const op = type === 'IN' ? '+' : '-';
    await client.query(`UPDATE inventory SET stock = stock ${op} $1 WHERE id = $2`, [qty, inventory_id]);
    
    await client.query('COMMIT');
    res.json({ message: "Inventory transaction recorded with Journal" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/employees', async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM employees ORDER BY name ASC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/employees', async (req, res) => {
  const { nik, name, position, base_salary } = req.body;
  try {
    const { rows } = await pool.query(
      "INSERT INTO employees (nik, name, position, base_salary) VALUES ($1, $2, $3, $4) RETURNING id", 
      [nik, name, position, base_salary]
    );
    res.json({ id: rows[0].id, message: "Employee Created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/employees/:id', async (req, res) => {
  const { nik, name, position, base_salary } = req.body;
  try {
    await pool.query(
      "UPDATE employees SET nik = $1, name = $2, position = $3, base_salary = $4 WHERE id = $5", 
      [nik, name, position, base_salary, req.params.id]
    );
    res.json({ message: "Employee Updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/employees/:id', async (req, res) => {
  try {
    await pool.query("DELETE FROM employees WHERE id = $1", [req.params.id]);
    res.json({ message: "Employee Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/payroll', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.*, e.name as employee_name, e.nik 
      FROM payroll p 
      JOIN employees e ON p.employee_id = e.id 
      ORDER BY p.date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payroll', async (req, res) => {
  const { employee_id, period, date, base_salary, bonus, deduction } = req.body;
  const net_salary = base_salary + bonus - deduction;
  const description = `Pembayaran Gaji Karyawan - Periode ${period}`;
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: txRows } = await client.query(
      "INSERT INTO transactions (date, description, type, amount) VALUES ($1, $2, 'Expense', $3) RETURNING id", 
      [date, description, net_salary]
    );
    const txId = txRows[0].id;

    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '6100', 'Debit', $2)", [txId, net_salary]);
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1100', 'Credit', $2)", [txId, net_salary]);
    
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '6100'", [net_salary]);
    await client.query("UPDATE accounts SET balance = balance - $1 WHERE code = '1100'", [net_salary]);

    await client.query(
      "INSERT INTO payroll (employee_id, period, date, base_salary, bonus, deduction, net_salary, transaction_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", 
      [employee_id, period, date, base_salary, bonus, deduction, net_salary, txId]
    );
    
    await client.query('COMMIT');
    res.json({ message: "Payroll processed and Journal created successfully" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/po', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT po.*, i.name as item_name 
      FROM purchase_orders po 
      LEFT JOIN inventory i ON po.inventory_id = i.id 
      ORDER BY po.date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/po', async (req, res) => {
  const { po_number, supplier_name, date, total_amount, inventory_id, qty } = req.body;
  try {
    const { rows } = await pool.query(
      "INSERT INTO purchase_orders (po_number, supplier_name, date, total_amount, inventory_id, qty) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id", 
      [po_number, supplier_name, date, total_amount, inventory_id, qty]
    );
    res.json({ id: rows[0].id, message: "Purchase Order Created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/po/:id/receive', async (req, res) => {
  const poId = req.params.id;
  const { date } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: pos } = await client.query("SELECT * FROM purchase_orders WHERE id = $1", [poId]);
    if (pos.length === 0) throw new Error("PO Not Found");
    const po = pos[0];
    if (po.status === 'Completed') throw new Error("PO already completed");

    const description = `Pembayaran PO #${po.po_number} ke ${po.supplier_name}`;
    const { rows: txRows } = await client.query(
      "INSERT INTO transactions (date, description, type, amount) VALUES ($1, $2, 'Expense', $3) RETURNING id", 
      [date, description, po.total_amount]
    );
    const txId = txRows[0].id;
    
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1400', 'Debit', $2)", [txId, po.total_amount]);
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1100', 'Credit', $2)", [txId, po.total_amount]);
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '1400'", [po.total_amount]);
    await client.query("UPDATE accounts SET balance = balance - $1 WHERE code = '1100'", [po.total_amount]);

    await client.query("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES ($1, $2, 'IN', $3, $4)", 
      [po.inventory_id, date, po.qty, `Penerimaan Barang PO #${po.po_number}`]);
    await client.query("UPDATE inventory SET stock = stock + $1 WHERE id = $2", [po.qty, po.inventory_id]);

    await client.query("UPDATE purchase_orders SET status = 'Completed', transaction_id = $1 WHERE id = $2", [txId, poId]);
    
    await client.query('COMMIT');
    res.json({ message: "PO Received, Inventory Updated, and Journal Created" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/sales', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT so.*, i.name as item_name 
      FROM sales_orders so 
      LEFT JOIN inventory i ON so.inventory_id = i.id 
      ORDER BY so.date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', async (req, res) => {
  const { so_number, customer_name, date, inventory_id, qty, selling_price } = req.body;
  const total_amount = qty * selling_price;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: items } = await client.query("SELECT * FROM inventory WHERE id = $1", [inventory_id]);
    if (items.length === 0) throw new Error("Item not found");
    const item = items[0];
    if (item.stock < qty) throw new Error("Insufficient stock");

    const cogs_total = item.unit_price * qty;

    const desc = `Penjualan #${so_number} ke ${customer_name}`;
    const { rows: txRows } = await client.query(
      "INSERT INTO transactions (date, description, type, amount) VALUES ($1, $2, 'Income', $3) RETURNING id", 
      [date, desc, total_amount]
    );
    const txId = txRows[0].id;

    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1100', 'Debit', $2)", [txId, total_amount]);
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '4100', 'Credit', $2)", [txId, total_amount]);
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '1100'", [total_amount]);
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '4100'", [total_amount]);

    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '5100', 'Debit', $2)", [txId, cogs_total]);
    await client.query("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES ($1, '1400', 'Credit', $2)", [txId, cogs_total]);
    await client.query("UPDATE accounts SET balance = balance + $1 WHERE code = '5100'", [cogs_total]);
    await client.query("UPDATE accounts SET balance = balance - $1 WHERE code = '1400'", [cogs_total]);

    await client.query("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES ($1, $2, 'OUT', $3, $4)", 
      [inventory_id, date, qty, `Penjualan SO #${so_number}`]);
    await client.query("UPDATE inventory SET stock = stock - $1 WHERE id = $2", [qty, inventory_id]);

    await client.query(
      "INSERT INTO sales_orders (so_number, customer_name, date, inventory_id, qty, selling_price, total_amount, cogs_total, transaction_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)", 
      [so_number, customer_name, date, inventory_id, qty, selling_price, total_amount, cogs_total, txId]
    );

    await client.query('COMMIT');
    res.json({ message: "Sales Order Processed Successfully" });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.get('/api/debug-path', (req, res) => {
  res.json({ dirname: __dirname });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve React App for any other routes (React Router fallback)
app.get(/^.*$/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    const os = require('os');
    const nets = os.networkInterfaces();
    let localIp = 'localhost';
    for (const name of Object.keys(nets)) {
      for (const net of nets[name]) {
        if (net.family === 'IPv4' && !net.internal) {
          localIp = net.address;
          break;
        }
      }
    }

    console.log(`\n===================================================`);
    console.log(`🚀 NexaFinance Server (PostgreSQL) is Running!`);
    console.log(`===================================================`);
    console.log(`💻 Akses dari PC/Laptop     : http://localhost:${PORT}`);
    console.log(`📱 Akses dari HP/Tablet     : http://${localIp}:${PORT}`);
    console.log(`   (Pastikan HP/Tablet satu WiFi dengan PC ini)`);
    console.log(`===================================================\n`);
  });
}

module.exports = app;
