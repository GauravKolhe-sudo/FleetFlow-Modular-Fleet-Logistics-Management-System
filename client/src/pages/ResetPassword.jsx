import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Truck, Lock, Key, ChevronRight, ArrowLeft } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function ResetPassword() {
    const location = useLocation();
    const [form, setForm] = useState({
        email: location.state?.email || '',
        otp: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.email || !form.otp || !form.newPassword) {
            toast.error('Please fill in all fields');
            return;
        }
        if (form.newPassword !== form.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }
        if (form.newPassword.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post('/auth/reset-password', {
                email: form.email,
                otp: form.otp,
                newPassword: form.newPassword
            });
            toast.success(data.message);
            navigate('/login');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to reset password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-logo">
                    <div className="login-logo-icon">
                        <Truck size={22} />
                    </div>
                    <div>
                        <h1>FleetFlow</h1>
                        <p>Modular Fleet Management</p>
                    </div>
                </div>

                <h2>Reset Password</h2>
                <p className="subtitle">Enter the 6-digit OTP sent to your email</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            className="form-input"
                            value={form.email}
                            onChange={handleChange}
                            readOnly={!!location.state?.email}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">OTP Code</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                name="otp"
                                className="form-input"
                                placeholder="Enter 6-digit OTP"
                                value={form.otp}
                                onChange={handleChange}
                                maxLength={6}
                                style={{ paddingLeft: '40px' }}
                            />
                            <Key size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">New Password</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="password"
                                name="newPassword"
                                className="form-input"
                                placeholder="Enter new password"
                                value={form.newPassword}
                                onChange={handleChange}
                                style={{ paddingLeft: '40px' }}
                            />
                            <Lock size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Confirm New Password</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="password"
                                name="confirmPassword"
                                className="form-input"
                                placeholder="Confirm new password"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                style={{ paddingLeft: '40px' }}
                            />
                            <Lock size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
                        {loading ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <>Reset Password <ChevronRight size={16} /></>}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 24 }}>
                        <Link to="/forgot-password" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                            <ArrowLeft size={16} /> Back
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
