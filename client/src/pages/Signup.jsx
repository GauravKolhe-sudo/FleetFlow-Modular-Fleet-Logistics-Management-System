import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, User, Mail, Lock, ChevronRight } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function Signup() {
    const [form, setForm] = useState({ username: '', email: '', password: '', role: 'dispatcher' });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.username || !form.email || !form.password) {
            return toast.error('Please fill in all required fields');
        }
        setLoading(true);
        try {
            await api.post('/auth/register', form);
            toast.success('Account created! Please log in.');
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-logo">
                    <div className="login-logo-icon"><Truck size={22} /></div>
                    <div><h1>FleetFlow</h1><p>Modular Fleet Management</p></div>
                </div>

                <h2>Create Account</h2>
                <p className="subtitle">Join the fleet management network</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Username</label>
                        <div style={{ position: 'relative' }}>
                            <User size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                            <input type="text" name="username" className="form-input" style={{ paddingLeft: 40 }} placeholder="Your name" value={form.username} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                            <input type="email" name="email" className="form-input" style={{ paddingLeft: 40 }} placeholder="name@company.com" value={form.email} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                            <input type="password" name="password" className="form-input" style={{ paddingLeft: 40 }} placeholder="••••••••" value={form.password} onChange={handleChange} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">User Role</label>
                        <select name="role" className="form-select" value={form.role} onChange={handleChange}>
                            <option value="dispatcher">Dispatcher</option>
                            <option value="manager">Manager</option>
                            <option value="analyst">Analyst</option>
                        </select>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
                        {loading ? 'Creating...' : <>Register <ChevronRight size={16} /></>}
                    </button>

                    <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.875rem' }}>
                        Already have an account? <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Sign In</Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
