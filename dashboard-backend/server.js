const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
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

const dbPath = process.env.DB_PATH || './finance.db';
const db = new sqlite3.Database(dbPath);

// Initialize DB schema
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    name TEXT,
    type TEXT,
    balance REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT,
    description TEXT,
    type TEXT,
    amount REAL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS journal (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER,
    account_code TEXT,
    type TEXT,
    amount REAL,
    FOREIGN KEY(transaction_id) REFERENCES transactions(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    name TEXT,
    category TEXT,
    stock INTEGER DEFAULT 0,
    unit_price REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS inventory_trx (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    inventory_id INTEGER,
    date TEXT,
    type TEXT,
    qty INTEGER,
    notes TEXT,
    FOREIGN KEY(inventory_id) REFERENCES inventory(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nik TEXT UNIQUE,
    name TEXT,
    position TEXT,
    base_salary REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS payroll (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id INTEGER,
    period TEXT,
    date TEXT,
    base_salary REAL,
    bonus REAL DEFAULT 0,
    deduction REAL DEFAULT 0,
    net_salary REAL,
    transaction_id INTEGER,
    FOREIGN KEY(employee_id) REFERENCES employees(id),
    FOREIGN KEY(transaction_id) REFERENCES transactions(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS purchase_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    po_number TEXT UNIQUE,
    supplier_name TEXT,
    date TEXT,
    status TEXT DEFAULT 'Pending',
    total_amount REAL,
    inventory_id INTEGER,
    qty INTEGER,
    transaction_id INTEGER,
    FOREIGN KEY(inventory_id) REFERENCES inventory(id),
    FOREIGN KEY(transaction_id) REFERENCES transactions(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sales_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    so_number TEXT UNIQUE,
    customer_name TEXT,
    date TEXT,
    inventory_id INTEGER,
    qty INTEGER,
    selling_price REAL,
    total_amount REAL,
    cogs_total REAL,
    transaction_id INTEGER,
    FOREIGN KEY(inventory_id) REFERENCES inventory(id),
    FOREIGN KEY(transaction_id) REFERENCES transactions(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT
  )`);

  // Seed data if empty
  db.get("SELECT COUNT(*) as count FROM accounts", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare("INSERT INTO accounts (code, name, type) VALUES (?, ?, ?)");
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
      defaultAccounts.forEach(acc => stmt.run(acc));
      stmt.finalize();
    }
  });

  db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)");
      const defaultUsers = [
        ['admin', 'admin123', 'Admin'],
        ['kasir', 'kasir123', 'Kasir']
      ];
      defaultUsers.forEach(u => stmt.run(u));
      stmt.finalize();
    }
  });
});

// Auth API
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.get("SELECT id, username, role FROM users WHERE username = ? AND password = ?", [username, password], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: "Username atau Password keliru!" });
    res.json({ message: "Login berhasil", user });
  });
});

// Accounts API
app.get('/api/accounts', (req, res) => {
  db.all("SELECT * FROM accounts ORDER BY code ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Transactions API
app.get('/api/transactions', (req, res) => {
  db.all("SELECT * FROM transactions ORDER BY date DESC, id DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/transactions', (req, res) => {
  const { date, description, type, amount, mainAccount, categoryAccount } = req.body;
  
  db.serialize(() => {
    db.run("BEGIN TRANSACTION");
    
    db.run("INSERT INTO transactions (date, description, type, amount) VALUES (?, ?, ?, ?)", 
      [date, description, type, amount], 
      function(err) {
        if (err) {
          db.run("ROLLBACK");
          return res.status(500).json({ error: err.message });
        }
        
        const txId = this.lastID;
        let debitAccount = type === 'Income' ? mainAccount : categoryAccount;
        let creditAccount = type === 'Income' ? categoryAccount : mainAccount;
        
        // Insert Journal Entries
        db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, ?, ?, ?)", 
          [txId, debitAccount, 'Debit', amount]);
        db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, ?, ?, ?)", 
          [txId, creditAccount, 'Credit', amount]);
          
        const mainOp = type === 'Income' ? '+' : '-';
        db.run(`UPDATE accounts SET balance = balance ${mainOp} ? WHERE code = ?`, [amount, mainAccount]);
        db.run(`UPDATE accounts SET balance = balance + ? WHERE code = ?`, [amount, categoryAccount]);
        
        db.run("COMMIT", (err) => {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ id: txId, message: "Transaction recorded successfully" });
        });
    });
  });
});

app.delete('/api/transactions/:id', (req, res) => {
  const txId = req.params.id;
  db.all("SELECT * FROM journal WHERE transaction_id = ?", [txId], (err, journals) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      
      // Reverse each journal entry's impact on account balances
      if (journals && journals.length > 0) {
        journals.forEach(j => {
          let op = '';
          const isAssetOrExpense = ['1', '5', '6'].includes(j.account_code[0]);
          if (j.type === 'Debit') {
            op = isAssetOrExpense ? '-' : '+';
          } else {
            op = isAssetOrExpense ? '+' : '-';
          }
          db.run(`UPDATE accounts SET balance = balance ${op} ? WHERE code = ?`, [j.amount, j.account_code]);
        });
      }

      db.run("DELETE FROM journal WHERE transaction_id = ?", [txId]);
      db.run("DELETE FROM transactions WHERE id = ?", [txId], function(errTx) {
        if (errTx) {
          db.run("ROLLBACK");
          return res.status(500).json({ error: errTx.message });
        }
        
        // Clean up linked operational data
        db.run("DELETE FROM sales_orders WHERE transaction_id = ?", [txId]);
        db.run("DELETE FROM purchase_orders WHERE transaction_id = ?", [txId]);
        db.run("DELETE FROM payroll WHERE transaction_id = ?", [txId]);
        
        db.run("COMMIT", (errCommit) => {
          if (errCommit) return res.status(500).json({ error: errCommit.message });
          res.json({ message: "Transaction deleted and journals reversed successfully" });
        });
      });
    });
  });
});

// Get Journal API
app.get('/api/journal', (req, res) => {
  const query = `
    SELECT j.*, t.date, t.description, a.name as account_name 
    FROM journal j
    JOIN transactions t ON j.transaction_id = t.id
    JOIN accounts a ON j.account_code = a.code
    ORDER BY t.date DESC, j.transaction_id DESC, j.type DESC
  `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Reports API
app.get('/api/reports/pl', (req, res) => {
  db.all("SELECT * FROM accounts WHERE type IN ('Revenue', 'Expense')", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const revenues = rows.filter(r => r.type === 'Revenue');
    const expenses = rows.filter(r => r.type === 'Expense');
    
    const totalRev = revenues.reduce((s, r) => s + r.balance, 0);
    const totalExp = expenses.reduce((s, r) => s + r.balance, 0);
    const netProfit = totalRev - totalExp;
    
    res.json({ revenues, expenses, totalRev, totalExp, netProfit });
  });
});

app.get('/api/reports/bs', (req, res) => {
  db.all("SELECT * FROM accounts WHERE type IN ('Asset', 'Liability', 'Equity')", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const assets = rows.filter(r => r.type === 'Asset');
    const liabilities = rows.filter(r => r.type === 'Liability');
    const equity = rows.filter(r => r.type === 'Equity');
    
    db.all("SELECT * FROM accounts WHERE type IN ('Revenue', 'Expense')", [], (err2, plRows) => {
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
        isBalanced: totalAssets === totalEquityAndLiabilities
      });
    });
  });
});

// Dashboard API
app.get('/api/dashboard', (req, res) => {
  db.all("SELECT * FROM accounts WHERE type IN ('Revenue', 'Expense', 'Asset')", [], (err, accounts) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const revenues = accounts.filter(a => a.type === 'Revenue').reduce((sum, a) => sum + a.balance, 0);
    const expenses = accounts.filter(a => a.type === 'Expense').reduce((sum, a) => sum + a.balance, 0);
    const netProfit = revenues - expenses;
    
    // Cash balance is Kas (1100) + Bank (1200)
    const cashBalance = accounts.filter(a => ['1100', '1200'].includes(a.code)).reduce((sum, a) => sum + a.balance, 0);
    
    db.all("SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT 5", [], (err, recentTransactions) => {
       res.json({
         revenue: revenues,
         expense: expenses,
         netProfit,
         cashBalance,
         recentTransactions: recentTransactions || []
       });
    });
  });
});

// Inventory API
app.get('/api/inventory', (req, res) => {
  db.all("SELECT * FROM inventory ORDER BY name ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/inventory', (req, res) => {
  const { code, name, category, unit_price } = req.body;
  db.run("INSERT INTO inventory (code, name, category, unit_price) VALUES (?, ?, ?, ?)", 
    [code, name, category, unit_price], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: "Inventory Item Created" });
  });
});

app.delete('/api/inventory/:id', (req, res) => {
  const inventoryId = req.params.id;
  
  // Periksa apakah barang ini pernah terkait di SO atau PO
  db.get("SELECT COUNT(*) as count FROM sales_orders WHERE inventory_id = ?", [inventoryId], (err, rowSO) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rowSO.count > 0) return res.status(400).json({ error: "Barang ini sudah memiliki riwayat Penjualan (SO). Hapus riwayat pendapatannya terlebih dahulu jika Anda ingin menghapus barang ini."});
    
    db.get("SELECT COUNT(*) as count FROM purchase_orders WHERE inventory_id = ?", [inventoryId], (err, rowPO) => {
      if (err) return res.status(500).json({ error: err.message });
      if (rowPO.count > 0) return res.status(400).json({ error: "Barang ini sudah memiliki riwayat Pembelian (PO). Hapus riwayat pengeluaran kasnya terlebih dahulu jika Anda ingin menghapus barang ini."});
      
      // Jika aman, hapus dari inventory_trx dan inventory utama
      db.serialize(() => {
        db.run("BEGIN TRANSACTION");
        db.run("DELETE FROM inventory_trx WHERE inventory_id = ?", [inventoryId]);
        db.run("DELETE FROM inventory WHERE id = ?", [inventoryId], function(errDel) {
          if (errDel) { db.run("ROLLBACK"); return res.status(500).json({ error: errDel.message }); }
          
          db.run("COMMIT", (errCommit) => {
            if (errCommit) return res.status(500).json({ error: errCommit.message });
            res.json({ message: "Inventory Item Deleted Successfully" });
          });
        });
      });
    });
  });
});

app.post('/api/inventory/transaction', (req, res) => {
  const { inventory_id, date, type, qty, notes } = req.body; // type: 'IN' or 'OUT'
  
  db.get("SELECT * FROM inventory WHERE id = ?", [inventory_id], (err, item) => {
    if (err || !item) return res.status(404).json({ error: "Item not found" });

    const amount = qty * item.unit_price;
    const desc = `Mutasi Stok ${type} - ${item.name} (${notes})`;

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      
      db.run("INSERT INTO transactions (date, description, type, amount) VALUES (?, ?, 'Adjustment', ?)", 
        [date, desc, amount], function(errTx) {
          if (errTx) {
            db.run("ROLLBACK");
            return res.status(500).json({ error: errTx.message });
          }
          const txId = this.lastID;

          if (type === 'IN') {
             db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1400', 'Debit', ?)", [txId, amount]);
             db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '3100', 'Credit', ?)", [txId, amount]);
             db.run("UPDATE accounts SET balance = balance + ? WHERE code = '1400'", [amount]);
             db.run("UPDATE accounts SET balance = balance + ? WHERE code = '3100'", [amount]);
          } else {
             db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '6200', 'Debit', ?)", [txId, amount]);
             db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1400', 'Credit', ?)", [txId, amount]);
             db.run("UPDATE accounts SET balance = balance + ? WHERE code = '6200'", [amount]);
             db.run("UPDATE accounts SET balance = balance - ? WHERE code = '1400'", [amount]);
          }

          db.run("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES (?, ?, ?, ?, ?)", 
            [inventory_id, date, type, qty, notes]);
            
          const op = type === 'IN' ? '+' : '-';
          db.run(`UPDATE inventory SET stock = stock ${op} ? WHERE id = ?`, [qty, inventory_id]);
          
          db.run("COMMIT", (errCommit) => {
            if (errCommit) return res.status(500).json({ error: errCommit.message });
            res.json({ message: "Inventory transaction recorded with Journal" });
          });
      });
    });
  });
});

// Payroll & Employees API
app.get('/api/employees', (req, res) => {
  db.all("SELECT * FROM employees ORDER BY name ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/employees', (req, res) => {
  const { nik, name, position, base_salary } = req.body;
  db.run("INSERT INTO employees (nik, name, position, base_salary) VALUES (?, ?, ?, ?)", 
    [nik, name, position, base_salary], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: "Employee Created" });
  });
});

app.put('/api/employees/:id', (req, res) => {
  const { nik, name, position, base_salary } = req.body;
  db.run("UPDATE employees SET nik = ?, name = ?, position = ?, base_salary = ? WHERE id = ?", 
    [nik, name, position, base_salary, req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Employee Updated" });
  });
});

app.delete('/api/employees/:id', (req, res) => {
  db.run("DELETE FROM employees WHERE id = ?", [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Employee Deleted" });
  });
});

app.get('/api/payroll', (req, res) => {
  db.all(`
    SELECT p.*, e.name as employee_name, e.nik 
    FROM payroll p 
    JOIN employees e ON p.employee_id = e.id 
    ORDER BY p.date DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/payroll', (req, res) => {
  const { employee_id, period, date, base_salary, bonus, deduction } = req.body;
  const net_salary = base_salary + bonus - deduction;
  const description = `Pembayaran Gaji Karyawan - Periode ${period}`;
  
  db.serialize(() => {
    db.run("BEGIN TRANSACTION");
    
    // 1. Create Transaction (Pengeluaran Kas)
    db.run("INSERT INTO transactions (date, description, type, amount) VALUES (?, ?, 'Expense', ?)", 
      [date, description, net_salary], function(err) {
        if (err) { db.run("ROLLBACK"); return res.status(500).json({ error: err.message }); }
        
        const txId = this.lastID;
        // Akun Kas (1100) dan Beban Gaji (6100)
        
        // 2. Create Journal Entries
        db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '6100', 'Debit', ?)", 
          [txId, net_salary]);
        db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1100', 'Credit', ?)", 
          [txId, net_salary]);
          
        // 3. Update Account Balances
        db.run("UPDATE accounts SET balance = balance + ? WHERE code = '6100'", [net_salary]);
        db.run("UPDATE accounts SET balance = balance - ? WHERE code = '1100'", [net_salary]);

        // 4. Record Payroll
        db.run("INSERT INTO payroll (employee_id, period, date, base_salary, bonus, deduction, net_salary, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", 
          [employee_id, period, date, base_salary, bonus, deduction, net_salary, txId], function(err2) {
            if (err2) { db.run("ROLLBACK"); return res.status(500).json({ error: err2.message }); }
            
            db.run("COMMIT", (err3) => {
              if (err3) return res.status(500).json({ error: err3.message });
              res.json({ message: "Payroll processed and Journal created successfully" });
            });
          });
    });
  });
});

// Procurement (Purchase Order) API
app.get('/api/po', (req, res) => {
  db.all(`
    SELECT po.*, i.name as item_name 
    FROM purchase_orders po 
    LEFT JOIN inventory i ON po.inventory_id = i.id 
    ORDER BY po.date DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/po', (req, res) => {
  const { po_number, supplier_name, date, total_amount, inventory_id, qty } = req.body;
  
  db.run("INSERT INTO purchase_orders (po_number, supplier_name, date, total_amount, inventory_id, qty) VALUES (?, ?, ?, ?, ?, ?)", 
    [po_number, supplier_name, date, total_amount, inventory_id, qty], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: "Purchase Order Created" });
  });
});

app.post('/api/po/:id/receive', (req, res) => {
  const poId = req.params.id;
  const { date } = req.body;
  
  db.get("SELECT * FROM purchase_orders WHERE id = ?", [poId], (err, po) => {
    if (err || !po) return res.status(500).json({ error: "PO Not Found" });
    if (po.status === 'Completed') return res.status(400).json({ error: "PO already completed" });

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      
      // 1. Catat Transaksi Pembelian (Kas Keluar)
      const description = `Pembayaran PO #${po.po_number} ke ${po.supplier_name}`;
      db.run("INSERT INTO transactions (date, description, type, amount) VALUES (?, ?, 'Expense', ?)", 
        [date, description, po.total_amount], function(errTx) {
          if (errTx) { db.run("ROLLBACK"); return res.status(500).json({ error: errTx.message }); }
          const txId = this.lastID;
          
          // 2. Buat Jurnal Pembelian dan Kas
          // Pembelian/Persediaan (1400/5100) di Debit, Kas (1100) di Kredit
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1400', 'Debit', ?)", [txId, po.total_amount]);
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1100', 'Credit', ?)", [txId, po.total_amount]);
          db.run("UPDATE accounts SET balance = balance + ? WHERE code = '1400'", [po.total_amount]);
          db.run("UPDATE accounts SET balance = balance - ? WHERE code = '1100'", [po.total_amount]);

          // 3. Tambah Stok Inventaris
          db.run("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES (?, ?, 'IN', ?, ?)", 
            [po.inventory_id, date, po.qty, `Penerimaan Barang PO #${po.po_number}`]);
          db.run("UPDATE inventory SET stock = stock + ? WHERE id = ?", [po.qty, po.inventory_id]);

          // 4. Update status PO
          db.run("UPDATE purchase_orders SET status = 'Completed', transaction_id = ? WHERE id = ?", [txId, poId], (errPo) => {
            if (errPo) { db.run("ROLLBACK"); return res.status(500).json({ error: errPo.message }); }
            db.run("COMMIT", (errCommit) => {
              if (errCommit) return res.status(500).json({ error: errCommit.message });
              res.json({ message: "PO Received, Inventory Updated, and Journal Created" });
            });
          });
      });
    });
  });
});

