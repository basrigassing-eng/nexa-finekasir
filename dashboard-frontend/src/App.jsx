import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Accounts from './pages/Accounts';
import Transactions from './pages/Transactions';
import Ledger from './pages/Ledger';
import Reports from './pages/Reports';
import Inventory from './pages/Inventory';
import Payroll from './pages/Payroll';
import Procurement from './pages/Procurement';
import Sales from './pages/Sales';
import Login from './pages/Login';

function App() {
  const [user, setUser] = useState(null);

  // Auto-login from localStorage if available
  useEffect(() => {
    const savedUser = localStorage.getItem('nexa_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('nexa_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('nexa_user');
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout user={user} onLogout={handleLogout} />}>
          <Route index element={<Dashboard />} />
          <Route path="accounts" element={user.role === 'Admin' ? <Accounts /> : <Navigate to="/" />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="ledger" element={user.role === 'Admin' ? <Ledger /> : <Navigate to="/" />} />
          <Route path="reports" element={user.role === 'Admin' ? <Reports /> : <Navigate to="/" />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="payroll" element={user.role === 'Admin' ? <Payroll /> : <Navigate to="/" />} />
          <Route path="procurement" element={<Procurement />} />
          <Route path="sales" element={<Sales />} />
          <Route path="settings" element={<div className="p-6 text-h3">Pengaturan (Segera Hadir)</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
