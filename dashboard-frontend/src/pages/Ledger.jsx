import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, Filter } from 'lucide-react';

const Ledger = () => {
  const [journals, setJournals] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('ALL');

  useEffect(() => {
    axios.get('/api/journal')
      .then(res => setJournals(res.data))
      .catch(console.error);

    axios.get('/api/accounts')
      .then(res => setAccounts(res.data))
      .catch(console.error);
  }, []);

  const getFilteredJournals = () => {
    if (selectedAccount === 'ALL') return journals;
    return journals.filter(j => j.account_code === selectedAccount);
  };

  const filtered = getFilteredJournals();

  // Group by account if 'ALL' is selected, otherwise just show the selected
  const groupedJournals = filtered.reduce((acc, journal) => {
    if (!acc[journal.account_code]) {
      acc[journal.account_code] = {
        name: journal.account_name,
        entries: []
      };
    }
    acc[journal.account_code].entries.push(journal);
    return acc;
  }, {});

  return (
    <div className="animate-fade-in">
      <div className="d-flex justify-content-between align-items-center mb-6">
        <div>
          <h1 className="text-h2 font-bold mb-1">Buku Besar</h1>
          <p className="text-muted">Tampilan detail entri jurnal berdasarkan akun.</p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <Filter size={18} className="text-muted" />
          <select 
            className="form-control" 
            style={{ width: '250px' }}
            value={selectedAccount} 
            onChange={e => setSelectedAccount(e.target.value)}
          >
            <option value="ALL">Semua Akun</option>
            {accounts.map(acc => (
              <option key={acc.code} value={acc.code}>{acc.code} - {acc.name}</option>
            ))}
          </select>
        </div>
      </div>

      {Object.keys(groupedJournals).length === 0 ? (
        <div className="card text-center p-6">
          <BookOpen size={48} className="text-muted mx-auto mb-4" />
          <h3 className="text-h4 font-medium text-secondary">Entri Jurnal Tidak Ditemukan</h3>
          <p className="text-muted mt-2">Buat transaksi terlebih dahulu untuk melihat buku besar.</p>
        </div>
      ) : (
        Object.entries(groupedJournals).map(([code, data]) => (
          <div key={code} className="card mb-6">
            <div className="d-flex align-items-center gap-3 mb-4 pl-2 border-left" style={{ borderLeft: '4px solid var(--accent-primary)'}}>
              <h3 className="text-h4 font-bold">{data.name}</h3>
              <span className="badge badge-info">{code}</span>
            </div>
            
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Keterangan</th>
                    <th>Ref (ID Tx)</th>
                    <th className="text-right">Debit (Rp)</th>
                    <th className="text-right">Kredit (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {data.entries.map((entry, idx) => (
                    <tr key={idx}>
                      <td style={{ width: '15%' }}>{entry.date}</td>
                      <td className="text-primary">{entry.description}</td>
                      <td style={{ width: '15%' }} className="text-muted">#TX-{entry.transaction_id}</td>
                      <td className="text-right font-medium text-success">
                        {entry.type === 'Debit' ? entry.amount.toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="text-right font-medium text-danger">
                        {entry.type === 'Credit' ? entry.amount.toLocaleString('id-ID') : '-'}
                      </td>
                    </tr>
                  ))}
                  <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <td colSpan="3" className="text-right font-bold">Total:</td>
                    <td className="text-right font-bold text-success">
                      {data.entries.filter(e => e.type === 'Debit').reduce((sum, e) => sum + e.amount, 0).toLocaleString('id-ID')}
                    </td>
                    <td className="text-right font-bold text-danger">
                      {data.entries.filter(e => e.type === 'Credit').reduce((sum, e) => sum + e.amount, 0).toLocaleString('id-ID')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default Ledger;