// Sales & HPP API
app.get('/api/sales', (req, res) => {
  db.all(`
    SELECT so.*, i.name as item_name 
    FROM sales_orders so 
    LEFT JOIN inventory i ON so.inventory_id = i.id 
    ORDER BY so.date DESC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/sales', (req, res) => {
  const { so_number, customer_name, date, inventory_id, qty, selling_price } = req.body;
  const total_amount = qty * selling_price;

  db.get("SELECT * FROM inventory WHERE id = ?", [inventory_id], (err, item) => {
    if (err || !item) return res.status(404).json({ error: "Item not found" });
    if (item.stock < qty) return res.status(400).json({ error: "Insufficient stock" });

    const cogs_total = item.unit_price * qty; // HPP Total

    db.serialize(() => {
      db.run("BEGIN TRANSACTION");

      // 1. Transaction: Pendapatan Penjualan (Kas Masuk)
      const desc = `Penjualan #${so_number} ke ${customer_name}`;
      db.run("INSERT INTO transactions (date, description, type, amount) VALUES (?, ?, 'Income', ?)", 
        [date, desc, total_amount], function(errTx) {
          if (errTx) { db.run("ROLLBACK"); return res.status(500).json({ error: errTx.message }); }
          const txId = this.lastID;

          // 2. Jurnal Penjualan: Kas (1100) Debit, Pendapatan (4100) Kredit
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1100', 'Debit', ?)", [txId, total_amount]);
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '4100', 'Credit', ?)", [txId, total_amount]);
          db.run("UPDATE accounts SET balance = balance + ? WHERE code = '1100'", [total_amount]);
          db.run("UPDATE accounts SET balance = balance + ? WHERE code = '4100'", [total_amount]);

          // 3. Jurnal HPP: HPP (5100) Debit, Persediaan (1400) Kredit
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '5100', 'Debit', ?)", [txId, cogs_total]);
          db.run("INSERT INTO journal (transaction_id, account_code, type, amount) VALUES (?, '1400', 'Credit', ?)", [txId, cogs_total]);
          db.run("UPDATE accounts SET balance = balance + ? WHERE code = '5100'", [cogs_total]);
          db.run("UPDATE accounts SET balance = balance - ? WHERE code = '1400'", [cogs_total]);

          // 4. Update Inventory (Stok Keluar)
          db.run("INSERT INTO inventory_trx (inventory_id, date, type, qty, notes) VALUES (?, ?, 'OUT', ?, ?)", 
            [inventory_id, date, qty, `Penjualan SO #${so_number}`]);
          db.run("UPDATE inventory SET stock = stock - ? WHERE id = ?", [qty, inventory_id]);

          // 5. Record Sales Order
          db.run("INSERT INTO sales_orders (so_number, customer_name, date, inventory_id, qty, selling_price, total_amount, cogs_total, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", 
            [so_number, customer_name, date, inventory_id, qty, selling_price, total_amount, cogs_total, txId], function(errSo) {
              if (errSo) { db.run("ROLLBACK"); return res.status(500).json({ error: errSo.message }); }
              
              db.run("COMMIT", (errCommit) => {
                if (errCommit) return res.status(500).json({ error: errCommit.message });
                res.json({ message: "Sales Order Processed Successfully" });
              });
          });
      });
    });
  });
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

const PORT = 5000;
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
  console.log(`🚀 NexaFinance Server is Running!`);
  console.log(`===================================================`);
  console.log(`💻 Akses dari PC/Laptop     : http://localhost:${PORT}`);
  console.log(`📱 Akses dari HP/Tablet     : http://${localIp}:${PORT}`);
  console.log(`   (Pastikan HP/Tablet satu WiFi dengan PC ini)`);
  console.log(`===================================================\n`);
});
