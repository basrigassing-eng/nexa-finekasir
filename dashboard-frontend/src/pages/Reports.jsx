import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Pickaxe, TrendingUp, TrendingDown, Scale } from 'lucide-react';

const Reports = () => {
  const [pl, setPl] = useState(null);
  const [bs, setBs] = useState(null);
  const [activeTab, setActiveTab] = useState('pl');

  useEffect(() => {
    axios.get('/api/reports/pl').then(res => setPl(res.data)).catch(console.error);
    axios.get('/api/reports/bs').then(res => setBs(res.data)).catch(console.error);
  }, []);

  if (!pl || !bs) return <div className="p-6">Memuat laporan...</div>;

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Laporan Keuangan</h1>
          <p className="text-muted">Buat laporan keuangan real-time secara otomatis.</p>
        </div>
        <button className="btn btn-secondary btn-print no-print" onClick={() => window.print()}>
          Cetak {activeTab === 'pl' ? 'Laba Rugi' : 'Neraca'}
        </button>
      </div>

      <div className="d-flex gap-4 mb-6">
        <button 
          className={`btn ${activeTab === 'pl' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('pl')}
        >
          <TrendingUp size={18} /> Laba Rugi (Profit & Loss)
        </button>
        <button 
          className={`btn ${activeTab === 'bs' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('bs')}
        >
          <Scale size={18} /> Neraca (Balance Sheet)
        </button>
      </div>

      {activeTab === 'pl' && (
        <div className="grid grid-cols-2 gap-6 animate-fade-in">
          <div className="card">
            <h3 className="text-h4 font-bold mb-4 text-success d-flex align-items-center gap-2">
              <TrendingUp size={20} /> Pendapatan (Revenue)
            </h3>
            <div className="table-responsive">
              <table className="table">
                <tbody>
                  {pl.revenues.map(acc => (
                    <tr key={acc.code}>
                      <td className="text-primary">{acc.code} - {acc.name}</td>
                      <td className="text-right font-medium">Rp {acc.balance.toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <td className="font-bold">Total Pendapatan</td>
                    <td className="text-right font-bold text-success">Rp {Number(pl.totalRev).toLocaleString('id-ID')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="text-h4 font-bold mb-4 text-danger d-flex align-items-center gap-2">
              <TrendingDown size={20} /> Beban (Expenses)
            </h3>
            <div className="table-responsive">
              <table className="table">
                <tbody>
                  {pl.expenses.map(acc => (
                    <tr key={acc.code}>
                      <td className="text-primary">{acc.code} - {acc.name}</td>
                      <td className="text-right font-medium">Rp {Number(acc.balance).toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <td className="font-bold">Total Beban</td>
                    <td className="text-right font-bold text-danger">Rp {Number(pl.totalExp).toLocaleString('id-ID')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="d-flex justify-content-between align-items-center">
              <h3 className="text-h3 font-bold">Laba Bersih (Net Profit)</h3>
              <div className={`text-h2 font-bold ${pl.netProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                Rp {pl.netProfit.toLocaleString('id-ID')}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'bs' && (
        <div className="grid grid-cols-2 gap-6 animate-fade-in">
          <div className="card">
            <h3 className="text-h4 font-bold mb-4 text-info d-flex align-items-center gap-2">
              <Pickaxe size={20} /> Harta (Assets)
            </h3>
            <div className="table-responsive">
              <table className="table">
                <tbody>
                  {bs.assets.map(acc => (
                    <tr key={acc.code}>
                      <td className="text-primary">{acc.code} - {acc.name}</td>
                      <td className="text-right font-medium">Rp {acc.balance.toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <td className="font-bold">Total Harta</td>
                    <td className="text-right font-bold text-info">Rp {bs.totalAssets.toLocaleString('id-ID')}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="d-flex flex-column gap-6">
            <div className="card">
              <h3 className="text-h4 font-bold mb-4 text-warning">Kewajiban (Liabilities)</h3>
              <div className="table-responsive">
                <table className="table">
                  <tbody>
                    {bs.liabilities.map(acc => (
                      <tr key={acc.code}>
                        <td className="text-primary">{acc.code} - {acc.name}</td>
                        <td className="text-right font-medium">Rp {acc.balance.toLocaleString('id-ID')}</td>
                      </tr>
                    ))}
                    <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                      <td className="font-bold">Total Kewajiban</td>
                      <td className="text-right font-bold text-warning">Rp {bs.totalLiabilities.toLocaleString('id-ID')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h3 className="text-h4 font-bold mb-4 text-success">Modal (Equity)</h3>
              <div className="table-responsive">
                <table className="table">
                  <tbody>
                    {bs.equity.map(acc => (
                      <tr key={acc.code}>
                        <td className="text-primary">{acc.code} - {acc.name}</td>
                        <td className="text-right font-medium">Rp {acc.balance.toLocaleString('id-ID')}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="text-primary">Laba Tahun Berjalan</td>
                      <td className="text-right font-medium">Rp {bs.netProfit.toLocaleString('id-ID')}</td>
                    </tr>
                    <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                      <td className="font-bold">Total Modal Ekuitas</td>
                      <td className="text-right font-bold text-success">Rp {(bs.totalEquityBase + bs.netProfit).toLocaleString('id-ID')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="d-flex justify-content-between align-items-center">
              <h3 className="text-h3 font-bold">Total Kewajiban & Modal</h3>
              <div className={`text-h2 font-bold ${bs.isBalanced ? 'text-primary' : 'text-danger'}`}>
                Rp {bs.totalEquityAndLiabilities.toLocaleString('id-ID')}
              </div>
            </div>
            {!bs.isBalanced && (
              <div className="mt-2 text-danger text-sm text-right">Peringatan: Neraca tidak seimbang!</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
