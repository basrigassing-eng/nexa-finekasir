import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, Plus, Search, Archive, ArrowRight, ArrowLeft, Trash2 } from 'lucide-react';

const Inventory = () => {
  const [items, setItems] = useState([]);
  const [showItemForm, setShowItemForm] = useState(false);
  const [showTrxForm, setShowTrxForm] = useState(false);
  
  const [itemForm, setItemForm] = useState({ code: '', name: '', category: 'Bahan Baku', unit_price: '' });
  const [trxForm, setTrxForm] = useState({ inventory_id: '', date: new Date().toISOString().split('T')[0], type: 'IN', qty: '', notes: '' });

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = () => {
    axios.get('/api/inventory')
      .then(res => setItems(res.data))
      .catch(console.error);
  };

  const handleItemSubmit = (e) => {
    e.preventDefault();
    axios.post('/api/inventory', itemForm)
      .then(() => {
        setShowItemForm(false);
        fetchInventory();
        setItemForm({ code: '', name: '', category: 'Bahan Baku', unit_price: '' });
      })
      .catch(console.error);
  };

  const handleDeleteItem = (id, name) => {
    if (window.confirm(`Yakin ingin menghapus barang "${name}" dari inventaris?`)) {
      axios.delete(`/api/inventory/${id}`)
        .then(() => {
          alert('Barang berhasil dihapus.');
          fetchInventory();
        })
        .catch(err => {
          console.error(err);
          alert(err.response?.data?.error || 'Gagal menghapus barang.');
        });
    }
  };

  const handleTrxSubmit = (e) => {
    e.preventDefault();
    axios.post('/api/inventory/transaction', trxForm)
      .then(() => {
        setShowTrxForm(false);
        fetchInventory();
        setTrxForm({ ...trxForm, qty: '', notes: '' });
      })
      .catch(console.error);
  };

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Persediaan Barang (Inventory)</h1>
          <p className="text-muted">Kelola stok bahan baku dan barang jadi Anda secara terpusat.</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-secondary" onClick={() => {setShowTrxForm(!showTrxForm); setShowItemForm(false); }}>
            <ArrowRight size={18} /> Mutasi Stok
          </button>
          <button className="btn btn-primary" onClick={() => {setShowItemForm(!showItemForm); setShowTrxForm(false); }}>
            <Plus size={18} /> Barang Baru
          </button>
        </div>
      </div>

      {showItemForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-primary)'}}>
          <h3 className="text-h4 font-bold mb-4">Daftarkan Barang Baru</h3>
          <form onSubmit={handleItemSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Kode SKU / SKU Code</label>
              <input type="text" className="form-control" placeholder="Cth: BRG-001" required
                value={itemForm.code} onChange={e => setItemForm({...itemForm, code: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Nama Barang</label>
              <input type="text" className="form-control" required
                value={itemForm.name} onChange={e => setItemForm({...itemForm, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Kategori</label>
              <select className="form-control" value={itemForm.category} onChange={e => setItemForm({...itemForm, category: e.target.value})}>
                <option value="Bahan Baku">Bahan Baku (Raw Material)</option>
                <option value="Barang Jadi">Barang Jadi (Finished Good)</option>
                <option value="Packaging">Kemasan</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Harga Satuan (Rp)</label>
              <input type="number" className="form-control" required min="0"
                value={itemForm.unit_price} onChange={e => setItemForm({...itemForm, unit_price: parseFloat(e.target.value)})} />
            </div>
            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-primary">Simpan Barang</button>
            </div>
          </form>
        </div>
      )}

      {showTrxForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-success)'}}>
          <h3 className="text-h4 font-bold mb-4">Catat Mutasi Stok (Masuk/Keluar)</h3>
          <form onSubmit={handleTrxSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Pilih Barang</label>
              <select className="form-control" required value={trxForm.inventory_id} onChange={e => setTrxForm({...trxForm, inventory_id: e.target.value})}>
                <option value="">-- Pilih Barang --</option>
                {items.map(item => <option key={item.id} value={item.id}>[{item.code}] {item.name} (Stok: {item.stock})</option>)}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Jenis Mutasi</label>
              <select className="form-control" value={trxForm.type} onChange={e => setTrxForm({...trxForm, type: e.target.value})}>
                <option value="IN">Stok Masuk (+)</option>
                <option value="OUT">Stok Keluar (-)</option>
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Tanggal</label>
              <input type="date" className="form-control" required
                value={trxForm.date} onChange={e => setTrxForm({...trxForm, date: e.target.value})} />
            </div>

            <div className="form-group">
              <label className="form-label">Kuantitas (Qty)</label>
              <input type="number" className="form-control" required min="1"
                value={trxForm.qty} onChange={e => setTrxForm({...trxForm, qty: parseInt(e.target.value)})} />
            </div>

            <div className="form-group">
              <label className="form-label">Catatan</label>
              <input type="text" className="form-control" placeholder="Cth: Produksi harian / Pembelian supplier" required
                value={trxForm.notes} onChange={e => setTrxForm({...trxForm, notes: e.target.value})} />
            </div>

            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-primary">Konfirmasi Mutasi</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="card d-flex align-items-center gap-4">
          <div className="p-3 bg-secondary rounded-lg"><Package size={24} className="text-info" /></div>
          <div>
            <div className="text-muted text-sm">Total Jenis Barang</div>
            <div className="text-h3 font-bold">{items.length}</div>
          </div>
        </div>
        <div className="card d-flex align-items-center gap-4">
          <div className="p-3 bg-secondary rounded-lg"><Archive size={24} className="text-success" /></div>
          <div>
            <div className="text-muted text-sm">Total Nilai Persediaan</div>
            <div className="text-h3 font-bold text-success">
              Rp {items.reduce((s, i) => s + (Number(i.stock) * Number(i.unit_price)), 0).toLocaleString('id-ID')}
            </div>
          </div>
        </div>
      </div>

      <div className="card delay-200">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3 className="text-h4 font-bold">Daftar Stok Saat Ini</h3>
          <div className="topbar-search">
            <Search size={18} className="text-muted" />
            <input type="text" placeholder="Cari barang..." />
          </div>
        </div>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Kode SKU</th>
                <th>Nama Barang</th>
                <th>Kategori</th>
                <th>Harga Satuan</th>
                <th>Sisa Stok</th>
                <th>Total Nilai</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan="7" className="text-center p-4">Belum ada barang di inventaris.</td></tr>
              ) : items.map(item => (
                <tr key={item.id}>
                  <td className="font-medium text-muted">{item.code}</td>
                  <td className="text-primary font-medium">{item.name}</td>
                  <td><span className="badge badge-info">{item.category}</span></td>
                  <td>Rp {Number(item.unit_price).toLocaleString('id-ID')}</td>
                  <td className={`font-bold ${item.stock <= 5 ? 'text-danger' : 'text-primary'}`}>{item.stock}</td>
                  <td className="font-bold text-success font-medium">Rp {(Number(item.stock) * Number(item.unit_price)).toLocaleString('id-ID')}</td>
                  <td>
                    {item.stock <= 5 ? 
                      <span className="badge badge-danger">Re-Order</span> : 
                      <span className="badge badge-success">Aman</span>}
                  </td>
                  <td className="text-right">
                    <button 
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      className="btn btn-danger text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                      style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}
                    >
                      <Trash2 size={14} />
                    </button>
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

export default Inventory;
