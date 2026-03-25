import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Plus, Search, Calendar, Save, ArrowDownRight, ArrowUpRight, Download, Trash2 } from 'lucide-react';
import html2pdf from 'html2pdf.js';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    type: 'Income',
    amount: '',
    mainAccount: '1100', // Kas
    categoryAccount: '4100' // Pendapatan
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    axios.get('/api/transactions')
      .then(res => setTransactions(res.data))
      .catch(console.error);
      
    axios.get('/api/accounts')
      .then(res => setAccounts(res.data))
      .catch(console.error);
  };

  const handleTypeChange = (type) => {
    setFormData({
      ...formData,
      type,
      categoryAccount: type === 'Income' ? '4100' : '6200'
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    axios.post('/api/transactions', formData)
      .then(() => {
        setShowForm(false);
        fetchData();
        setFormData({ ...formData, description: '', amount: '' });
      })
      .catch(console.error);
  };

  const handleDeleteTransaction = (id, type) => {
    if (window.confirm(`Yakin ingin membatalkan dan menghapus ${type === 'Income' ? 'Pemasukan' : 'Pengeluaran'} ini? Saldo Buku Besar akan otomatis dikembalikan (di-reverse).`)) {
      axios.delete(`/api/transactions/${id}`)
        .then(() => {
          alert('Transaksi berhasil dibatalkan dan saldo telah disesuaikan.');
          fetchData();
        })
        .catch(err => {
          console.error(err);
          alert('Gagal menghapus transaksi. Data mungkin masih terkait dengan PO/SO.');
        });
    }
  };

  const handleDownloadPDF = (tx) => {
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="padding: 40px; font-family: sans-serif; color: #333; max-width: 800px; margin: auto;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="margin: 0; color: #4f46e5; font-size: 24px;">NexaFinance</h1>
            <p style="margin: 5px 0 0 0; color: #666;">Bukti Transaksi Resmi</p>
          </div>
          <div style="text-align: right;">
            <p style="margin: 0; font-weight: bold;">ID: TRX-${tx.id.toString().padStart(6, '0')}</p>
            <p style="margin: 5px 0 0 0; color: #666;">Tanggal: ${tx.date}</p>
          </div>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h3 style="margin-bottom: 10px; color: #444;">Detail Transaksi</h3>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; width: 30%; background: #f9f9f9;">Jenis</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${tx.type === 'Income' ? 'Pemasukan (Kas Masuk)' : 'Pengeluaran (Kas Keluar)'}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; background: #f9f9f9;">Keterangan</td>
              <td style="padding: 10px; border: 1px solid #ddd;">${tx.description}</td>
            </tr>
          </table>
        </div>

        <div style="border-top: 2px solid #eee; padding-top: 20px; display: flex; justify-content: flex-end;">
          <div style="width: 50%;">
            <table style="width: 100%;">
              <tr>
                <td style="padding: 5px 0; font-size: 18px;">Total Nominal</td>
                <td style="padding: 5px 0; text-align: right; font-size: 24px; font-weight: bold; color: ${tx.type === 'Income' ? '#10b981' : '#ef4444'};">
                  Rp ${tx.amount.toLocaleString('id-ID')}
                </td>
              </tr>
            </table>
          </div>
        </div>

        <div style="margin-top: 50px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
          Dokumen ini digenerate secara otomatis oleh sistem NexaFinance dan sah tanpa tanda tangan fisik.
        </div>
      </div>
    `;

    const opt = {
      margin:       1,
      filename:     `Transaksi_${tx.date}_${tx.id}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Transaksi</h1>
          <p className="text-muted">Catat pemasukan dan pengeluaran. Jurnal dibuat secara otomatis.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> {showForm ? 'Batal' : 'Transaksi Baru'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-6 animate-fade-in delay-100">
          <h3 className="text-h4 font-bold mb-4">Catat Transaksi Baru</h3>
          
          <div className="d-flex gap-4 mb-4">
            <button 
              className={`btn ${formData.type === 'Income' ? 'btn-success' : 'btn-secondary'}`}
              onClick={() => handleTypeChange('Income')}
            >
              <ArrowUpRight size={18} /> Pemasukan
            </button>
            <button 
              className={`btn ${formData.type === 'Expense' ? 'btn-danger' : 'btn-secondary'}`}
              onClick={() => handleTypeChange('Expense')}
            >
              <ArrowDownRight size={18} /> Pengeluaran
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Tanggal</label>
              <input type="date" className="form-control" 
                value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} required />
            </div>
            
            <div className="form-group">
              <label className="form-label">Keterangan</label>
              <input type="text" className="form-control" placeholder="Contoh: Penjualan dari pelanggan A"
                value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required />
            </div>

            <div className="form-group">
              <label className="form-label">Akun Pembayaran (Kas/Bank)</label>
              <select className="form-control" value={formData.mainAccount} onChange={e => setFormData({...formData, mainAccount: e.target.value})}>
                {accounts.filter(a => a.type === 'Asset' || a.type === 'Liability').map(acc => (
                  <option key={acc.code} value={acc.code}>{acc.code} - {acc.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Kategori Transaksi</label>
              <select className="form-control" value={formData.categoryAccount} onChange={e => setFormData({...formData, categoryAccount: e.target.value})}>
                {accounts.filter(a => formData.type === 'Income' ? a.type === 'Revenue' : a.type === 'Expense').map(acc => (
                  <option key={acc.code} value={acc.code}>{acc.code} - {acc.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Jumlah (Rp)</label>
              <input type="number" className="form-control" placeholder="0" style={{ fontSize: '1.25rem', fontWeight: 'bold' }}
                value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} required min="1" />
            </div>

            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-primary">
                <Save size={18} /> Simpan Transaksi
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card delay-200">
        <h3 className="text-h4 font-bold mb-4">Riwayat Transaksi</h3>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Keterangan</th>
                <th>Jenis</th>
                <th>Jumlah</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan="4" className="text-center p-4">Belum ada transaksi tercatat.</td></tr>
              ) : (
                transactions.map(tx => (
                  <tr key={tx.id}>
                    <td><div className="d-flex align-items-center gap-2"><Calendar size={14} className="text-muted"/> {tx.date}</div></td>
                    <td className="text-primary font-medium">{tx.description}</td>
                    <td>
                      <span className={`badge ${tx.type === 'Income' ? 'badge-success' : 'badge-danger'}`}>
                        {tx.type === 'Income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className={`font-semibold ${tx.type === 'Income' ? 'text-success' : 'text-danger'}`}>
                      {tx.type === 'Income' ? '+' : '-'} Rp {tx.amount.toLocaleString('id-ID')}
                    </td>
                    <td className="text-right d-flex justify-content-end gap-2">
                      <button 
                        onClick={() => handleDownloadPDF(tx)}
                        className="btn btn-secondary text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                      >
                        <Download size={14} /> Unduh PDF
                      </button>
                      <button 
                        onClick={() => handleDeleteTransaction(tx.id, tx.type)}
                        className="btn btn-danger text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                        style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                      >
                        <Trash2 size={14} /> Hapus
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

export default Transactions;
