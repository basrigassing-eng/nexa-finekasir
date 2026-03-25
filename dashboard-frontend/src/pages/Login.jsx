import React, { useState } from 'react';
import axios from 'axios';
import { Lock, User, AlertCircle } from 'lucide-react';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const res = await axios.post('/api/login', { username, password });
      onLogin(res.data.user);
    } catch (err) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(err.response.data.error);
      } else {
        setError('Terjadi kesalahan sambungan jaringan.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', padding: '24px' }}>
      <div className="card animate-fade-in" style={{ maxWidth: '400px', width: '100%', padding: '32px' }}>
        <div className="text-center mb-6">
          <div className="d-flex justify-content-center align-items-center bg-primary rounded-lg mb-4 mx-auto" style={{ width: '56px', height: '56px' }}>
            <Wallet size={28} color="white" />
          </div>
          <h1 className="text-h2 font-bold mb-1">NexaFinance</h1>
          <p className="text-muted">Sistem Manajemen Keuangan</p>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-lg bg-danger-light text-danger d-flex align-items-start gap-2 text-sm border border-danger">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="d-flex flex-column gap-4">
          <div>
            <label className="form-label">Username</label>
            <div className="position-relative">
              <div className="position-absolute d-flex align-items-center text-muted" style={{ left: '16px', top: '50%', transform: 'translateY(-50%)' }}>
                <User size={18} />
              </div>
              <input
                type="text"
                placeholder="Masukkan username"
                className="form-control"
                style={{ paddingLeft: '44px' }}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>
          
          <div>
            <label className="form-label">Password</label>
            <div className="position-relative">
              <div className="position-absolute d-flex align-items-center text-muted" style={{ left: '16px', top: '50%', transform: 'translateY(-50%)' }}>
                <Lock size={18} />
              </div>
              <input
                type="password"
                placeholder="Masukkan password"
                className="form-control"
                style={{ paddingLeft: '44px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary d-flex justify-content-center mt-2" 
            style={{ width: '100%', padding: '12px' }}
            disabled={isLoading}
          >
            {isLoading ? 'Memproses...' : 'Masuk Aplikasi'}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-muted">
          <p>Login Default Admin: <b>admin</b> / <b>admin123</b></p>
          <p>Login Default Kasir: <b>kasir</b> / <b>kasir123</b></p>
        </div>
      </div>
    </div>
  );
};

// Dummy Wallet icon since we didn't import it at the top
const Wallet = ({ size, color }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
    <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
  </svg>
);

export default Login;
