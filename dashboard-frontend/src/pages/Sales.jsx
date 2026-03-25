import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingBag, ArrowRight, Tag, Activity, Download } from 'lucide-react';
import html2pdf from 'html2pdf.js';

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [showSalesForm, setShowSalesForm] = useState(false);
  
  const [salesForm, setSalesForm] = useState({ 
    so_number: `SO-${Date.now().toString().slice(-6)}`, 
    customer_name: '', 
    date: new Date().toISOString().split('T')[0], 
    inventory_id: '', 
    qty: '',
    selling_price: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    axios.get('/api/sales').then(res => setSales(res.data)).catch(console.error);
    axios.get('/api/inventory').then(res => setInventory(res.data)).catch(console.error);
  };

  const handleSalesSubmit = (e) => {
    e.preventDefault();
    axios.post('/api/sales', salesForm)
      .then(() => {
        alert("Penjualan Berhasil Diproses!\n\nJurnal Otomatis Dibuat:\n1. Kas (+)\n2. Pendapatan Penjualan (+)\n3. HPP (+)\n4. Persediaan (-)");
        setShowSalesForm(false);
        fetchData();
        setSalesForm({ 
          so_number: `SO-${Date.now().toString().slice(-6)}`, 
          customer_name: '', 
          date: new Date().toISOString().split('T')[0], 
          inventory_id: '', 
          qty: '',
          selling_price: ''
        });
      })
      .catch(err => {
        console.error(err);
        alert(err.response?.data?.error || "Gagal memproses penjualan.");
      });
  };

  const handleDownloadPDF = (so) => {
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="padding: 40px; font-family: sans-serif; color: #333; max-width: 800px; margin: auto;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="margin: 0; color: #4f46e5; font-size: 24px;">NexaFinance</h1>
            <p style="margin: 5px 0 0 0; color: #666;">Faktur Penjualan (Invoice)</p>
          </div>
          <div style="text-align: right;">
            <p style="margin: 0; font-weight: bold;">No: ${so.so_number}</p>
            <p style="margin: 5px 0 0 0; color: #666;">Tanggal: ${so.date}</p>
          </div>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h3 style="margin-bottom: 10px; color: #444;">Tagihan Kepada:</h3>
          <p style="margin: 0; font-size: 16px;"><strong>${so.customer_name}</strong></p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f9f9f9;">
              <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Deskripsi Barang</th>
              <th style="padding: 10px; border: 1px solid #ddd; text-align: center;">Qty</th>
              <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Total Harga</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">${so.item_name}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: center;">${so.qty}</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">Rp ${so.total_amount.toLocaleString('id-ID')}</td>
            </tr>
          </tbody>
        </table>

        <div style="display: flex; justify-content: flex-end;">
          <div style="width: 50%;">
            <table style="width: 100%;">
              <tr>
                <td style="padding: 5px 0; font-size: 18px; font-weight: bold;">Grand Total</td>
                <td style="padding: 5px 0; text-align: right; font-size: 24px; font-weight: bold; color: #10b981;">
                  Rp ${so.total_amount.toLocaleString('id-ID')}
                </td>
              </tr>
            </table>
          </div>
        </div>

        <div style="margin-top: 50px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
          Terima kasih atas kepercayaan Anda berbisnis dengan kami!
        </div>
      </div>
    `;

    const opt = {
      margin:       1,
      filename:     `Invoice_${so.so_number}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  };

  const selectedItem = inventory.find(i => i.id === parseInt(salesForm.inventory_id));

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Penjualan (Sales Order)</h1>
          <p className="text-muted">Proses pesanan pelanggan, potong stok otomatis, dan hitung HPP.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowSalesForm(!showSalesForm)}>
          <ShoppingBag size={18} /> Transaksi Penjualan Baru
        </button>
      </div>

      {showSalesForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-success)'}}>
          <h3 className="text-h4 font-bold mb-4">Kasir / Buat Pesanan Penjualan</h3>
          <form onSubmit={handleSalesSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Nomor SO / Nota</label>
              <input type="text" className="form-control text-muted" readOnly value={salesForm.so_number} />
            </div>
            
            <div className="form-group">
              <label className="form-label">Tanggal Transaksi</label>
              <input type="date" className="form-control" required
                value={salesForm.date} onChange={e => setSalesForm({...salesForm, date: e.target.value})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Nama Pelanggan (Customer)</label>
              <input type="text" className="form-control" placeholder="Bpk. Budi / Nama Toko" required
                value={salesForm.customer_name} onChange={e => setSalesForm({...salesForm, customer_name: e.target.value})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Barang yang Dijual</label>
              {inventory.length === 0 ? (
                <div className="alert alert-warning p-3 mt-1" style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '8px', color: '#b45309' }}>
                  <strong>Gudang Kosong!</strong> Belum ada barang yang didaftarkan. Harap masuk menu <b>Inventaris</b> untuk mendaftarkan barang baru sebelum melakukan penjualan.
                </div>
              ) : (
                <select className="form-control" required value={salesForm.inventory_id} onChange={e => setSalesForm({...salesForm, inventory_id: e.target.value})}>
                  <option value="">-- Pilih Barang --</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id} disabled={item.stock <= 0}>
                      [{item.code}] {item.name} - {item.stock <= 0 ? "⚠️ STOK HABIS (Beli via Kas Masuk/PO dulu)" : `Stok Sisa: ${item.stock}`}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Kuantitas (Qty)</label>
              <input type="number" className="form-control" required min="1" max={selectedItem?.stock || ""}
                value={salesForm.qty} onChange={e => setSalesForm({...salesForm, qty: parseInt(e.target.value)})} />
            </div>

            <div className="form-group">
              <label className="form-label">Harga Jual Satuan (Rp)</label>
              <input type="number" className="form-control text-success" required min="0" placeholder="Harga Jual ke Pelanggan"
                value={salesForm.selling_price} onChange={e => setSalesForm({...salesForm, selling_price: parseFloat(e.target.value)})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2', background: 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: '8px' }}>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <label className="form-label text-success">Total Bayar (Pendapatan)</label>
                  <div className="text-h3 font-bold text-success mt-1">
                    Rp {((Number(salesForm.qty) || 0) * (Number(salesForm.selling_price) || 0)).toLocaleString('id-ID')}
                  </div>
                </div>
                {selectedItem && (
                  <div className="text-right">
                    <label className="form-label text-muted">Estimasi HPP Total (Dari DB)</label>
                    <div className="text-lg font-bold text-warning mt-1">
                      Rp {((Number(salesForm.qty) || 0) * Number(selectedItem.unit_price)).toLocaleString('id-ID')}
                    </div>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted mt-2 d-flex align-items-center gap-1">
                <ArrowRight size={12}/> Klik proses untuk otomatis menjurnal transaksi Pendapatan dan HPP (Harga Pokok Penjualan).
              </p>
            </div>

            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-success">
                <Activity size={18} /> Proses Penjualan & Cetak Jurnal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card delay-200">
        <h3 className="text-h4 font-bold mb-4">Riwayat Penjualan</h3>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>No. SO</th>
                <th>Tgl Penjualan</th>
                <th>Nama Pelanggan</th>
                <th>Barang & Qty</th>
                <th>Total Nominal</th>
                <th className="text-warning">Total HPP</th>
                <th>Status (Otomatis)</th>
                <th className="no-print">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr><td colSpan="7" className="text-center text-muted p-4">Belum ada transaksi penjualan tercatat.</td></tr>
              ) : sales.map(so => (
                <tr key={so.id}>
                  <td className="font-medium text-muted">#{so.so_number}</td>
                  <td>{so.date}</td>
                  <td className="text-primary font-medium">{so.customer_name}</td>
                  <td>{so.item_name} <span className="text-muted">(x{so.qty})</span></td>
                  <td className="font-semibold text-success">Rp {so.total_amount.toLocaleString('id-ID')}</td>
                  <td className="font-semibold text-warning">Rp {so.cogs_total.toLocaleString('id-ID')}</td>
                  <td>
                    <span className="badge badge-success d-flex align-items-center gap-1"><Tag size={12}/> Jurnal Dibuat & Stok Berkurang</span>
                  </td>
                  <td className="no-print">
                    <div className="d-flex gap-2 justify-content-end">
                      <button className="btn btn-secondary btn-print text-xs py-1 px-2" onClick={() => window.print()}>
                        Cetak Struk
                      </button>
                      <button 
                        onClick={() => handleDownloadPDF(so)}
                        className="btn btn-primary text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                      >
                        <Download size={14} /> Unduh PDF
                      </button>
                    </div>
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

export default Sales;
