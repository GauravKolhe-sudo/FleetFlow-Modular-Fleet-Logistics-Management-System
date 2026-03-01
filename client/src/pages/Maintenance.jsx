import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Plus, Search, CheckCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { vehicle_id: '', description: '', cost: '', service_date: '' };

export default function Maintenance() {
    const [logs, setLogs] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const [logsRes, vehiclesRes] = await Promise.all([
                api.get('/maintenance'),
                api.get('/vehicles'),
            ]);
            setLogs(logsRes.data);
            setVehicles(vehiclesRes.data.filter(v => v.status !== 'Retired'));
        } catch { toast.error('Failed to load maintenance logs'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleCreate = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/maintenance', form);
            toast.success('Maintenance logged. Vehicle is now In Shop.');
            setShowModal(false);
            setForm(emptyForm);
            fetchData();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
        finally { setSaving(false); }
    };

    const handleComplete = async (id) => {
        try {
            await api.patch(`/maintenance/${id}/complete`);
            toast.success('Maintenance complete! Vehicle is now Available.');
            fetchData();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this log?')) return;
        try { await api.delete(`/maintenance/${id}`); toast.success('Log deleted'); fetchData(); }
        catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const filtered = logs.filter(l =>
        (l.vehicle_name?.toLowerCase().includes(search.toLowerCase())) ||
        (l.description?.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Maintenance & Service</h1>
                    <p className="page-subtitle">Track vehicle health and service records</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Log Service</button>
            </div>

            <div style={{ background: 'var(--color-warning-light)', border: '1px solid #FDE68A', borderRadius: 'var(--radius-sm)', padding: '10px 16px', marginBottom: 16, fontSize: '0.875rem', color: 'var(--color-warning)', fontWeight: 500 }}>
                ⚠️ Adding a new service log will automatically set the vehicle's status to <strong>In Shop</strong>, removing it from the dispatch pool.
            </div>

            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={14} />
                    <input className="form-input" placeholder="Search logs..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
            </div>

            <div className="card">
                <div className="table-container">
                    {loading ? <div className="loading-wrapper"><div className="spinner" /></div> : filtered.length === 0 ? (
                        <div className="empty-state"><h3>No maintenance logs</h3><p>All vehicles are healthy.</p></div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Vehicle</th>
                                    <th>Description</th>
                                    <th>Service Date</th>
                                    <th>Cost (₹)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(l => (
                                    <tr key={l.id}>
                                        <td>
                                            <strong>{l.vehicle_name}</strong>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{l.license_plate}</div>
                                        </td>
                                        <td>{l.description}</td>
                                        <td>{l.service_date?.split('T')[0]}</td>
                                        <td>₹{Number(l.cost || 0).toLocaleString()}</td>
                                        <td>
                                            {l.completed_at
                                                ? <span className="pill available"><span className="pill-dot" />Completed</span>
                                                : <span className="pill in-shop"><span className="pill-dot" />In Progress</span>
                                            }
                                        </td>
                                        <td>
                                            <div className="actions-cell">
                                                {!l.completed_at && (
                                                    <button className="btn btn-sm" style={{ background: 'var(--color-success-light)', color: 'var(--color-success)', border: 'none' }} onClick={() => handleComplete(l.id)}>
                                                        <CheckCircle size={13} /> Complete
                                                    </button>
                                                )}
                                                <button className="btn btn-ghost btn-icon btn-sm" title="Delete" onClick={() => handleDelete(l.id)} style={{ color: 'var(--color-danger)' }}><Trash2 size={14} /></button>
                                            </div>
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
                            <span className="modal-title">Log Maintenance Service</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Vehicle <span className="text-danger">*</span></label>
                                    <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                        <option value="">— Select Vehicle —</option>
                                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} ({v.license_plate}) — {v.status}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Service Description <span className="text-danger">*</span></label>
                                    <textarea className="form-textarea" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="e.g. Oil Change, Brake Replacement..." required />
                                </div>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label className="form-label">Service Date <span className="text-danger">*</span></label>
                                        <input type="date" className="form-input" value={form.service_date} onChange={e => setForm({ ...form, service_date: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Estimated Cost (₹)</label>
                                        <input type="number" className="form-input" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} placeholder="0" min="0" />
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Logging...' : 'Log Service'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
