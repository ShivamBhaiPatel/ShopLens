import { useState, useEffect } from 'react';
import type { Platform, ConsentPreferences } from '@shoplens/shared';
import { storageGet, storageSet } from '../lib/storage';
import { PRIVACY_POLICY_HTML } from './privacy-policy';

const PREFIX = '[ShopLens]';

interface PlatformToggle {
  platform: Platform;
  label: string;
}

const PLATFORM_TOGGLES: PlatformToggle[] = [
  { platform: 'amazon', label: 'Amazon.in' },
  { platform: 'flipkart', label: 'Flipkart' },
  { platform: 'myntra', label: 'Myntra' },
  { platform: 'croma', label: 'Croma' },
  { platform: 'ajio', label: 'Ajio' },
  { platform: 'meesho', label: 'Meesho' },
];

const DEFAULT_CONSENT: ConsentPreferences = {
  enabledPlatforms: [],
  dataCollectionEnabled: false,
  anonymizedSharingEnabled: false,
  updatedAt: new Date().toISOString(),
};

interface DataStats {
  eventsSent: number;
  productsTracked: number;
  alertsActive: number;
}

const styles = {
  container: {
    maxWidth: 520,
    margin: '24px auto',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    padding: 24,
    color: '#e2e8f0',
    background: '#0f172a',
    minHeight: '100vh',
  } as React.CSSProperties,
  title: {
    fontSize: 22,
    fontWeight: 700,
    marginBottom: 24,
    color: '#f1f5f9',
  } as React.CSSProperties,
  section: { marginBottom: 28 } as React.CSSProperties,
  sectionTitle: {
    fontSize: 15,
    fontWeight: 600,
    marginBottom: 12,
    color: '#f1f5f9',
  } as React.CSSProperties,
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #1e293b',
  } as React.CSSProperties,
  saveBtn: {
    display: 'block',
    width: '100%',
    padding: '12px 0',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
  } as React.CSSProperties,
  saved: {
    textAlign: 'center' as const,
    color: '#10b981',
    fontSize: 13,
    marginTop: 8,
  } as React.CSSProperties,
  dangerBtn: {
    display: 'block',
    width: '100%',
    padding: '12px 0',
    background: '#334155',
    color: '#f87171',
    border: '1px solid #7f1d1d',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 8,
    fontFamily: 'inherit',
  } as React.CSSProperties,
  secondaryBtn: {
    display: 'block',
    width: '100%',
    padding: '12px 0',
    background: '#334155',
    color: '#e2e8f0',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 8,
    fontFamily: 'inherit',
  } as React.CSSProperties,
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 12,
    marginBottom: 16,
  } as React.CSSProperties,
  statCard: {
    background: '#1e293b',
    borderRadius: 10,
    padding: '14px 12px',
    textAlign: 'center' as const,
  } as React.CSSProperties,
  statValue: {
    fontSize: 20,
    fontWeight: 700,
    color: '#10b981',
  } as React.CSSProperties,
  statLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  } as React.CSSProperties,
  privacyLink: {
    color: '#10b981',
    textDecoration: 'underline',
    cursor: 'pointer',
    background: 'none',
    border: 'none',
    fontSize: 13,
    fontFamily: 'inherit',
  } as React.CSSProperties,
  modal: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  } as React.CSSProperties,
  modalContent: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 24,
    maxWidth: 440,
    width: '90%',
    color: '#e2e8f0',
  } as React.CSSProperties,
  modalTitle: {
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 12,
    color: '#f1f5f9',
  } as React.CSSProperties,
  modalText: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 20,
    lineHeight: 1.5,
  } as React.CSSProperties,
  modalActions: {
    display: 'flex',
    gap: 12,
    justifyContent: 'flex-end',
  } as React.CSSProperties,
  privacyModal: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 24,
    maxWidth: 600,
    width: '90%',
    maxHeight: '80vh',
    overflowY: 'auto' as const,
    color: '#cbd5e1',
    fontSize: 13,
    lineHeight: 1.7,
  } as React.CSSProperties,
};

