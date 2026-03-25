import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingCart, CheckCircle, Clock, Plus } from 'lucide-react';

const Procurement = () => {
  const [pos, setPos] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [showPOForm, setShowPOForm] = useState(false);
  
  const [poForm, setPoForm] = useState({ 
    po_number: `PO-${Date.now().toString().slice(-6)}`, 
    supplier_name: '', 
    date: new Date().toISOString().split('T')[0], 
    total_amount: '', 
    inventory_id: '', 
    qty: '' 
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    axios.get('/api/po').then(res => setPos(res.data)).catch(console.error);
    axios.get('/api/inventory').then(res => setInventory(res.data)).catch(console.error);
  };

  const handlePOSubmit = (e) => {
    e.preventDefault();
    axios.post('/api/po', poForm)
      .then(() => {
        setShowPOForm(false);
        fetchData();
        setPoForm({ 
          po_number: `PO-${Date.now().toString().slice(-6)}`, 
          supplier_name: '', 
          date: new Date().toISOString().split('T')[0], 
          total_amount: '', 
          inventory_id: '', 
          qty: '' 
        });
      })
      .catch(console.error);
  };

  const handleReceivePO = (id, number) => {
    if (window.confirm(`Apakah Anda yakin ingin memproses Penerimaan Barang untuk PO #${number}?\n\nIni akan:\n1. Mengurangi Saldo Kas\n2. Menambah Stok Barang`)) {
      const today = new Date().toISOString().split('T')[0];
      axios.post(`/api/po/${id}/receive`, { date: today })
        .then(() => {
          alert('Barang Berhasil Diterima!\nJurnal Transaksi & Penambahan Stok telah dicatat otomatis.');
          fetchData();
        })
        .catch(err => {
          console.error(err);
          alert('Gagal memproses penerimaan PO.');
        });
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Pengadaan Barang (Purchase Order)</h1>
          <p className="text-muted">Buat pesanan pembelian ke Supplier dan otomatis mencatat persediaan masuk.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowPOForm(!showPOForm)}>
          <Plus size={18} /> Buat PO Baru
        </button>
      </div>

      {showPOForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-warning)'}}>
          <h3 className="text-h4 font-bold mb-4">Formulir Purchase Order</h3>
          <form onSubmit={handlePOSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Nomor PO (Otomatis)</label>
              <input type="text" className="form-control text-muted" readOnly value={poForm.po_number} />
            </div>
            
            <div className="form-group">
              <label className="form-label">Tanggal Pesanan</label>
              <input type="date" className="form-control" required
                value={poForm.date} onChange={e => setPoForm({...poForm, date: e.target.value})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Nama Supplier / Pemasok</label>
              <input type="text" className="form-control" placeholder="PT Sukses Makmur" required
                value={poForm.supplier_name} onChange={e => setPoForm({...poForm, supplier_name: e.target.value})} />
            </div>

            <div className="form-group">
              <label className="form-label">Barang yang Dipesan</label>
              <select className="form-control" required value={poForm.inventory_id} onChange={e => setPoForm({...poForm, inventory_id: e.target.value})}>
                <option value="">-- Pilih Barang di Inventaris --</option>
                {inventory.map(item => <option key={item.id} value={item.id}>[{item.code}] {item.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Kuantitas (Qty)</label>
              <input type="number" className="form-control" required min="1"
                value={poForm.qty} onChange={e => setPoForm({...poForm, qty: parseInt(e.target.value)})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Total Tagihan (Rp)</label>
              <input type="number" className="form-control" required min="0" style={{ fontSize: '1.25rem', fontWeight: 'bold' }}
                value={poForm.total_amount} onChange={e => setPoForm({...poForm, total_amount: parseFloat(e.target.value)})} />
            </div>

            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-primary text-white" style={{ background: 'var(--accent-warning)', border: 'none', boxShadow: 'none' }}>
                <ShoppingCart size={18} /> Simpan Draft PO
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card delay-200">
        <h3 className="text-h4 font-bold mb-4">Daftar Purchase Order</h3>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>No. PO</th>
                <th>Supplier</th>
                <th>Tanggal</th>
                <th>Barang & Qty</th>
                <th>Total Value</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pos.length === 0 ? (
                <tr><td colSpan="7" className="text-center text-muted p-4">Belum ada dokumen PO dibuat.</td></tr>
              ) : pos.map(po => (
                <tr key={po.id}>
                  <td className="font-medium text-muted">#{po.po_number}</td>
                  <td className="text-primary font-medium">{po.supplier_name}</td>
                  <td>{po.date}</td>
                  <td>{po.item_name} <span className="text-muted">(x{po.qty})</span></td>
                  <td className="font-semibold text-warning">Rp {po.total_amount.toLocaleString('id-ID')}</td>
                  <td>
                    {po.status === 'Pending' ? (
                      <span className="badge badge-warning d-flex align-items-center gap-1"><Clock size={12}/> {po.status}</span>
                    ) : (
                      <span className="badge badge-success d-flex align-items-center gap-1"><CheckCircle size={12}/> Diterima</span>
                    )}
                  </td>
                  <td>
                    {po.status === 'Pending' && (
                      <button 
                        className="btn btn-sm btn-success" 
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        onClick={() => handleReceivePO(po.id, po.po_number)}
                      >
                        Terima Barang
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Procurement;
