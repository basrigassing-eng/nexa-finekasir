import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownRight, DollarSign, Wallet, BookOpen } from 'lucide-react';

const Dashboard = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios.get('/api/dashboard')
      .then(res => setData(res.data))
      .catch(console.error);
  }, []);

  if (!data) return <div className="p-6">Memuat dashboard...</div>;

  const stats = [
    { title: "Total Pendapatan", amount: `Rp ${Number(data.revenue).toLocaleString('id-ID')}`, 
      change: "Tahun Ini", isPositive: true, icon: <DollarSign size={24} /> },
    { title: "Total Pengeluaran", amount: `Rp ${Number(data.expense).toLocaleString('id-ID')}`, 
      change: "Tahun Ini", isPositive: false, icon: <Wallet size={24} /> },
    { title: "Laba Bersih", amount: `Rp ${Number(data.netProfit).toLocaleString('id-ID')}`, 
      change: "Tahun Ini", isPositive: Number(data.netProfit) >= 0, icon: <ArrowUpRight size={24} /> },
    { title: "Saldo Kas", amount: `Rp ${Number(data.cashBalance).toLocaleString('id-ID')}`, 
      change: "Tersedia", isPositive: Number(data.cashBalance) >= 0, icon: <ArrowDownRight size={24} /> }
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Dashboard Keuangan</h1>
          <p className="text-muted">Ringkasan performa bisnis Anda.</p>
        </div>
        <Link to="/transactions" className="btn btn-primary">
          <DollarSign size={18} />
          Transaksi Baru
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6 delay-100">
        {stats.map((stat, idx) => (
          <div key={idx} className="card">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="text-muted font-medium">{stat.title}</div>
              <div className={`p-2 rounded-lg ${stat.isPositive ? 'text-success bg-success-light' : 'text-danger bg-danger-light'}`} style={{background: 'rgba(255,255,255,0.05)'}}>
                {stat.icon}
              </div>
            </div>
            <div className="text-h3 font-bold mb-2">{stat.amount}</div>
            <div className="d-flex align-items-center gap-2">
              <span className="text-sm text-muted">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6 delay-200">
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h3 className="text-h4 font-bold">Transaksi Terakhir</h3>
            <Link to="/transactions" className="text-accent text-sm font-medium">Lihat Semua</Link>
          </div>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Keterangan</th>
                  <th>Jenis</th>
                  <th>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.length === 0 ? (
                  <tr><td colSpan="4" className="text-center text-muted">Belum ada transaksi</td></tr>
                ) : (
                  data.recentTransactions.map(tx => (
                    <tr key={tx.id}>
                      <td>{tx.date}</td>
                      <td className="text-primary font-medium">{tx.description}</td>
                      <td>
                        <span className={`badge ${tx.type === 'Income' ? 'badge-success' : 'badge-danger'}`}>
                          {tx.type === 'Income' ? 'Pemasukan' : 'Pengeluaran'}
                        </span>
                      </td>
                      <td className={`font-semibold ${tx.type === 'Income' ? 'text-success' : 'text-danger'}`}>
                        {tx.type === 'Income' ? '+' : '-'} Rp {tx.amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        <div className="card">
          <h3 className="text-h4 font-bold mb-4">Aksi Cepat</h3>
          <div className="d-flex flex-column gap-3">
            <Link to="/transactions" className="btn btn-secondary" style={{width: '100%', justifyContent: 'flex-start'}}>
              <ArrowUpRight size={18} className="text-success" /> Catat Pemasukan
            </Link>
            <Link to="/transactions" className="btn btn-secondary" style={{width: '100%', justifyContent: 'flex-start'}}>
              <ArrowDownRight size={18} className="text-danger" /> Catat Pengeluaran
            </Link>
            <Link to="/ledger" className="btn btn-secondary" style={{width: '100%', justifyContent: 'flex-start'}}>
              <BookOpen size={18} className="text-info" /> Lihat Buku Besar
            </Link>
            <Link to="/reports" className="btn btn-secondary" style={{width: '100%', justifyContent: 'flex-start'}}>
              <Wallet size={18} className="text-accent" /> Laporan Keuangan
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
