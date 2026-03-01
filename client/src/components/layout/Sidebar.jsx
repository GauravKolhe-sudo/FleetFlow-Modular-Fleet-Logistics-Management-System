import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    LayoutDashboard, Truck, Users, Navigation, Wrench,
    BarChart3, Wallet, LogOut, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

const navItems = [
    { label: 'Command Center', icon: LayoutDashboard, path: '/' },
    { label: 'Vehicle Registry', icon: Truck, path: '/vehicles' },
    { label: 'Trip Dispatcher', icon: Navigation, path: '/trips' },
    { label: 'Maintenance', icon: Wrench, path: '/maintenance' },
    { label: 'Expenses & Fuel', icon: Wallet, path: '/expenses' },
    { label: 'Driver Profiles', icon: Users, path: '/drivers' },
    { label: 'Analytics', icon: BarChart3, path: '/analytics' },
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        toast.success('Logged out successfully');
        navigate('/login');
    };

    const initials = user?.username?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FF';

    return (
        <aside className="sidebar">
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">
                    <Truck size={18} color="white" />
                </div>
                <div>
                    <h2>FleetFlow</h2>
                    <span>Fleet Management</span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                <div className="sidebar-section-label">Main Menu</div>
                {navItems.map(({ label, icon: Icon, path }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={path === '/'}
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={16} />
                        {label}
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="sidebar-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', marginBottom: '6px' }}>
                    <div className="user-avatar" style={{ width: 32, height: 32, fontSize: '0.7rem' }}>{initials}</div>
                    <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff' }}>{user?.username}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748B', textTransform: 'capitalize' }}>{user?.role}</div>
                    </div>
                </div>
                <button className="nav-item" onClick={handleLogout} style={{ width: '100%', background: 'transparent', border: 'none', color: '#EF4444' }}>
                    <LogOut size={16} />
                    Sign Out
                </button>
            </div>
        </aside>
    );
}
