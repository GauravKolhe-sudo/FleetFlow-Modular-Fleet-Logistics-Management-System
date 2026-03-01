import Sidebar from './Sidebar';
import { Outlet, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const pageTitles = {
    '/': 'Command Center',
    '/vehicles': 'Vehicle Registry',
    '/trips': 'Trip Dispatcher',
    '/maintenance': 'Maintenance & Service',
    '/expenses': 'Expenses & Fuel Logs',
    '/drivers': 'Driver Profiles',
    '/analytics': 'Analytics & Reports',
};

export default function Shell() {
    const location = useLocation();
    const { user } = useAuth();
    const title = pageTitles[location.pathname] || 'FleetFlow';
    const initials = user?.username?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FF';

    return (
        <div className="app-layout">
            <Sidebar />
            <div className="main-content">
                {/* Topbar */}
                <header className="topbar">
                    <div>
                        <div className="topbar-title">{title}</div>
                    </div>
                    <div className="topbar-right">
                        <button className="btn btn-ghost btn-icon">
                            <Bell size={18} />
                        </button>
                        <div className="user-badge">
                            <div className="user-avatar">{initials}</div>
                            <div style={{ fontSize: '0.8rem' }}>
                                <div style={{ fontWeight: 600, lineHeight: 1 }}>{user?.username}</div>
                                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.7rem', textTransform: 'capitalize' }}>{user?.role}</div>
                            </div>
                        </div>
                    </div>
                </header>
                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