export function Settings() {
  const [consent, setConsent] = useState<ConsentPreferences>(DEFAULT_CONSENT);
  const [saved, setSaved] = useState(false);
  const [stats, setStats] = useState<DataStats>({ eventsSent: 0, productsTracked: 0, alertsActive: 0 });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    // Load consent
    storageGet<ConsentPreferences>('consent').then((stored) => {
      if (stored) setConsent(stored);
    }).catch((err) => {
      console.error(PREFIX, 'Failed to load consent:', err);
    });

    // Load stats
    void loadStats();
  }, []);

  async function loadStats(): Promise<void> {
    try {
      const prices = await storageGet<unknown[]>('recentPrices');
      const alerts = await storageGet<unknown[]>('priceAlerts');
      const offlineQueue = await storageGet<unknown[]>('offlineQueue');
      setStats({
        eventsSent: (offlineQueue?.length ?? 0),
        productsTracked: (prices?.length ?? 0),
        alertsActive: (alerts?.filter((a) => a && typeof a === 'object' && !(a as Record<string, unknown>)['triggered']).length ?? 0),
      });
    } catch (err) {
      console.error(PREFIX, 'Failed to load stats:', err);
    }
  }

  function togglePlatform(platform: Platform) {
    setConsent((prev) => {
      const enabled = prev.enabledPlatforms.includes(platform);
      return {
        ...prev,
        enabledPlatforms: enabled
          ? prev.enabledPlatforms.filter((p) => p !== platform)
          : [...prev.enabledPlatforms, platform],
      };
    });
    setSaved(false);
  }

  function toggleField(field: 'dataCollectionEnabled' | 'anonymizedSharingEnabled') {
    setConsent((prev) => ({ ...prev, [field]: !prev[field] }));
    setSaved(false);
  }

  async function handleSave(): Promise<void> {
    try {
      const updated: ConsentPreferences = {
        ...consent,
        updatedAt: new Date().toISOString(),
      };
      await storageSet('consent', updated);
      setConsent(updated);
      setSaved(true);
      console.debug(PREFIX, 'Consent preferences saved');
    } catch (err) {
      console.error(PREFIX, 'Failed to save consent:', err);
    }
  }

  async function handleExport(): Promise<void> {
    setExporting(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: 'EXPORT_DATA' }) as { ok: boolean; data?: Record<string, unknown> };
      if (response.ok && response.data) {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `shoplens-data-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        console.debug(PREFIX, 'Data exported');
      }
    } catch (err) {
      console.error(PREFIX, 'Export failed:', err);
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete(): Promise<void> {
    try {
      await chrome.runtime.sendMessage({ type: 'DELETE_DATA' });
      setConsent(DEFAULT_CONSENT);
      setStats({ eventsSent: 0, productsTracked: 0, alertsActive: 0 });
      setShowDeleteModal(false);
      console.debug(PREFIX, 'All data deleted');
    } catch (err) {
      console.error(PREFIX, 'Delete failed:', err);
    }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>ShopLens Settings</h1>

      {/* Data Summary */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Your Data</div>
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.productsTracked}</div>
            <div style={styles.statLabel}>Products tracked</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.alertsActive}</div>
            <div style={styles.statLabel}>Alerts active</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.eventsSent}</div>
            <div style={styles.statLabel}>Events queued</div>
          </div>
        </div>
      </div>

      {/* Platform Tracking */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Platform Tracking</div>
        {PLATFORM_TOGGLES.map(({ platform, label }) => (
          <div key={platform} style={styles.row}>
            <span>{label}</span>
            <input
              type="checkbox"
              checked={consent.enabledPlatforms.includes(platform)}
              onChange={() => togglePlatform(platform)}
              aria-label={`Enable tracking for ${label}`}
            />
          </div>
        ))}
      </div>

      {/* Privacy */}
      <div style={styles.section}>
        <div style={styles.sectionTitle}>Privacy</div>
        <div style={styles.row}>
          <span>Data Collection</span>
          <input
            type="checkbox"
            checked={consent.dataCollectionEnabled}
            onChange={() => toggleField('dataCollectionEnabled')}
            aria-label="Enable data collection"
          />
        </div>
        <div style={styles.row}>
          <span>Share anonymized price data with DealDekho</span>
          <input
            type="checkbox"
            checked={consent.anonymizedSharingEnabled}
            onChange={() => toggleField('anonymizedSharingEnabled')}
            aria-label="Enable anonymized data sharing"
          />
        </div>
      </div>

      <button type="button" style={styles.saveBtn} onClick={() => void handleSave()}>
        Save Preferences
      </button>
      {saved && <div style={styles.saved}>Preferences saved</div>}

      {/* Data Management */}
      <div style={{ ...styles.section, marginTop: 28 }}>
        <div style={styles.sectionTitle}>Data Management</div>
        <button
          type="button"
          style={styles.secondaryBtn}
          onClick={() => void handleExport()}
          disabled={exporting}
        >
          {exporting ? 'Exporting...' : 'Export My Data'}
        </button>
        <button
          type="button"
          style={styles.dangerBtn}
          onClick={() => setShowDeleteModal(true)}
        >
          Delete My Data
        </button>
      </div>

      {/* Privacy Policy Link */}
      <div style={{ ...styles.section, textAlign: 'center' }}>
        <button
          type="button"
          style={styles.privacyLink}
          onClick={() => setShowPrivacy(true)}
        >
          View Privacy Policy
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div style={styles.modal} role="dialog" aria-modal="true" aria-label="Delete confirmation">
          <div style={styles.modalContent}>
            <div style={styles.modalTitle}>Delete all data?</div>
            <div style={styles.modalText}>
              This will permanently remove all your ShopLens data including tracked products,
              price alerts, and preferences. This action cannot be undone.
            </div>
            <div style={styles.modalActions}>
              <button
                type="button"
                style={{ ...styles.secondaryBtn, width: 'auto', padding: '10px 20px', marginTop: 0 }}
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{ ...styles.dangerBtn, width: 'auto', padding: '10px 20px', marginTop: 0 }}
                onClick={() => void handleDelete()}
              >
                Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacy && (
        <div style={styles.modal} role="dialog" aria-modal="true" aria-label="Privacy policy">
          <div style={styles.privacyModal}>
            <div
              dangerouslySetInnerHTML={{ __html: PRIVACY_POLICY_HTML }}
            />
            <button
              type="button"
              style={{ ...styles.saveBtn, marginTop: 20 }}
              onClick={() => setShowPrivacy(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
