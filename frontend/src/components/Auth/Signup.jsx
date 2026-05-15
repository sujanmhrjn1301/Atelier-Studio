import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const Signup = () => {
    const [formData, setFormData] = useState({
        first_name: '',
        middle_name: '',
        last_name: '',
        email: '',
        password: '',
        confirm_password: '',
        phone_number: '',
        location: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { signup } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.password !== formData.confirm_password) {
            setError("Passwords do not match");
            return;
        }
        setError('');
        setIsLoading(true);
        try {
            await signup(formData);
            navigate(`/verify-email?email=${encodeURIComponent(formData.email)}`);
        } catch (err) {
            setError(err.response?.data?.detail || "Signup failed");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container" style={{ maxWidth: '550px' }}>
             <div className="logo-header">
                <img src="/logo.png" alt="Logo" style={{ height: '28px' }} />
                <span className="brand-text">atelier studio</span>
            </div>

            <h1><span className="brand-signature">Atelier Studio</span></h1>

            <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
                    <div className="input-group">
                        <label className="form-label">First Name</label>
                        <input id="first_name" className="input-bytesize" type="text" onChange={handleChange} required />
                    </div>
                    <div className="input-group">
                        <label className="form-label">Middle Name</label>
                        <input id="middle_name" className="input-bytesize" type="text" onChange={handleChange} />
                    </div>
                    <div className="input-group">
                        <label className="form-label">Last Name</label>
                        <input id="last_name" className="input-bytesize" type="text" onChange={handleChange} required />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
                    <div className="input-group">
                        <label className="form-label">Phone</label>
                        <input id="phone_number" className="input-bytesize" type="text" onChange={handleChange} />
                    </div>
                    <div className="input-group">
                        <label className="form-label">Location</label>
                        <input id="location" className="input-bytesize" type="text" onChange={handleChange} />
                    </div>
                </div>

                <label className="form-label">Email</label>
                <input id="email" className="input-bytesize" type="email" onChange={handleChange} required />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="input-group">
                        <label className="form-label">Password</label>
                        <input id="password" className="input-bytesize" type="password" onChange={handleChange} required />
                    </div>
                    <div className="input-group">
                        <label className="form-label">Confirm Password</label>
                        <input id="confirm_password" className="input-bytesize" type="password" onChange={handleChange} required />
                    </div>
                </div>

                {error && <div style={{ color: 'var(--error)', marginBottom: '12px', fontSize: '0.85rem' }}>{error}</div>}

                <button type="submit" className="btn-bytesize" disabled={isLoading}>
                    {isLoading ? (
                        <Loader2 className="animate-spin" style={{ margin: '0 auto' }} size={20} />
                    ) : (
                        "Create Account"
                    )}
                </button>
            </form>

            <p style={{ marginTop: '15px', fontSize: '0.9rem', color: 'var(--text-dim)' }}>
                Already have an account? <Link to="/login" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: '700' }}>Sign In</Link>
            </p>
        </div>
    );
};

export default Signup;
