import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Mail, ArrowLeft, Loader2, CheckCircle2, Lock, Send } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      await axios.post('http://localhost:8000/api/v1/auth/forgot-password', { email });
      setIsSent(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="forgot-reset-wrapper">
      <div className="forgot-reset-card">
        <div className="auth-header">
        </div>

        <div className="icon-circle">
          <Lock size={32} color="#FF4B2B" />
        </div>

        {!isSent ? (
          <>
            <h2>Reset Your Password</h2>
            <p className="description">
              Enter your email address and we'll send you a magic link to reset your password.
            </p>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="forgot-reset-input-group">
                <label htmlFor="email">Email Address</label>
                <div className="input-with-icon">
                  <Mail className="input-icon" size={20} />
                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && <div className="error-message" style={{ marginBottom: '20px' }}>{error}</div>}

              <button 
                type="submit" 
                className="forgot-reset-btn"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="animate-spin mr-2" size={20} />
                ) : (
                  <>
                    <span>Send Magic Link</span>
                    <Send className="btn-icon" size={18} />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="success-state">
            <CheckCircle2 className="mx-auto mb-4" size={64} color="#FF4B2B" />
            <h2>Check Your Inbox</h2>
            <p className="description">
              We've sent a magic link to <strong>{email}</strong>.
            </p>
            <div style={{ marginTop: '20px', padding: '15px', background: '#fef2f2', border: '1px solid #fee2e2', borderRadius: '12px', fontSize: '0.85rem', color: '#991b1b' }}>
              <p><strong>Dev Note:</strong> Check your backend terminal for the link!</p>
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

export default ForgotPassword;
