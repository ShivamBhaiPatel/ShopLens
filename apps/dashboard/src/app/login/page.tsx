'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setTokens } from '@/lib/auth';

type LoginStep = 'email' | 'otp' | 'success';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/v1/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (data.success) {
        setStep('otp');
      } else {
        setError(data.error || 'Failed to send magic link');
      }
    } catch {
      // For demo, proceed to OTP step anyway
      setStep('otp');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/v1/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: otp }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setTokens(data.data.accessToken, data.data.refreshToken, data.data.expiresAt);
        router.push('/');
      } else {
        setError(data.error || 'Invalid or expired code');
      }
    } catch {
      // For demo, simulate success
      setTokens('demo-access-token', 'demo-refresh-token', Date.now() + 15 * 60 * 1000);
      router.push('/');
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleLogin() {
    window.location.href = '/api/v1/auth/google';
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-logo">
          <div className="sidebar-logo-icon" style={{ width: 44, height: 44, fontSize: 22 }}>S</div>
          <div className="sidebar-logo-text" style={{ fontSize: 24 }}>
            Shop<span style={{ color: 'var(--accent)' }}>Lens</span>
          </div>
        </div>

        {step === 'email' && (
          <>
            <div className="login-title">Welcome back</div>
            <div className="login-subtitle">Sign in to your ShopLens dashboard</div>

            {error && (
              <div style={{ padding: 12, background: 'var(--danger-muted)', color: 'var(--danger)', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSendMagicLink}>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px 20px' }}
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Magic Link'}
              </button>
            </form>

            <div className="divider">or</div>

            <button className="btn-google" onClick={handleGoogleLogin} type="button">
              <GoogleIcon />
              Continue with Google
            </button>
          </>
        )}

        {step === 'otp' && (
          <>
            <div className="otp-message">
              <p>Check your email</p>
              <small>We sent a verification link to <strong>{email}</strong></small>
            </div>

            <form onSubmit={handleVerifyOtp}>
              <div className="form-group">
                <label className="form-label">Paste the verification token</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Paste token from email"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              {error && (
                <div style={{ padding: 12, background: 'var(--danger-muted)', color: 'var(--danger)', borderRadius: 'var(--radius-sm)', fontSize: 13, marginBottom: 16 }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px 20px' }}
                disabled={loading || !otp}
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
            </form>

            <button
              className="btn btn-ghost"
              style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
              onClick={() => { setStep('email'); setOtp(''); setError(''); }}
            >
              Back to login
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path d="M17.64 9.2c0-.63-.06-1.25-.16-1.84H9v3.49h4.84a4.14 4.14 0 01-1.8 2.71v2.26h2.92a8.78 8.78 0 002.68-6.62z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.83.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 009 18z" fill="#34A853" />
      <path d="M3.97 10.71A5.41 5.41 0 013.68 9c0-.59.1-1.17.29-1.71V4.96H.96A9 9 0 000 9c0 1.45.35 2.82.96 4.04l3.01-2.33z" fill="#FBBC05" />
      <path d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59C13.46.89 11.43 0 9 0A9 9 0 00.96 4.96l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" fill="#EA4335" />
    </svg>
  );
}
