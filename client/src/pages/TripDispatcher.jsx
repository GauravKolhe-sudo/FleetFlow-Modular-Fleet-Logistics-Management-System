import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Plus, Search, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { vehicle_id: '', driver_id: '', cargo_weight: '', origin: '', destination: '' };

const StatusPill = ({ status }) => {
    const cls = status?.toLowerCase().replace(' ', '-') || '';
    return <span className={`pill ${cls}`}><span className="pill-dot" />{status}</span>;
};

export default function TripDispatcher() {
    const [trips, setTrips] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [showComplete, setShowComplete] = useState(null);
    const [finalOdo, setFinalOdo] = useState('');

    const fetchAll = useCallback(async () => {
        try {
            const params = {};
            if (filterStatus) params.status = filterStatus;
            const [tripsRes, vehiclesRes, driversRes] = await Promise.all([
                api.get('/trips', { params }),
                api.get('/vehicles', { params: { status: 'Available' } }),
                api.get('/drivers', { params: { status: 'Off Duty' } }),
            ]);
            setTrips(tripsRes.data);
            setVehicles(vehiclesRes.data);
            setDrivers(driversRes.data);
        } catch { toast.error('Failed to load trips'); }
        finally { setLoading(false); }
    }, [filterStatus]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const selectedVehicle = vehicles.find(v => v.id == form.vehicle_id);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!form.vehicle_id || !form.driver_id) { toast.error('Select vehicle and driver'); return; }
        setSaving(true);
        try {
            await api.post('/trips', form);
            toast.success('Trip dispatched!');
            setShowModal(false);
            setForm(emptyForm);
            fetchAll();
        } catch (err) { toast.error(err.response?.data?.message || 'Dispatch failed'); }
        finally { setSaving(false); }
    };

    const handleComplete = async () => {
        try {
            await api.patch(`/trips/${showComplete}/complete`, { final_odometer: finalOdo || undefined });
            toast.success('Trip completed');
            setShowComplete(null); setFinalOdo('');
            fetchAll();
        } catch (err) { toast.error(err.response?.data?.message || 'Complete failed'); }
    };

    const handleCancel = async (id) => {
        if (!confirm('Cancel this trip?')) return;
        try { await api.patch(`/trips/${id}/cancel`); toast.success('Trip cancelled'); fetchAll(); }
        catch (err) { toast.error(err.response?.data?.message || 'Cancel failed'); }
    };

    const filtered = trips.filter(t =>
        (t.vehicle_name?.toLowerCase().includes(search.toLowerCase()) || '') ||
        (t.driver_name?.toLowerCase().includes(search.toLowerCase()) || '') ||
        (t.origin?.toLowerCase().includes(search.toLowerCase()) || '') ||
        (t.destination?.toLowerCase().includes(search.toLowerCase()) || '')
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Trip Dispatcher</h1>
                    <p className="page-subtitle">Manage cargo trips from origin to destination</p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Create Trip</button>
            </div>

            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={14} />
                    <input className="form-input" placeholder="Search trips..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="">All Status</option>
                    <option>Draft</option><option>Dispatched</option><option>Completed</option><option>Cancelled</option>
                </select>
            </div>

            <div className="card">
                <div className="table-container">
                    {loading ? <div className="loading-wrapper"><div className="spinner" /></div> : filtered.length === 0 ? (
                        <div className="empty-state"><h3>No trips found</h3><p>Create your first trip to get started.</p></div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Vehicle</th>
                                    <th>Driver</th>
                                    <th>Cargo (kg)</th>
                                    <th>Origin</th>
                                    <th>Destination</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(t => (
                                    <tr key={t.id}>
                                        <td style={{ color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>#{t.id}</td>
                                        <td>
                                            <div><strong>{t.vehicle_name}</strong></div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{t.license_plate}</div>
                                        </td>
                                        <td>{t.driver_name}</td>
                                        <td>{Number(t.cargo_weight).toLocaleString()} kg</td>
                                        <td>{t.origin}</td>
                                        <td>{t.destination}</td>
                                        <td><StatusPill status={t.status} /></td>
                                        <td>
                                            <div className="actions-cell">
                                                {t.status === 'Dispatched' && (
                                                    <>
                                                        <button className="btn btn-sm" style={{ background: 'var(--color-success-light)', color: 'var(--color-success)', border: 'none' }}
                                                            onClick={() => { setShowComplete(t.id); setFinalOdo(''); }}>
                                                            <CheckCircle size={13} /> Complete
                                                        </button>
                                                        <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger-mid)' }}
                                                            onClick={() => handleCancel(t.id)}>
                                                            <XCircle size={13} /> Cancel
                                                        </button>
                                                    </>
                                                )}
                                                {t.status === 'Draft' && (
                                                    <button className="btn btn-sm btn-outline" style={{ color: 'var(--color-danger)' }} onClick={() => handleCancel(t.id)}>Cancel</button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Create Trip Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <span className="modal-title">Dispatch New Trip</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleCreate}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="form-label">Select Vehicle (Available) <span className="text-danger">*</span></label>
                                    <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })} required>
                                        <option value="">— Choose Vehicle —</option>
                                        {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} ({v.license_plate}) — Max {v.max_load_capacity}kg</option>)}
                                    </select>
                                    {selectedVehicle && (
                                        <div style={{ marginTop: 6, fontSize: '0.78rem', color: 'var(--color-primary)', background: 'var(--color-primary-light)', padding: '5px 10px', borderRadius: 4 }}>
                                            Max capacity: <strong>{selectedVehicle.max_load_capacity} kg</strong>
                                        </div>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Select Driver (Available) <span className="text-danger">*</span></label>
                                    <select className="form-select" value={form.driver_id} onChange={e => setForm({ ...form, driver_id: e.target.value })} required>
                                        <option value="">— Choose Driver —</option>
                                        {drivers.map(d => <option key={d.id} value={d.id}>{d.name} — {d.category} — Score: {d.safety_score}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Cargo Weight (kg) <span className="text-danger">*</span></label>
                                    <input type="number" className="form-input" value={form.cargo_weight} onChange={e => setForm({ ...form, cargo_weight: e.target.value })} placeholder="450" min="0.1" step="0.1" required />
                                    {selectedVehicle && form.cargo_weight > 0 && parseFloat(form.cargo_weight) > parseFloat(selectedVehicle.max_load_capacity) && (
                                        <div className="form-error">⚠️ Cargo weight exceeds max capacity ({selectedVehicle.max_load_capacity}kg)</div>
                                    )}
                                </div>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label className="form-label">Origin <span className="text-danger">*</span></label>
                                        <input className="form-input" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} placeholder="Mumbai Warehouse" required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Destination <span className="text-danger">*</span></label>
                                        <input className="form-input" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} placeholder="Pune Hub" required />
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Dispatching...' : 'Dispatch Trip'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Complete Trip Modal */}
            {showComplete && (
                <div className="modal-overlay" onClick={() => setShowComplete(null)}>
                    <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <span className="modal-title">Complete Trip #{showComplete}</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowComplete(null)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label className="form-label">Final Odometer Reading (km)</label>
                                <input type="number" className="form-input" value={finalOdo} onChange={e => setFinalOdo(e.target.value)} placeholder="Enter final km reading" />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-outline" onClick={() => setShowComplete(null)}>Cancel</button>
                            <button className="btn btn-primary" style={{ background: 'var(--color-success)' }} onClick={handleComplete}>Mark Complete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
