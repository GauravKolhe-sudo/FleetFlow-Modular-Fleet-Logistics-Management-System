import { useState, useEffect } from 'react';
import api from '../utils/api';
import { Truck, AlertTriangle, Activity, Package } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import toast from 'react-hot-toast';

const StatusCard = ({ icon: Icon, iconClass, value, label, sub }) => (
    <div className="stat-card">
        <div className={`stat-icon ${iconClass}`}><Icon size={20} /></div>
        <div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
            {sub && <div className="stat-sub">{sub}</div>}
        </div>
    </div>
);

const PIE_COLORS = ['#10B981', '#2563EB', '#F59E0B', '#EF4444'];

export default function Dashboard() {
    const [summary, setSummary] = useState(null);
    const [vehicleCosts, setVehicleCosts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [sumRes, costsRes] = await Promise.all([
                    api.get('/analytics/summary'),
                    api.get('/analytics/vehicle-costs'),
                ]);
                setSummary(sumRes.data);
                setVehicleCosts(costsRes.data.slice(0, 6));
            } catch (err) {
                toast.error('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) return (
        <div className="loading-wrapper">
            <div className="spinner" />
            <span>Loading dashboard...</span>
        </div>
    );

    const pieData = summary ? [
        { name: 'Available', value: summary.idle_vehicles },
        { name: 'On Trip', value: summary.active_fleet },
        { name: 'In Shop', value: summary.in_shop },
        { name: 'Off Duty Drivers', value: summary.total_drivers - summary.on_duty_drivers },
    ] : [];

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Command Center</h1>
                    <p className="page-subtitle">Real-time fleet overview and KPIs</p>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="stats-grid">
                <StatusCard icon={Truck} iconClass="blue" value={summary?.active_fleet ?? 0} label="Active Fleet" sub="Vehicles on trip" />
                <StatusCard icon={AlertTriangle} iconClass="red" value={summary?.in_shop ?? 0} label="Maintenance Alerts" sub="Vehicles in shop" />
                <StatusCard icon={Activity} iconClass="green" value={`${summary?.utilization_rate ?? 0}%`} label="Fleet Utilization" sub="Assigned vs. idle" />
                <StatusCard icon={Package} iconClass="amber" value={summary?.pending_trips ?? 0} label="Pending Cargo" sub="Draft shipments" />
            </div>

            {/* Charts Row */}
            <div className="chart-grid">
                {/* Fleet Status Pie */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Fleet Status Distribution</span></div>
                    <div className="card-body">
                        <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" outerRadius={75} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Vehicle Cost Bar */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Vehicle Operating Costs</span></div>
                    <div className="card-body">
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={vehicleCosts} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                                <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                                <Bar dataKey="fuel_cost" name="Fuel" stackId="a" fill="#BFDBFE" radius={[0, 0, 0, 0]} />
                                <Bar dataKey="maintenance_cost" name="Maintenance" stackId="a" fill="#2563EB" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 8, fontSize: '0.75rem' }}>
                            <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span style={{ width: 10, height: 10, background: '#BFDBFE', borderRadius: 2, display: 'inline-block' }} />Fuel</span>
                            <span style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span style={{ width: 10, height: 10, background: '#2563EB', borderRadius: 2, display: 'inline-block' }} />Maintenance</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Summary Stats Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 20 }}>
                <div className="card" style={{ padding: '20px 24px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Total Vehicles</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{summary?.total_vehicles}</div>
                </div>
                <div className="card" style={{ padding: '20px 24px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Total Drivers</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{summary?.total_drivers}</div>
                </div>
                <div className="card" style={{ padding: '20px 24px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>On Duty Drivers</div>
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-success)' }}>{summary?.on_duty_drivers}</div>
                </div>
            </div>
        </div>
    );
}
