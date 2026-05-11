import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Lock, Loader2, CheckCircle2, ShieldCheck, AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await axios.post('http://localhost:8000/api/v1/auth/reset-password', {
        token,
        password,
        confirm_password: confirmPassword
      });
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        // Handle Pydantic validation errors
        setError(detail[0]?.msg || 'Validation error. Check password requirements.');
      } else {
        setError(detail || 'Invalid or expired token. Please request a new link.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="forgot-reset-wrapper">
        <div className="forgot-reset-card">
          <div className="icon-circle" style={{ background: '#fef2f2' }}>
            <AlertCircle size={32} color="#FF4B2B" />
          </div>
          <h2>Invalid Link</h2>
          <p className="description">This reset link is missing a token. Please check your email and try again.</p>
          <button onClick={() => navigate('/forgot-password')} className="forgot-reset-btn">
            Request New Link
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="forgot-reset-wrapper">
      <div className="forgot-reset-card">
        <div className="auth-header">
        </div>

        <div className="icon-circle">
          <KeyRound size={32} color="#FF4B2B" />
        </div>

        {!isSuccess ? (
          <>
            <h2>New Password</h2>
            <p className="description">Secure your account by entering a new password below.</p>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="forgot-reset-input-group">
                <label htmlFor="password">New Password</label>
                <div className="input-with-icon">
                  <Lock className="input-icon" size={20} />
                  <input
                    id="password"
                    type="password"
                    placeholder="Min. 8 chars, 1 Upper, 1 Special"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="forgot-reset-input-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="input-with-icon">
                  <ShieldCheck className="input-icon" size={20} />
                  <input
                    id="confirmPassword"
                    type="password"
                    placeholder="Repeat your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="error-message" style={{ color: '#EF4444', background: '#FEF2F2', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '20px', border: '1px solid #FEE2E2' }}>
                  {error}
                </div>
              )}

              <button 
                type="submit" 
                className="forgot-reset-btn"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="animate-spin mr-2" size={20} />
                ) : (
                  <>
                    <span>Update Password</span>
                    <ShieldCheck className="btn-icon" size={18} />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="success-state">
            <CheckCircle2 className="mx-auto mb-4" size={64} color="#34D399" />
            <h2>Password Updated</h2>
            <p className="description">Your password has been changed successfully. Redirecting you to login...</p>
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

export default ResetPassword;
