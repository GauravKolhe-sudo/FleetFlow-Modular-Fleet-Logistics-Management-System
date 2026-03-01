import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, Mail, ChevronRight, ArrowLeft } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email) {
            toast.error('Please enter your email address');
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.post('/auth/forgot-password', { email });
            toast.success(data.message);
            // Redirect to reset password page, passing email in state or just letting them type it again
            navigate('/reset-password', { state: { email } });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to request OTP');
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

                <h2>Forgot Password</h2>
                <p className="subtitle">Enter your email to receive a 6-digit OTP</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Email Address</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="email"
                                name="email"
                                className="form-input"
                                placeholder="Enter your registered email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{ paddingLeft: '40px' }}
                            />
                            <Mail size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
                        {loading ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <>Send OTP <ChevronRight size={16} /></>}
                    </button>

                    <div style={{ textAlign: 'center', marginTop: 24 }}>
                        <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                            <ArrowLeft size={16} /> Back to Sign In
                        </Link>
                    </div>
                </form>
            </div>
        </div>
    );
}
