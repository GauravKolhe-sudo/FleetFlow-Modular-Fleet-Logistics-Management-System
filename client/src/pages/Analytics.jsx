import { useState, useEffect } from 'react';
import api from '../utils/api';
import { Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import toast from 'react-hot-toast';

export default function Analytics() {
    const [vehicleCosts, setVehicleCosts] = useState([]);
    const [driverPerf, setDriverPerf] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [costsRes, driverRes] = await Promise.all([
                    api.get('/analytics/vehicle-costs'),
                    api.get('/analytics/driver-performance'),
                ]);
                setVehicleCosts(costsRes.data);
                setDriverPerf(driverRes.data);
            } catch { toast.error('Failed to load analytics'); }
            finally { setLoading(false); }
        };
        fetchData();
    }, []);

    // Compute fuel efficiency (km/L) for each vehicle
    const efficiencyData = vehicleCosts
        .filter(v => v.total_liters > 0 && v.km_traveled > 0)
        .map(v => ({
            name: v.name.split(' ').slice(-1)[0],
            efficiency: (parseFloat(v.km_traveled) / parseFloat(v.total_liters)).toFixed(2),
        }));

    const exportCSV = (data, filename) => {
        if (!data.length) { toast.error('No data to export'); return; }
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(r => Object.values(r).join(',')).join('\n');
        const blob = new Blob([`${headers}\n${rows}`], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a'); link.href = url; link.download = filename;
        link.click(); URL.revokeObjectURL(url);
        toast.success('CSV exported!');
    };

    const exportDriversCSV = () => exportCSV(driverPerf.map(d => ({
        Name: d.name, Status: d.status, Safety_Score: d.safety_score,
        Total_Trips: d.total_trips, Completed: d.completed_trips, Cancelled: d.cancelled_trips,
        Completion_Rate: `${d.completion_rate}%`
    })), 'driver_performance.csv');

    const exportVehiclesCSV = () => exportCSV(vehicleCosts.map(v => ({
        Name: v.name, Plate: v.license_plate, Type: v.type,
        Fuel_Cost: v.fuel_cost, Maintenance_Cost: v.maintenance_cost,
        Total_Cost: v.total_cost, Total_Liters: v.total_liters, Total_Trips: v.total_trips
    })), 'vehicle_costs.csv');

    if (loading) return <div className="loading-wrapper"><div className="spinner" /><span>Loading analytics...</span></div>;

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Analytics & Reports</h1>
                    <p className="page-subtitle">Data-driven operational insights</p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-outline btn-sm" onClick={exportVehiclesCSV}><Download size={14} /> Export Vehicles</button>
                    <button className="btn btn-outline btn-sm" onClick={exportDriversCSV}><Download size={14} /> Export Drivers</button>
                </div>
            </div>

            {/* Vehicle Costs Chart */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                <div className="card">
                    <div className="card-header"><span className="card-title">Total Operating Cost per Vehicle (₹)</span></div>
                    <div className="card-body">
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={vehicleCosts.slice(0, 6)} margin={{ left: -15, right: 8 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                                <Tooltip formatter={(v) => `₹${Number(v).toLocaleString()}`} />
                                <Legend />
                                <Bar dataKey="fuel_cost" name="Fuel" stackId="a" fill="#BFDBFE" />
                                <Bar dataKey="maintenance_cost" name="Maintenance" stackId="a" fill="#2563EB" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Fuel Efficiency Chart */}
                <div className="card">
                    <div className="card-header"><span className="card-title">Fuel Efficiency (km/L)</span></div>
                    <div className="card-body">
                        {efficiencyData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={240}>
                                <BarChart data={efficiencyData} margin={{ left: -15, right: 8 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                    <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                                    <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}km/L`} />
                                    <Tooltip formatter={(v) => `${v} km/L`} />
                                    <Bar dataKey="efficiency" name="km/L" fill="#10B981" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state"><p>No fuel log data available to calculate efficiency.</p></div>
                        )}
                    </div>
                </div>
            </div>

            {/* Driver Completion Rate */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header">
                    <span className="card-title">Driver Performance — Completion Rate</span>
                    <button className="btn btn-outline btn-sm" onClick={exportDriversCSV}><Download size={14} /> CSV</button>
                </div>
                <div className="card-body">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={driverPerf.slice(0, 8)} margin={{ left: -10, right: 8 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                            <Tooltip formatter={(v) => `${v}%`} />
                            <Bar dataKey="completion_rate" name="Completion %" fill="#2563EB" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Vehicle Cost Table */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">Vehicle Cost Breakdown</span>
                    <button className="btn btn-outline btn-sm" onClick={exportVehiclesCSV}><Download size={14} /> CSV</button>
                </div>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Vehicle</th>
                                <th>Type</th>
                                <th>Fuel Cost (₹)</th>
                                <th>Maintenance (₹)</th>
                                <th>Total Cost (₹)</th>
                                <th>Total Trips</th>
                                <th>Total Liters</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicleCosts.map(v => (
                                <tr key={v.id}>
                                    <td><strong>{v.name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{v.license_plate}</div></td>
                                    <td>{v.type}</td>
                                    <td>₹{Number(v.fuel_cost).toLocaleString()}</td>
                                    <td>₹{Number(v.maintenance_cost).toLocaleString()}</td>
                                    <td><strong>₹{Number(v.total_cost).toLocaleString()}</strong></td>
                                    <td>{v.total_trips}</td>
                                    <td>{v.total_liters ? `${Number(v.total_liters).toFixed(1)} L` : '—'}</td>
                                </tr>
                            ))}
                            {vehicleCosts.length === 0 && (
                                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--color-text-muted)' }}>No data available</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
