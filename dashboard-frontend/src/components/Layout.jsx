import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Wallet, 
  ArrowRightLeft, 
  BookOpen, 
  PieChart, 
  Settings,
  Bell,
  Search,
  Package,
  Users,
  ShoppingCart,
  ShoppingBag,
  LogOut
} from 'lucide-react';

const Sidebar = ({ role }) => {
  const location = useLocation();
  
  const navItems = [
    { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20} /> },
    { name: 'Chart of Accounts', path: '/accounts', icon: <Wallet size={20} /> },
    { name: 'Transactions', path: '/transactions', icon: <ArrowRightLeft size={20} /> },
    { name: 'Ledger', path: '/ledger', icon: <BookOpen size={20} /> },
    { name: 'Reports', path: '/reports', icon: <PieChart size={20} /> },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Wallet size={20} strokeWidth={2.5} />
        </div>
        <span className="text-h4 font-bold text-primary">NexaFinance</span>
      </div>

      <div className="nav-section">
        <div className="nav-section-title">Akuntansi Inti</div>
        <nav>
          <Link to="/" className={`nav-item ${location.pathname === '/' ? 'active' : ''}`}><LayoutDashboard size={20} />Beranda</Link>
          {role !== 'Kasir' && <Link to="/accounts" className={`nav-item ${location.pathname === '/accounts' ? 'active' : ''}`}><Wallet size={20} />Daftar Akun</Link>}
          <Link to="/transactions" className={`nav-item ${location.pathname === '/transactions' ? 'active' : ''}`}><ArrowRightLeft size={20} />Transaksi</Link>
          {role !== 'Kasir' && <Link to="/ledger" className={`nav-item ${location.pathname === '/ledger' ? 'active' : ''}`}><BookOpen size={20} />Buku Besar</Link>}
          {role !== 'Kasir' && <Link to="/reports" className={`nav-item ${location.pathname === '/reports' ? 'active' : ''}`}><PieChart size={20} />Laporan</Link>}
        </nav>
      </div>

      <div className="nav-section">
        <div className="nav-section-title">Operasional</div>
        <nav>
          <Link to="/inventory" className={`nav-item ${location.pathname === '/inventory' ? 'active' : ''}`}>
            <Package size={20} />
            Inventaris
          </Link>
          {role !== 'Kasir' && (
            <Link to="/payroll" className={`nav-item ${location.pathname === '/payroll' ? 'active' : ''}`}>
              <Users size={20} />
              Penggajian (Payroll)
            </Link>
          )}
          <Link to="/procurement" className={`nav-item ${location.pathname === '/procurement' ? 'active' : ''}`}>
            <ShoppingCart size={20} />
            Pengadaan (PO)
          </Link>
          <Link to="/sales" className={`nav-item ${location.pathname === '/sales' ? 'active' : ''}`}>
            <ShoppingBag size={20} />
            Penjualan Kasir (SO)
          </Link>
        </nav>
      </div>

      <div className="nav-section mt-auto">
        <nav>
          <Link to="/settings" className={`nav-item ${location.pathname === '/settings' ? 'active' : ''}`}>
            <Settings size={20} />
            Pengaturan
          </Link>
        </nav>
      </div>
    </aside>
  );
};

const Topbar = ({ user, onLogout }) => {
  return (
    <header className="topbar">
      <div className="topbar-search">
        <Search size={18} className="text-muted" />
        <input type="text" placeholder="Cari transaksi, akun, dsb..." />
      </div>
      
      <div className="topbar-actions">
        <button className="btn-icon text-muted">
          <Bell size={20} />
        </button>
        <div className="profile-btn" style={{ cursor: 'default' }}>
          <div className="profile-avatar">{user?.username?.substring(0, 2).toUpperCase() || 'AD'}</div>
          <span className="text-sm font-medium text-primary">{user?.username || 'Admin'} ({user?.role})</span>
        </div>
        <button onClick={onLogout} className="btn-icon text-danger" title="Logout" style={{ marginLeft: '8px' }}>
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
};

const Layout = ({ user, onLogout }) => {
  return (
    <div className="app-container">
      <Sidebar role={user?.role} />
      <main className="main-content">
        <Topbar user={user} onLogout={onLogout} />
        <div className="content-area">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
