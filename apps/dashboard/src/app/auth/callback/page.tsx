'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setTokens } from '@/lib/auth';

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    // Extract tokens from URL fragment (hash)
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);

    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');
    const expiresAt = params.get('expiresAt');

    if (accessToken && refreshToken && expiresAt) {
      setTokens(accessToken, refreshToken, Number(expiresAt));
      router.replace('/');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div className="login-container">
      <div className="login-card" style={{ textAlign: 'center' }}>
        <div className="login-logo" style={{ justifyContent: 'center' }}>
          <div className="sidebar-logo-icon" style={{ width: 44, height: 44, fontSize: 22 }}>S</div>
        </div>
        <div className="login-title" style={{ marginBottom: 8 }}>Signing you in...</div>
        <div className="login-subtitle">Please wait while we complete authentication.</div>
      </div>
    </div>
  );
}
