import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Banknote, Plus, ArrowRight, Download, Trash2, PencilLine } from 'lucide-react';
import html2pdf from 'html2pdf.js';

const Payroll = () => {
  const [employees, setEmployees] = useState([]);
  const [payrolls, setPayrolls] = useState([]);
  const [showEmpForm, setShowEmpForm] = useState(false);
  const [showPayForm, setShowPayForm] = useState(false);
  const [editingEmpId, setEditingEmpId] = useState(null);
  
  const [empForm, setEmpForm] = useState({ nik: '', name: '', position: '', base_salary: '' });
  const [payForm, setPayForm] = useState({ 
    employee_id: '', 
    period: new Date().toISOString().slice(0, 7), // YYYY-MM
    date: new Date().toISOString().split('T')[0], 
    base_salary: 0, 
    bonus: 0, 
    deduction: 0 
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = () => {
    axios.get('/api/employees').then(res => setEmployees(res.data)).catch(console.error);
    axios.get('/api/payroll').then(res => setPayrolls(res.data)).catch(console.error);
  };

  const handleEmpSubmit = (e) => {
    e.preventDefault();
    if (editingEmpId) {
      axios.put(`/api/employees/${editingEmpId}`, empForm)
        .then(() => {
          setShowEmpForm(false);
          setEditingEmpId(null);
          fetchData();
          setEmpForm({ nik: '', name: '', position: '', base_salary: '' });
        })
        .catch(console.error);
    } else {
      axios.post('/api/employees', empForm)
        .then(() => {
          setShowEmpForm(false);
          fetchData();
          setEmpForm({ nik: '', name: '', position: '', base_salary: '' });
        })
        .catch(console.error);
    }
  };

  const handleEditEmp = (emp) => {
    setEditingEmpId(emp.id);
    setEmpForm({ nik: emp.nik, name: emp.name, position: emp.position, base_salary: emp.base_salary });
    setShowEmpForm(true);
    setShowPayForm(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteEmp = (id, name) => {
    if (window.confirm(`Yakin ingin menghapus data karyawan ${name}?`)) {
      axios.delete(`/api/employees/${id}`)
        .then(() => fetchData())
        .catch(err => alert('Gagal menghapus! Karyawan ini mungkin sudah memiliki riwayat penggajian.'));
    }
  };

  const handleCancelEdit = () => {
    setShowEmpForm(false);
    setEditingEmpId(null);
    setEmpForm({ nik: '', name: '', position: '', base_salary: '' });
  };

  const onSelectEmployee = (id) => {
    const emp = employees.find(e => e.id === parseInt(id));
    if (emp) {
      setPayForm({ ...payForm, employee_id: id, base_salary: emp.base_salary, bonus: 0, deduction: 0 });
    } else {
      setPayForm({ ...payForm, employee_id: '', base_salary: 0 });
    }
  };

  const handlePaySubmit = (e) => {
    e.preventDefault();
    
    // Check if payroll for this employee and period already exists
    const isDuplicate = payrolls.some(p => p.employee_id === parseInt(payForm.employee_id) && p.period === payForm.period);
    if (isDuplicate) {
      if (!window.confirm("Karyawan ini sudah menerima gaji untuk periode ini. Tetap proses penggajian tambahan?")) {
        return;
      }
    }
    
    axios.post('/api/payroll', payForm)
      .then(() => {
        setShowPayForm(false);
        fetchData();
        setPayForm({ ...payForm, employee_id: '', base_salary: 0, bonus: 0, deduction: 0 });
        alert("Gaji berhasil diproses! Jurnal otomatis telah dibuat (Kas berkurang, Beban Gaji bertambah).");
      })
      .catch(err => {
        console.error(err);
        alert("Gagal memproses gaji.");
      });
  };

  const handleDownloadPDF = (pay) => {
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="padding: 40px; font-family: sans-serif; color: #333; max-width: 800px; margin: auto;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px;">
          <div>
            <h1 style="margin: 0; color: #4f46e5; font-size: 24px;">NexaFinance</h1>
            <p style="margin: 5px 0 0 0; color: #666;">Slip Gaji Karyawan</p>
          </div>
          <div style="text-align: right;">
            <p style="margin: 0; font-weight: bold;">ID: PAY-${pay.id.toString().padStart(6, '0')}</p>
            <p style="margin: 5px 0 0 0; color: #666;">Tanggal Cetak: ${new Date().toISOString().split('T')[0]}</p>
          </div>
        </div>
        
        <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
          <div>
            <h3 style="margin-bottom: 5px; color: #444; font-size: 14px;">Diberikan Kepada:</h3>
            <p style="margin: 0; font-size: 18px; font-weight: bold;">${pay.employee_name}</p>
            <p style="margin: 5px 0 0 0;">Periode: ${pay.period}</p>
          </div>
          <div style="text-align: right;">
            <h3 style="margin-bottom: 5px; color: #444; font-size: 14px;">Tanggal Pembayaran:</h3>
            <p style="margin: 0; font-size: 16px;">${pay.date}</p>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
          <thead>
            <tr style="background: #f9f9f9;">
              <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">Keterangan</th>
              <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd;">Gaji Pokok</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right;">Rp ${pay.base_salary.toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd; color: #10b981;">Tunjangan / Bonus (+)</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right; color: #10b981;">Rp ${pay.bonus.toLocaleString('id-ID')}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #ddd; color: #ef4444;">Potongan (-)</td>
              <td style="padding: 10px; border: 1px solid #ddd; text-align: right; color: #ef4444;">Rp ${pay.deduction.toLocaleString('id-ID')}</td>
            </tr>
          </tbody>
        </table>

        <div style="display: flex; justify-content: flex-end;">
          <div style="width: 60%;">
            <table style="width: 100%;">
              <tr>
                <td style="padding: 10px 0; font-size: 18px; font-weight: bold; border-top: 2px solid #333;">Take Home Pay</td>
                <td style="padding: 10px 0; text-align: right; font-size: 24px; font-weight: bold; color: #4f46e5; border-top: 2px solid #333;">
                  Rp ${pay.net_salary.toLocaleString('id-ID')}
                </td>
              </tr>
            </table>
          </div>
        </div>

        <div style="margin-top: 60px; display: flex; justify-content: space-between;">
          <div style="text-align: center;">
            <p style="margin-bottom: 60px;">Penerima,</p>
            <p style="margin: 0; text-decoration: underline;">${pay.employee_name}</p>
          </div>
          <div style="text-align: center;">
            <p style="margin-bottom: 60px;">Finance / HRD,</p>
            <p style="margin: 0; text-decoration: underline;">NexaFinance Admin</p>
          </div>
        </div>

        <div style="margin-top: 50px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
          Dokumen ini dicetak dari sistem NexaFinance dan merupakan bukti pembayaran yang sah.
        </div>
      </div>
    `;

    const opt = {
      margin:       1,
      filename:     `SlipGaji_${pay.period}_${pay.employee_name.replace(/ /g, '_')}.pdf`,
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
          <h1 className="text-h2 font-bold mb-1">Penggajian (Payroll) & Karyawan</h1>
          <p className="text-muted">Kelola data karyawan dan bayar gaji dengan potongan otomatis ke buku besar.</p>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-secondary" onClick={() => {setShowEmpForm(!showEmpForm); setShowPayForm(false); setEditingEmpId(null); setEmpForm({ nik: '', name: '', position: '', base_salary: '' }); }}>
            <Plus size={18} /> Tambah Karyawan
          </button>
          <button className="btn btn-primary" onClick={() => {setShowPayForm(!showPayForm); setShowEmpForm(false); }}>
            <Banknote size={18} /> Proses Gaji
          </button>
        </div>
      </div>

      {showEmpForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-info)'}}>
          <h3 className="text-h4 font-bold mb-4">{editingEmpId ? 'Edit Data Karyawan' : 'Pendaftaran Karyawan Baru'}</h3>
          <form onSubmit={handleEmpSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Nomor Induk Karyawan (NIK)</label>
              <input type="text" className="form-control" required
                value={empForm.nik} onChange={e => setEmpForm({...empForm, nik: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Nama Lengkap</label>
              <input type="text" className="form-control" required
                value={empForm.name} onChange={e => setEmpForm({...empForm, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Jabatan (Position)</label>
              <input type="text" className="form-control" required
                value={empForm.position} onChange={e => setEmpForm({...empForm, position: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Gaji Pokok Default (Rp)</label>
              <input type="number" className="form-control" required min="0"
                value={empForm.base_salary} onChange={e => setEmpForm({...empForm, base_salary: parseFloat(e.target.value)})} />
            </div>
            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2 gap-2">
              {editingEmpId && (
                <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>BATAL</button>
              )}
              <button type="submit" className="btn btn-primary">{editingEmpId ? 'Update Data' : 'Simpan Karyawan'}</button>
            </div>
          </form>
        </div>
      )}

      {showPayForm && (
        <div className="card mb-6 animate-fade-in delay-100 border-left" style={{ borderLeft: '4px solid var(--accent-success)'}}>
          <h3 className="text-h4 font-bold mb-4">Proses Penggajian Karyawan</h3>
          <form onSubmit={handlePaySubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Pilih Karyawan</label>
              <select className="form-control" required value={payForm.employee_id} onChange={e => onSelectEmployee(e.target.value)}>
                <option value="">-- Pilih Karyawan --</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>[{emp.nik}] {emp.name} - {emp.position}</option>)}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Bulan Periode (YYYY-MM)</label>
              <input type="month" className="form-control" required
                value={payForm.period} onChange={e => setPayForm({...payForm, period: e.target.value})} />
            </div>
            
            <div className="form-group">
              <label className="form-label">Tanggal Pembayaran</label>
              <input type="date" className="form-control" required
                value={payForm.date} onChange={e => setPayForm({...payForm, date: e.target.value})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Gaji Pokok (Rp)</label>
              <input type="number" className="form-control" required min="0" readOnly style={{backgroundColor: 'rgba(255,255,255,0.02)'}}
                value={payForm.base_salary} />
            </div>

            <div className="form-group">
              <label className="form-label text-success">Total Bonus/Tunjangan (+)</label>
              <input type="number" className="form-control text-success" min="0"
                value={payForm.bonus} onChange={e => setPayForm({...payForm, bonus: parseFloat(e.target.value) || 0})} />
            </div>

            <div className="form-group">
              <label className="form-label text-danger">Total Potongan (-)</label>
              <input type="number" className="form-control text-danger" min="0"
                value={payForm.deduction} onChange={e => setPayForm({...payForm, deduction: parseFloat(e.target.value) || 0})} />
            </div>

            <div className="form-group" style={{ gridColumn: 'span 2', background: 'rgba(99, 102, 241, 0.1)', padding: '1rem', borderRadius: '8px' }}>
              <label className="form-label text-primary">Gaji Bersih (Take Home Pay)</label>
              <div className="text-h3 font-bold text-primary mt-1">
                Rp { (payForm.base_salary + payForm.bonus - payForm.deduction).toLocaleString('id-ID') }
              </div>
              <p className="text-xs text-muted mt-2 d-flex align-items-center gap-1">
                <ArrowRight size={12}/> Nominal ini akan memotong Akun Kas (1100) dan menjadi Beban Gaji (6100).
              </p>
            </div>

            <div style={{ gridColumn: 'span 2' }} className="d-flex justify-content-end mt-2">
              <button type="submit" className="btn btn-success" disabled={!payForm.employee_id}>
                <Banknote size={18} /> Jalankan Pembayaran Gaji
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-2 gap-6">
        <div className="card delay-200">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h3 className="text-h4 font-bold d-flex align-items-center gap-2"><Users size={20} className="text-info"/> Data Karyawan</h3>
          </div>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>NIK</th>
                  <th>Nama</th>
                  <th>Jabatan</th>
                  <th>Gaji Pokok</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr><td colSpan="5" className="text-center text-muted p-4">Belum ada karyawan</td></tr>
                ) : employees.map(emp => (
                  <tr key={emp.id}>
                    <td className="text-muted text-sm">{emp.nik}</td>
                    <td className="text-primary font-medium">{emp.name}</td>
                    <td>{emp.position}</td>
                    <td className="font-semibold text-primary">Rp {emp.base_salary.toLocaleString('id-ID')}</td>
                    <td className="text-right d-flex justify-content-end gap-2">
                      <button 
                        onClick={() => handleEditEmp(emp)}
                        className="btn btn-secondary text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                      >
                        <PencilLine size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteEmp(emp.id, emp.name)}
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

        <div className="card delay-300">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h3 className="text-h4 font-bold d-flex align-items-center gap-2"><Banknote size={20} className="text-success"/> Riwayat Penggajian (Payroll)</h3>
          </div>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Periode</th>
                  <th>Nama Karyawan</th>
                  <th>Tgl Bayar</th>
                  <th>Take Home Pay</th>
                  <th className="text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.length === 0 ? (
                  <tr><td colSpan="4" className="text-center text-muted p-4">Belum ada riwayat gaji terbayar</td></tr>
                ) : payrolls.map(pay => (
                  <tr key={pay.id}>
                    <td><span className="badge badge-info">{pay.period}</span></td>
                    <td className="text-primary font-medium">{pay.employee_name}</td>
                    <td className="text-muted text-sm">{pay.date}</td>
                    <td className="font-bold text-success">Rp {pay.net_salary.toLocaleString('id-ID')}</td>
                    <td className="text-right">
                      <button 
                        onClick={() => handleDownloadPDF(pay)}
                        className="btn btn-secondary text-xs py-1 px-2 d-inline-flex align-items-center gap-1"
                      >
                        <Download size={14} /> Slip Gaji
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payroll;
