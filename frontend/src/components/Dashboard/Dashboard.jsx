import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { 
    LogOut, Package, Clock, ShieldCheck, Home, 
    Layers, CreditCard, Settings, User, Bell, Search
} from 'lucide-react';

const Dashboard = () => {
    const { user, logout } = useAuth();

    if (!user) return null;

    return (
        <div className="dashboard-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="logo-section" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px', paddingLeft: '10px' }}>
                    <img src="/logo.png" alt="Logo" style={{ height: '28px' }} />
                    <span className="brand-text" style={{ fontSize: '1.4rem' }}>atelier studio</span>
                </div>

                <nav style={{ flex: 1 }}>
                    <Link to="/" className="nav-item active"><Home size={20} /> Dashboard</Link>
                    <Link to="/orders" className="nav-item"><Package size={20} /> My Orders</Link>
                    <Link to="/library" className="nav-item"><Layers size={20} /> 3D Library</Link>
                    <Link to="/billing" className="nav-item"><CreditCard size={20} /> Billing</Link>
                    <Link to="/settings" className="nav-item"><Settings size={20} /> Settings</Link>
                </nav>

                <div className="sidebar-footer" style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid #f1f5f9' }}>
                    <button onClick={logout} className="nav-item" style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
                        <LogOut size={20} /> Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                    <div>
                        <h1 style={{ fontSize: '1.8rem', marginBottom: '4px' }}>Welcome back, {user.first_name}!</h1>
                        <p style={{ color: '#64748b' }}>Your 3D printing studio is running smoothly.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                        <div style={{ position: 'relative' }}>
                            <Bell size={24} style={{ color: '#64748b', cursor: 'pointer' }} />
                            <span style={{ position: 'absolute', top: '-2px', right: '-2px', background: 'var(--primary)', width: '8px', height: '8px', borderRadius: '50%', border: '2px solid white' }}></span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 12px', background: 'white', borderRadius: '100px', border: '1px solid #e2e8f0' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.8rem' }}>
                                {user.first_name[0]}{user.last_name[0]}
                            </div>
                            <span style={{ fontWeight: '500', fontSize: '0.9rem' }}>{user.first_name}</span>
                        </div>
                    </div>
                </header>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', marginBottom: '40px' }}>
                    <div className="stat-card">
                        <div style={{ background: 'rgba(255, 75, 43, 0.1)', color: 'var(--primary)', width: '48px', height: '48px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                            <Package size={24} />
                        </div>
                        <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500', marginBottom: '8px' }}>Active Orders</h3>
                        <p style={{ fontSize: '1.8rem', fontWeight: '700' }}>0</p>
                    </div>
                    <div className="stat-card">
                        <div style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', width: '48px', height: '48px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                            <Clock size={24} />
                        </div>
                        <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500', marginBottom: '8px' }}>In Queue</h3>
                        <p style={{ fontSize: '1.8rem', fontWeight: '700' }}>0</p>
                    </div>
                    <div className="stat-card">
                        <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', width: '48px', height: '48px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                            <ShieldCheck size={24} />
                        </div>
                        <h3 style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500', marginBottom: '8px' }}>Reward Points</h3>
                        <p style={{ fontSize: '1.8rem', fontWeight: '700' }}>1,250</p>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
                    <div className="stat-card">
                        <h3 style={{ marginBottom: '24px' }}>Recent Activity</h3>
                        <div className="activity-item">
                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Layers size={20} style={{ color: '#64748b' }} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <p style={{ fontWeight: '500', fontSize: '0.95rem' }}>Account Created</p>
                                <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Welcome to Atelier Studio!</p>
                            </div>
                            <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Just now</span>
                        </div>
                    </div>

                    <div className="stat-card" style={{ background: 'var(--primary)', color: 'white', border: 'none' }}>
                        <h3 style={{ marginBottom: '12px' }}>Studio Status</h3>
                        <p style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '24px' }}>All systems are operational. You have 3 printers online.</p>
                        <button style={{ width: '100%', padding: '12px', borderRadius: '12px', border: 'none', background: 'white', color: 'var(--primary)', fontWeight: '600', cursor: 'pointer' }}>
                            View Printers
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
