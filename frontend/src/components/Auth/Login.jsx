import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock, Loader2 } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            await login(email, password);
            navigate('/');
        } catch (err) {
            const detail = err.response?.data?.detail || "Login failed";
            if (detail.includes("Email not verified")) {
                navigate(`/verify-email?email=${encodeURIComponent(email)}`);
            } else {
                setError(detail);
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="logo-header">
                <img src="/logo.png" alt="Logo" style={{ height: '28px' }} />
                <span className="brand-text">atelier studio</span>
            </div>

            <h1><span className="brand-signature">Atelier Studio</span></h1>

            <form onSubmit={handleSubmit}>
                <label className="form-label">Email</label>
                <input
                    className="input-bytesize"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                />

                <label className="form-label">Password</label>
                <input
                    className="input-bytesize"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                    <input type="checkbox" id="remember" />
                    <label htmlFor="remember">Remember me</label>
                </div>

                {error && <div style={{ color: 'var(--error)', marginBottom: '12px', fontSize: '0.85rem' }}>{error}</div>}

                <button type="submit" className="btn-bytesize" disabled={isLoading}>
                    {isLoading ? (
                        <Loader2 className="animate-spin" style={{ margin: '0 auto' }} size={20} />
                    ) : (
                        "Sign In"
                    )}
                </button>

                <p style={{ margin: '15px 0 10px 0', fontSize: '0.8rem', color: 'var(--text-dim)', cursor: 'pointer' }}>
                    <Link to="/forgot-password" style={{ color: 'inherit', textDecoration: 'none' }}>Forgot Password?</Link>
                </p>

                <div className="divider-box">or</div>

                <div className="social-group">
                    <button type="button" className="social-btn" onClick={() => window.location.href = "http://localhost:8000/api/v1/auth/google"}>
                        <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" width="20" alt="" />
                        Continue with Google
                    </button>
                </div>
            </form>

            <p style={{ marginTop: '15px', fontSize: '0.9rem', color: 'var(--text-dim)' }}>
                Don't have an account? <Link to="/signup" style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: '700' }}>Sign up</Link>
            </p>
        </div>
    );
};

export default Login;
