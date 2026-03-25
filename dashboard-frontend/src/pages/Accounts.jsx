import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Search, Edit2 } from 'lucide-react';

const Accounts = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get('/api/accounts')
      .then(res => {
        setAccounts(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const translateType = (type) => {
    const types = {
      'Asset': 'Harta',
      'Liability': 'Kewajiban',
      'Equity': 'Modal',
      'Revenue': 'Pendapatan',
      'Expense': 'Beban'
    };
    return types[type] || type;
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Daftar Akun</h1>
          <p className="text-muted">Kelola daftar akun standar UMKM Anda (Chart of Accounts).</p>
        </div>
        <button className="btn btn-primary">
          <Plus size={18} /> Tambah Akun
        </button>
      </div>

      <div className="card">
        <div className="d-flex align-items-center mb-4">
          <div className="topbar-search" style={{ width: '100%', maxWidth: '400px' }}>
            <Search size={18} className="text-muted" />
            <input type="text" placeholder="Cari akun berdasarkan kode atau nama..." />
          </div>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Kode Akun</th>
                <th>Nama Akun</th>
                <th>Jenis</th>
                <th>Saldo Saat Ini</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="text-center p-4">Memuat data...</td></tr>
              ) : accounts.length === 0 ? (
                <tr><td colSpan="5" className="text-center p-4">Data akun tidak ditemukan.</td></tr>
              ) : (
                accounts.map(acc => (
                  <tr key={acc.id}>
                    <td className="font-medium text-accent">{acc.code}</td>
                    <td className="text-primary font-medium">{acc.name}</td>
                    <td>
                      <span className={`badge ${
                        acc.type === 'Asset' ? 'badge-info' : 
                        acc.type === 'Liability' ? 'badge-warning' :
                        acc.type === 'Equity' ? 'badge-success' :
                        acc.type === 'Revenue' ? 'badge-success' : 'badge-danger'
                      }`}>
                        {translateType(acc.type)}
                      </span>
                    </td>
                    <td className="font-semibold text-primary">Rp {acc.balance.toLocaleString('id-ID')}</td>
                    <td>
                      <button className="btn-icon" title="Edit Akun">
                        <Edit2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Accounts;
