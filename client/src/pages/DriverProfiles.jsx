import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import { Plus, Edit, Trash2, Search, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { name: '', license_number: '', license_expiry: '', category: 'Van', phone: '', safety_score: 100 };

const StatusPill = ({ status }) => {
    const cls = status?.toLowerCase().replace(' ', '-') || '';
    return <span className={`pill ${cls}`}><span className="pill-dot" />{status}</span>;
};

const isExpired = (dateStr) => dateStr && new Date(dateStr) < new Date();
const isExpiringSoon = (dateStr) => {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    const in30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return d > now && d < in30;
};

export default function DriverProfiles() {
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchDrivers = useCallback(async () => {
        try {
            const { data } = await api.get('/drivers');
            setDrivers(data);
        } catch { toast.error('Failed to load drivers'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchDrivers(); }, [fetchDrivers]);

    const openAdd = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
    const openEdit = (d) => {
        setEditItem(d);
        setForm({ name: d.name, license_number: d.license_number, license_expiry: d.license_expiry?.split('T')[0] || '', category: d.category, phone: d.phone || '', safety_score: d.safety_score });
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (editItem) {
                await api.put(`/drivers/${editItem.id}`, { ...form, status: editItem.status });
                toast.success('Driver updated');
            } else {
                await api.post('/drivers', form);
                toast.success('Driver added');
            }
            setShowModal(false);
            fetchDrivers();
        } catch (err) { toast.error(err.response?.data?.message || 'Save failed'); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this driver?')) return;
        try { await api.delete(`/drivers/${id}`); toast.success('Driver deleted'); fetchDrivers(); }
        catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
    };

    const handleStatusChange = async (id, status) => {
        try { await api.patch(`/drivers/${id}/status`, { status }); toast.success(`Status → ${status}`); fetchDrivers(); }
        catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    };

    const filtered = drivers.filter(d =>
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        d.license_number.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Driver Profiles</h1>
                    <p className="page-subtitle">Human resource and compliance management</p>
                </div>
                <button className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Driver</button>
            </div>

            <div className="filter-bar">
                <div className="search-input-wrap">
                    <Search size={14} />
                    <input className="form-input" placeholder="Search drivers..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
            </div>

            <div className="card">
                <div className="table-container">
                    {loading ? <div className="loading-wrapper"><div className="spinner" /></div> : filtered.length === 0 ? (
                        <div className="empty-state"><h3>No drivers found</h3><p>Add your first driver to get started.</p></div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>License No.</th>
                                    <th>Category</th>
                                    <th>License Expiry</th>
                                    <th>Safety Score</th>
                                    <th>Status</th>
                                    <th>Change Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(d => {
                                    const exp = isExpired(d.license_expiry);
                                    const soon = isExpiringSoon(d.license_expiry);
                                    return (
                                        <tr key={d.id}>
                                            <td><strong>{d.name}</strong></td>
                                            <td><span className="font-mono" style={{ fontSize: 13 }}>{d.license_number}</span></td>
                                            <td>{d.category}</td>
                                            <td>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                    {d.license_expiry?.split('T')[0] || '—'}
                                                    {exp && <span className="pill pill-dot" style={{ background: 'var(--color-danger-light)', color: 'var(--color-danger)', padding: '2px 7px', fontSize: '0.7rem' }}><ShieldAlert size={10} />Expired</span>}
                                                    {soon && !exp && <span style={{ fontSize: '0.7rem', color: 'var(--color-warning)', fontWeight: 600 }}>Expires Soon</span>}
                                                </div>
                                            </td>
                                            <td>
                                                <div>
                                                    <strong style={{ color: d.safety_score >= 80 ? 'var(--color-success)' : d.safety_score >= 60 ? 'var(--color-warning)' : 'var(--color-danger)' }}>{d.safety_score}</strong>
                                                    <div className="score-bar" style={{ marginTop: 4 }}>
                                                        <div className="score-fill" style={{ width: `${d.safety_score}%`, background: d.safety_score >= 80 ? 'var(--color-success)' : d.safety_score >= 60 ? 'var(--color-warning)' : 'var(--color-danger)' }} />
                                                    </div>
                                                </div>
                                            </td>
                                            <td><StatusPill status={d.status} /></td>
                                            <td>
                                                <select className="form-select" style={{ width: 'auto', fontSize: '0.8rem', padding: '4px 8px' }}
                                                    value={d.status} onChange={e => handleStatusChange(d.id, e.target.value)}>
                                                    <option>On Duty</option><option>Off Duty</option><option>Suspended</option>
                                                </select>
                                            </td>
                                            <td>
                                                <div className="actions-cell">
                                                    <button className="btn btn-ghost btn-icon btn-sm" title="Edit" onClick={() => openEdit(d)}><Edit size={14} /></button>
                                                    <button className="btn btn-ghost btn-icon btn-sm" title="Delete" onClick={() => handleDelete(d.id)} style={{ color: 'var(--color-danger)' }}><Trash2 size={14} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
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
                            <span className="modal-title">{editItem ? 'Edit Driver' : 'Add Driver'}</span>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <form onSubmit={handleSave}>
                            <div className="modal-body">
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label className="form-label">Full Name <span className="text-danger">*</span></label>
                                        <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">License Number <span className="text-danger">*</span></label>
                                        <input className="form-input font-mono" value={form.license_number} onChange={e => setForm({ ...form, license_number: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">License Expiry <span className="text-danger">*</span></label>
                                        <input type="date" className="form-input" value={form.license_expiry} onChange={e => setForm({ ...form, license_expiry: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Category <span className="text-danger">*</span></label>
                                        <select className="form-select" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required>
                                            <option>Truck</option><option>Van</option><option>Bike</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Phone</label>
                                        <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="9876543210" />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Safety Score (0-100)</label>
                                        <input type="number" className="form-input" value={form.safety_score} onChange={e => setForm({ ...form, safety_score: e.target.value })} min="0" max="100" />
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Save Changes' : 'Add Driver'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
