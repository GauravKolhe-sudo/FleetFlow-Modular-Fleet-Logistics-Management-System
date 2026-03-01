import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Plus, Trash2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { vehicle_id: '', trip_id: '', type: 'Fuel', amount: '', liters: '', date: '' };

export default function Expenses() {
    const [expenses, setExpenses] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const params = {};
            if (filterType) params.type = filterType;
            const [expRes, vehiclesRes] = await Promise.all([
                api.get('/analytics/expenses', { params }),
                api.get('/vehicles'),
            ]);
            setExpenses(expRes.data);
            setVehicles(vehiclesRes.data.filter(v => v.status !== 'Retired'));
        } catch { toast.error('Failed to load expenses'); }
        finally { setLoading(false); }
    }, [filterType]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleCreate = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/analytics/expenses', form);
            toast.success('Expense recorded');
            setShowModal(false);
            setForm(emptyForm);
            fetchData();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this expense?')) return;
        try { await api.delete(`/analytics/expenses/${id}`); toast.success('Expense deleted'); fetchData(); }
        catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
    };

    const totalAmount = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const fuelTotal = expenses.filter(e => e.type === 'Fuel').reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const maintTotal = expenses.filter(e => e.type === 'Maintenance').reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

    const filtered = expenses.filter(e =>
        (e.vehicle_name?.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Expenses & Fuel Logs</h1>
                    <p className="page-subtitle">Financial tracking per vehicle</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Record Expense</button>
            </div>

            {/* Summary Cards */}
            <div className="stats-grid" style={{ marginBottom: 20 }}>
                <div className="stat-card">
                    <div className="stat-icon blue" style={{ width: 40, height: 40 }}>₹</div>
                    <div><div className="stat-value" style={{ fontSize: '1.4rem' }}>₹{totalAmount.toLocaleString()}</div><div className="stat-label">Total Expenses</div></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon amber" style={{ width: 40, height: 40 }}>⛽</div>
                    <div><div className="stat-value" style={{ fontSize: '1.4rem' }}>₹{fuelTotal.toLocaleString()}</div><div className="stat-label">Fuel Cost</div></div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red" style={{ width: 40, height: 40 }}>🔧</div>
                    <div><div className="stat-value" style={{ fontSize: '1.4rem' }}>₹{maintTotal.toLocaleString()}</div><div className="stat-label">Maintenance Cost</div></div>
                </div>
            </div>

            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={14} />
                    <input className="form-input" placeholder="Search by vehicle..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 'auto' }} value={filterType} onChange={e => setFilterType(e.target.value)}>
                    <option value="">All Types</option>
                    <option>Fuel</option><option>Maintenance</option><option>Insurance</option><option>Other</option>
                </select>
            </div>

            <div className="card">
                <div className="table-container">
                    {loading ? <div className="loading-wrapper"><div className="spinner" /></div> : filtered.length === 0 ? (
                        <div className="empty-state"><h3>No expenses recorded</h3><p>Record the first expense to start tracking.</p></div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Vehicle</th>
                                    <th>Type</th>
                                    <th>Date</th>
                                    <th>Liters</th>
                                    <th>Amount (₹)</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(e => (
                                    <tr key={e.id}>
                                        <td>
                                            <strong>{e.vehicle_name}</strong>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{e.license_plate}</div>
                                        </td>
                                        <td>
                                            <span className={`pill ${e.type === 'Fuel' ? 'dispatched' : e.type === 'Maintenance' ? 'in-shop' : 'draft'}`}>
                                                <span className="pill-dot" />{e.type}
                                            </span>
                                        </td>
                                        <td>{e.date?.split('T')[0]}</td>
                                        <td>{e.liters ? `${e.liters} L` : '—'}</td>
                                        <td><strong>₹{Number(e.amount).toLocaleString()}</strong></td>
                                        <td>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => handleDelete(e.id)} style={{ color: 'var(--color-danger)' }}><Trash2 size={14} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <span className="modal-title">Record Expense</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body">
                                <div className="form-grid">
                                    <div className="form-group" style={{ gridColumn: '1/-1' }}>
                                        <label className="form-label">Vehicle <span className="text-danger">*</span></label>
                                        <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                            <option value="">— Select Vehicle —</option>
                                            {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} ({v.license_plate})</option>)}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Expense Type <span className="text-danger">*</span></label>
                                        <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                                            <option>Fuel</option><option>Maintenance</option><option>Insurance</option><option>Other</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Date <span className="text-danger">*</span></label>
                                        <input type="date" className="form-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Amount (₹) <span className="text-danger">*</span></label>
                                        <input type="number" className="form-input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="0.00" min="0" step="0.01" required />
                                    </div>
                                    {form.type === 'Fuel' && (
                                        <div className="form-group">
                                            <label className="form-label">Liters (for Fuel)</label>
                                            <input type="number" className="form-input" value={form.liters} onChange={e => setForm({ ...form, liters: e.target.value })} placeholder="0.00" min="0" step="0.01" />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
