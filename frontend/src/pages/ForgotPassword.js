import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPwd, verifyOTP } from '../services/api';
import { ArrowLeft, Mail, KeyRound, Lock } from 'lucide-react';

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1=email, 2=otp+newpwd
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpHint, setOtpHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleRequestOTP = async e => {
    e.preventDefault();
    if (!email) { setError('Enter your email address.'); return; }
    setLoading(true); setError('');
    try {
      const res = await forgotPwd({ email });
      setOtpHint(res.data.otp); // In production this would be emailed
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Email not found.');
    }
    setLoading(false);
  };

  const handleReset = async e => {
    e.preventDefault();
    if (!otp || !newPassword) { setError('All fields are required.'); return; }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true); setError('');
    try {
      await verifyOTP({ email, otp, newPassword });
      setSuccess('Password reset successfully! Redirecting to login…');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired OTP.');
    }
    setLoading(false);
  };

  const panelStyle = {
    minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg-app)', padding: 24
  };

  const boxStyle = {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 20, padding: 40, width: '100%', maxWidth: 420,
    boxShadow: 'var(--shadow-xl)'
  };

  return (
    <div style={panelStyle}>
      <div style={boxStyle}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>{step === 1 ? '🔐' : '📨'}</div>
          <h1 style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
            {step === 1 ? 'Forgot Password?' : 'Check your email'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            {step === 1
              ? "Enter your email and we'll send you a reset OTP."
              : `We sent a 6-digit OTP to ${email}`}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {step === 1 ? (
          <form onSubmit={handleRequestOTP}>
            <div className="form-group">
              <label className="form-label"><Mail size={13} style={{ marginRight: 4 }} />Email address</label>
              <input className="form-control" type="email" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Sending…</> : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset}>
            {otpHint && (
              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                <KeyRound size={14} />
                <span>Demo OTP: <strong>{otpHint}</strong> (in production this would be emailed)</span>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">6-digit OTP</label>
              <input className="form-control" placeholder="Enter OTP from email"
                value={otp} onChange={e => setOtp(e.target.value)} maxLength={6}
                style={{ letterSpacing: 6, fontSize: 18, textAlign: 'center' }} />
            </div>
            <div className="form-group">
              <label className="form-label"><Lock size={13} style={{ marginRight: 4 }} />New Password</label>
              <input className="form-control" type="password" placeholder="Min. 6 characters"
                value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            </div>
            <button className="btn btn-primary btn-lg w-full" disabled={loading}>
              {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Resetting…</> : 'Reset Password'}
            </button>
            <button type="button" className="btn btn-ghost btn-lg w-full" style={{ marginTop: 8 }} onClick={() => setStep(1)}>
              Try different email
            </button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 13, textDecoration: 'none', fontWeight: 500 }}>
            <ArrowLeft size={14} /> Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
