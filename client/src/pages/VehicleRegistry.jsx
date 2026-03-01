import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Plus, Edit, Trash2, Search, BanIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { name: '', license_plate: '', type: 'Van', max_load_capacity: '', odometer: '', region: '' };

const StatusPill = ({ status }) => {
    const cls = status?.toLowerCase().replace(' ', '-') || '';
    return <span className={`pill ${cls}`}><span className="pill-dot" />{status}</span>;
};

export default function VehicleRegistry() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchVehicles = useCallback(async () => {
        try {
            const params = {};
            if (filterType) params.type = filterType;
            if (filterStatus) params.status = filterStatus;
            const { data } = await api.get('/vehicles', { params });
            setVehicles(data);
        } catch { toast.error('Failed to load vehicles'); }
        finally { setLoading(false); }
    }, [filterType, filterStatus]);

    useEffect(() => { fetchVehicles(); }, [fetchVehicles]);

    const openAdd = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
    const openEdit = (v) => { setEditItem(v); setForm({ name: v.name, license_plate: v.license_plate, type: v.type, max_load_capacity: v.max_load_capacity, odometer: v.odometer, region: v.region || '' }); setShowModal(true); };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editItem) {
                await api.put(`/vehicles/${editItem.id}`, { ...form, status: editItem.status });
                toast.success('Vehicle updated');
            } else {
                await api.post('/vehicles', form);
                toast.success('Vehicle added');
            }
            setShowModal(false);
            fetchVehicles();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Save failed');
        } finally { setSaving(false); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this vehicle?')) return;
        try { await api.delete(`/vehicles/${id}`); toast.success('Vehicle deleted'); fetchVehicles(); }
        catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
    };

    const handleRetire = async (id) => {
        if (!confirm('Mark vehicle as Retired? This cannot be undone.')) return;
        try { await api.patch(`/vehicles/${id}/retire`); toast.success('Vehicle retired'); fetchVehicles(); }
        catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const filtered = vehicles.filter(v =>
        v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.license_plate.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Vehicle Registry</h1>
                    <p className="page-subtitle">Manage your fleet assets</p>
                </div>
                <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Vehicle</button>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={14} />
                    <input className="form-input" placeholder="Search vehicles..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <select className="form-select" style={{ width: 'auto' }} value={filterType} onChange={e => setFilterType(e.target.value)}>
                    <option value="">All Types</option>
                    <option>Truck</option><option>Van</option><option>Bike</option>
                </select>
                <select className="form-select" style={{ width: 'auto' }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="">All Status</option>
                    <option>Available</option><option>On Trip</option><option>In Shop</option><option>Retired</option>
                </select>
            </div>

            {/* Table */}
            <div className="card">
                <div className="table-container">
                    {loading ? <div className="loading-wrapper"><div className="spinner" /></div> : filtered.length === 0 ? (
                        <div className="empty-state"><h3>No vehicles found</h3><p>Add your first vehicle to get started.</p></div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Name / Model</th>
                                    <th>License Plate</th>
                                    <th>Type</th>
                                    <th>Max Load (kg)</th>
                                    <th>Odometer (km)</th>
                                    <th>Region</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(v => (
                                    <tr key={v.id}>
                                        <td><strong>{v.name}</strong></td>
                                        <td><span className="font-mono" style={{ fontSize: 13, background: 'var(--color-bg)', padding: '2px 6px', borderRadius: 4 }}>{v.license_plate}</span></td>
                                        <td>{v.type}</td>
                                        <td>{Number(v.max_load_capacity).toLocaleString()}</td>
                                        <td>{Number(v.odometer).toLocaleString()}</td>
                                        <td>{v.region || '—'}</td>
                                        <td><StatusPill status={v.status} /></td>
                                        <td>
                                            <div className="actions-cell">
                                                <button className="btn btn-ghost btn-icon btn-sm" title="Edit" onClick={() => openEdit(v)}><Edit size={14} /></button>
                                                {v.status !== 'Retired' && <button className="btn btn-ghost btn-icon btn-sm" title="Retire" onClick={() => handleRetire(v.id)} style={{ color: 'var(--color-warning)' }}><BanIcon size={14} /></button>}
                                                <button className="btn btn-ghost btn-icon btn-sm" title="Delete" onClick={() => handleDelete(v.id)} style={{ color: 'var(--color-danger)' }}><Trash2 size={14} /></button>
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
                            <span className="modal-title">{editItem ? 'Edit Vehicle' : 'Add Vehicle'}</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleSave}>
                            <div className="modal-body">
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label className="form-label">Vehicle Name / Model <span className="text-danger">*</span></label>
                                        <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Tata Ace Van" required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">License Plate <span className="text-danger">*</span></label>
                                        <input className="form-input font-mono" value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })} placeholder="MH12AB1234" required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Vehicle Type <span className="text-danger">*</span></label>
                                        <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} required>
                                            <option>Truck</option><option>Van</option><option>Bike</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Max Load Capacity (kg) <span className="text-danger">*</span></label>
                                        <input type="number" className="form-input" value={form.max_load_capacity} onChange={e => setForm({ ...form, max_load_capacity: e.target.value })} placeholder="500" min="1" required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Odometer (km)</label>
                                        <input type="number" className="form-input" value={form.odometer} onChange={e => setForm({ ...form, odometer: e.target.value })} placeholder="0" min="0" />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Region</label>
                                        <input className="form-input" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} placeholder="Mumbai" />
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Vehicle'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
