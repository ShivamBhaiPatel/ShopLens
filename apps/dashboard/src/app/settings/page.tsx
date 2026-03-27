'use client';

import { useState } from 'react';

export default function SettingsPage() {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [exporting, setExporting] = useState(false);

  function handleExport(format: 'json' | 'csv') {
    setExporting(true);
    // Mock export
    setTimeout(() => {
      setExporting(false);
      const blob = new Blob([format === 'json' ? '{}' : 'data'], { type: format === 'json' ? 'application/json' : 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shoplens-data.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function handleDeleteAccount() {
    if (deleteConfirmText !== 'DELETE') return;
    // Mock: would call deleteAccount API
    setShowDeleteModal(false);
    setDeleteConfirmText('');
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your account and preferences</p>
      </div>

      {/* Account */}
      <div className="settings-section">
        <div className="settings-section-title">Account</div>
        <div className="settings-row">
          <div className="settings-label">Email</div>
          <div className="settings-value">user@shoplens.in</div>
        </div>
        <div className="settings-row">
          <div className="settings-label">Connected accounts</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              padding: '4px 10px',
              background: 'rgba(59, 130, 246, 0.15)',
              color: '#60a5fa',
              borderRadius: 4,
              fontSize: 12,
              fontWeight: 600,
            }}>
              Google
            </span>
          </div>
        </div>
        <div className="settings-row">
          <div className="settings-label">Member since</div>
          <div className="settings-value">January 2026</div>
        </div>
      </div>

      {/* Data Management */}
      <div className="settings-section">
        <div className="settings-section-title">Data Management</div>
        <div className="settings-row">
          <div>
            <div className="settings-label">Export your data</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Download all your shopping data, alerts, and activity
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => handleExport('json')}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'JSON'}
            </button>
            <button
              className="btn btn-sm btn-outline"
              onClick={() => handleExport('csv')}
              disabled={exporting}
            >
              {exporting ? 'Exporting...' : 'CSV'}
            </button>
          </div>
        </div>
        <div className="settings-row">
          <div>
            <div className="settings-label">Delete all data</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Remove all tracked items, carts, and alerts. This cannot be undone.
            </div>
          </div>
          <button className="btn btn-sm btn-danger">Delete All Data</button>
        </div>
      </div>

      {/* Privacy */}
      <div className="settings-section">
        <div className="settings-section-title">Privacy</div>
        <div className="settings-row">
          <div className="settings-label">Privacy Policy</div>
          <a href="/privacy" style={{ fontSize: 14 }}>View</a>
        </div>
        <div className="settings-row">
          <div className="settings-label">Extension Settings</div>
          <span className="settings-value">Open browser extension to manage</span>
        </div>
      </div>

      {/* About */}
      <div className="settings-section">
        <div className="settings-section-title">About</div>
        <div className="settings-row">
          <div className="settings-label">Version</div>
          <div className="settings-value">ShopLens v0.1.0</div>
        </div>
        <div className="settings-row">
          <div className="settings-label">Support</div>
          <a href="mailto:support@shoplens.in" style={{ fontSize: 14 }}>support@shoplens.in</a>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="settings-section danger-zone">
        <div className="settings-section-title">Danger Zone</div>
        <div className="settings-row">
          <div>
            <div className="settings-label">Delete account</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Permanently delete your account, all data, and revoke all sessions. This action is irreversible.
            </div>
          </div>
          <button className="btn btn-sm btn-danger" onClick={() => setShowDeleteModal(true)}>
            Delete Account
          </button>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title" style={{ color: 'var(--danger)' }}>Delete Account</div>
            <div className="modal-text">
              This will permanently delete your ShopLens account, including all tracked products,
              cart data, price alerts, and spending history. This action cannot be undone.
            </div>
            <div className="form-group">
              <label className="form-label">
                Type <strong style={{ color: 'var(--danger)' }}>DELETE</strong> to confirm
              </label>
              <input
                className="input"
                type="text"
                placeholder="DELETE"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                autoFocus
                style={{ borderColor: deleteConfirmText === 'DELETE' ? 'var(--danger)' : undefined }}
              />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                disabled={deleteConfirmText !== 'DELETE'}
                onClick={handleDeleteAccount}
                style={{ opacity: deleteConfirmText !== 'DELETE' ? 0.5 : 1 }}
              >
                Delete My Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
