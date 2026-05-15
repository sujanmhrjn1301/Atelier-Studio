import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mail, ArrowLeft, Loader2, ShieldCheck, Send, CheckCircle2 } from 'lucide-react';

const VerifyEmail = () => {
    const [otp, setOtp] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [isVerified, setIsVerified] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    
    const { verifyEmail, resendOTP } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    
    // Get email from query params or state
    const queryParams = new URLSearchParams(location.search);
    const email = queryParams.get('email') || '';

    useEffect(() => {
        if (!email) {
            navigate('/login');
        }
    }, [email, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setMessage('');

        try {
            await verifyEmail(email, otp);
            setIsVerified(true);
            // Redirect to dashboard after a short delay
            setTimeout(() => navigate('/'), 2000);
        } catch (err) {
            setError(err.response?.data?.detail || 'Invalid or expired code.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        setIsResending(true);
        setError('');
        setMessage('');
        try {
            await resendOTP(email);
            setMessage('A new code has been sent to your email.');
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to resend code.');
        } finally {
            setIsResending(false);
        }
    };

    return (
        <div className="forgot-reset-wrapper">
            <div className="forgot-reset-card">
                <div className="icon-circle">
                    {isVerified ? (
                        <CheckCircle2 size={32} color="#10b981" />
                    ) : (
                        <ShieldCheck size={32} color="#FF4B2B" />
                    )}
                </div>

                {!isVerified ? (
                    <>
                        <h2>Verify Your Email</h2>
                        <p className="description">
                            We've sent a 6-digit verification code to <br/>
                            <strong>{email}</strong>
                        </p>

                        <form onSubmit={handleSubmit} className="auth-form">
                            <div className="forgot-reset-input-group">
                                <label htmlFor="otp">Verification Code</label>
                                <div className="input-with-icon">
                                    <Lock className="input-icon" size={20} />
                                    <input
                                        id="otp"
                                        type="text"
                                        placeholder="x x x x x x"
                                        maxLength="6"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                        onFocus={() => setIsFocused(true)}
                                        onBlur={() => setIsFocused(false)}
                                        required
                                        style={{ 
                                            letterSpacing: otp ? '8px' : '4px', 
                                            textAlign: 'left', 
                                            paddingLeft: '50px',
                                            fontSize: '1.2rem', 
                                            fontWeight: 'bold',
                                            borderColor: isFocused ? '#FF4B2B' : '#e5e7eb',
                                            boxShadow: isFocused ? '0 0 0 2px rgba(255, 75, 43, 0.1)' : 'none',
                                            outline: 'none',
                                            transition: 'all 0.2s ease'
                                        }}
                                    />
                                </div>
                            </div>

                            {error && <div className="error-message" style={{ marginBottom: '20px' }}>{error}</div>}
                            {message && <div style={{ color: '#059669', marginBottom: '20px', fontSize: '0.85rem', textAlign: 'center' }}>{message}</div>}

                            <button 
                                type="submit" 
                                className="forgot-reset-btn"
                                disabled={isLoading || otp.length !== 6}
                            >
                                {isLoading ? (
                                    <Loader2 className="animate-spin" size={20} />
                                ) : (
                                    <>
                                        <span>Verify Account</span>
                                        <Send className="btn-icon" size={18} />
                                    </>
                                )}
                            </button>
                        </form>

                        <div style={{ marginTop: '20px', textAlign: 'center' }}>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                                Didn't receive the code?{' '}
                                <button 
                                    onClick={handleResend} 
                                    disabled={isResending}
                                    style={{ 
                                        background: 'none', 
                                        border: 'none', 
                                        color: 'var(--primary)', 
                                        fontWeight: 'bold', 
                                        cursor: 'pointer',
                                        padding: 0
                                    }}
                                >
                                    {isResending ? 'Resending...' : 'Resend Code'}
                                </button>
                            </p>
                        </div>
                    </>
                ) : (
                    <div className="success-state">
                        <h2>Email Verified!</h2>
                        <p className="description">
                            Your account has been successfully verified. <br/>
                            Redirecting you to the dashboard...
                        </p>
                        <div style={{ marginTop: '20px' }}>
                            <Loader2 className="animate-spin mx-auto" size={32} color="#10b981" />
                        </div>
                    </div>
                )}

                <div className="divider-container">
                    <div className="divider-line"></div>
                    <span className="divider-text">OR</span>
                    <div className="divider-line"></div>
                </div>

                <div className="auth-footer">
                    <Link to="/login" className="back-to-signin">
                        <ArrowLeft className="btn-icon" size={18} />
                        <span>Back to Sign In</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

const Lock = ({ size, color, className }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke={color || "currentColor"} 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        className={className}
    >
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>
);

export default VerifyEmail;
