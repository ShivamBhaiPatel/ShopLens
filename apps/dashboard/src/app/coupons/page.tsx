'use client';

import { useState, useMemo } from 'react';
import { mockCoupons, formatPrice } from '@/lib/mock-data';
import type { Coupon, Platform } from '@shoplens/shared';

const PLATFORM_TABS = ['all', 'amazon', 'flipkart', 'myntra', 'croma', 'ajio', 'meesho'] as const;

const PLATFORM_OPTIONS: { value: Platform; label: string }[] = [
  { value: 'amazon', label: 'Amazon' },
  { value: 'flipkart', label: 'Flipkart' },
  { value: 'myntra', label: 'Myntra' },
  { value: 'croma', label: 'Croma' },
  { value: 'ajio', label: 'AJIO' },
  { value: 'meesho', label: 'Meesho' },
];

function PlatformBadge({ platform }: { platform: string }) {
  return <span className={`platform-badge platform-${platform}`}>{platform}</span>;
}

function CouponCard({ coupon }: { coupon: Coupon }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    void navigator.clipboard.writeText(coupon.code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const isExpiringSoon = coupon.validUntil && (() => {
    const days = Math.ceil((new Date(coupon.validUntil).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days <= 7 && days > 0;
  })();

  const expiryText = coupon.validUntil
    ? new Date(coupon.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'No expiry';

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <PlatformBadge platform={coupon.platform} />
          {coupon.verified && (
            <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>{'\u2713'} Verified</span>
          )}
        </div>
        {isExpiringSoon && (
          <span style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 600 }}>Expiring soon</span>
        )}
      </div>

      {/* Code */}
      <div className="coupon-code-box" style={{ marginBottom: 12 }}>
        <span style={{
          fontFamily: 'monospace',
          fontSize: 18,
          fontWeight: 700,
          color: 'var(--warning)',
          letterSpacing: 1,
        }}>
          {coupon.code}
        </span>
        <button
          type="button"
          className={`btn btn-sm ${copied ? 'btn-primary' : 'btn-secondary'}`}
          onClick={handleCopy}
          style={{ minWidth: 70 }}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Description */}
      <p style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, lineHeight: 1.4 }}>
        {coupon.description}
      </p>

      {/* Discount badge */}
      <div style={{ marginBottom: 8 }}>
        <span className="discount-badge" style={{ fontSize: 14, padding: '4px 12px' }}>
          {coupon.discount}
        </span>
      </div>

      {/* Details */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
        {coupon.minOrder != null && (
          <span>Min order: {formatPrice(coupon.minOrder)}</span>
        )}
        {coupon.maxDiscount != null && (
          <span>Max discount: {formatPrice(coupon.maxDiscount)}</span>
        )}
        {coupon.category && (
          <span>Category: {coupon.category}</span>
        )}
      </div>

      {/* Footer */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 'auto',
        paddingTop: 12,
        borderTop: '1px solid var(--border)',
        fontSize: 12,
        color: 'var(--text-muted)',
      }}>
        <span>Expires: {expiryText}</span>
        <span>Used {coupon.usageCount.toLocaleString('en-IN')} times</span>
      </div>
    </div>
  );
}

interface SuggestFormState {
  platform: Platform | '';
  code: string;
  description: string;
  discount: string;
}

function SuggestCouponForm() {
  const [form, setForm] = useState<SuggestFormState>({
    platform: '',
    code: '',
    description: '',
    discount: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!form.platform || !form.code.trim() || !form.description.trim() || !form.discount.trim()) {
      setError('All fields are required.');
      return;
    }

    // In production, call suggestCoupon(form) from api.ts
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ platform: '', code: '', description: '', discount: '' });
    }, 3000);
  }

  function updateField<K extends keyof SuggestFormState>(key: K, value: SuggestFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>Suggest a Coupon</h3>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
        Know a working coupon? Help the community by sharing it. We will verify and list it.
      </p>

      {submitted ? (
        <div style={{
          padding: 16,
          background: 'var(--accent-muted)',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--accent)',
          fontWeight: 500,
          fontSize: 14,
          textAlign: 'center',
        }}>
          Thank you! Your coupon suggestion has been submitted for verification.
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="suggest-platform">Platform</label>
              <select
                id="suggest-platform"
                className="input"
                value={form.platform}
                onChange={(e) => updateField('platform', e.target.value as Platform)}
              >
                <option value="">Select platform</option>
                {PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="suggest-code">Coupon Code</label>
              <input
                id="suggest-code"
                className="input"
                placeholder="e.g. SAVE500"
                value={form.code}
                onChange={(e) => updateField('code', e.target.value.toUpperCase())}
                maxLength={50}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="suggest-desc">Description</label>
            <input
              id="suggest-desc"
              className="input"
              placeholder="e.g. Flat Rs.500 off on orders above Rs.2,000"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              maxLength={200}
            />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
            <div className="form-group" style={{ margin: 0, flex: 1 }}>
              <label className="form-label" htmlFor="suggest-discount">Discount</label>
              <input
                id="suggest-discount"
                className="input"
                placeholder="e.g. 10% off or Rs.500 off"
                value={form.discount}
                onChange={(e) => updateField('discount', e.target.value)}
                maxLength={100}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ height: 42 }}>
              Submit
            </button>
          </div>
          {error && (
            <p style={{ fontSize: 13, color: 'var(--danger)', marginTop: 8 }}>{error}</p>
          )}
        </form>
      )}
    </div>
  );
}

export default function CouponsPage() {
  const [activePlatform, setActivePlatform] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return mockCoupons.filter((c: Coupon) => {
      const matchPlatform = activePlatform === 'all' || c.platform === activePlatform;
      const q = search.toLowerCase();
      const matchSearch = !q ||
        c.code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.category && c.category.toLowerCase().includes(q));
      return matchPlatform && matchSearch;
    });
  }, [activePlatform, search]);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Coupons &amp; Deals</h1>
        <p className="page-subtitle">Browse active coupons across all platforms</p>
      </div>

      {/* Platform tabs */}
      <div className="tabs">
        {PLATFORM_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-btn${activePlatform === tab ? ' active' : ''}`}
            onClick={() => setActivePlatform(tab)}
          >
            {tab === 'all' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Search */}
      <div style={{ marginBottom: 24 }}>
        <input
          className="input"
          placeholder="Search by code, description, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 400 }}
          aria-label="Search coupons"
        />
      </div>

      {/* Coupons grid */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">{'\uD83C\uDFF7\uFE0F'}</div>
          <div className="empty-state-title">No coupons found</div>
          <div className="empty-state-description">
            {activePlatform !== 'all'
              ? `No active coupons for ${activePlatform.charAt(0).toUpperCase() + activePlatform.slice(1)} right now.`
              : 'Try a different platform or search term.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16, marginBottom: 40 }}>
          {filtered.map((coupon: Coupon) => (
            <CouponCard key={coupon.id} coupon={coupon} />
          ))}
        </div>
      )}

      {/* Suggest a coupon form */}
      <SuggestCouponForm />
    </div>
  );
}
