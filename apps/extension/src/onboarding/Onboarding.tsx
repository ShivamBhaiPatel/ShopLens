import { useState } from 'react';
import type { Platform, ConsentPreferences } from '@shoplens/shared';

const PREFIX = '[ShopLens]';

interface PlatformOption {
  platform: Platform;
  label: string;
  description: string;
}

const PLATFORM_OPTIONS: PlatformOption[] = [
  { platform: 'amazon', label: 'Amazon.in', description: 'Product name, price, availability' },
  { platform: 'flipkart', label: 'Flipkart', description: 'Product name, price, availability' },
  { platform: 'myntra', label: 'Myntra', description: 'Product name, price, brand, category' },
  { platform: 'croma', label: 'Croma', description: 'Product name, price, availability' },
];

const styles = {
  container: {
    maxWidth: 560,
    margin: '0 auto',
    padding: '40px 24px',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: 'center',
  },
  stepper: {
    display: 'flex',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 40,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: '50%',
    background: '#334155',
    transition: 'background 0.2s',
  },
  stepDotActive: {
    background: '#10b981',
  },
  card: {
    background: '#1e293b',
    borderRadius: 16,
    padding: 32,
    textAlign: 'center' as const,
  },
  heading: {
    fontSize: 28,
    fontWeight: 700,
    color: '#f1f5f9',
    marginBottom: 12,
  },
  subheading: {
    fontSize: 15,
    color: '#94a3b8',
    marginBottom: 32,
    lineHeight: 1.6,
  },
  stepItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '16px 0',
    textAlign: 'left' as const,
    borderBottom: '1px solid #334155',
  },
  stepIcon: {
    fontSize: 28,
    flexShrink: 0,
    width: 48,
    height: 48,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0f172a',
    borderRadius: 12,
  },
  stepText: {
    fontSize: 14,
    color: '#e2e8f0',
    fontWeight: 500,
  },
  privacyNote: {
    fontSize: 12,
    color: '#10b981',
    marginTop: 16,
    fontWeight: 500,
  },
  toggleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 0',
    borderBottom: '1px solid #334155',
    textAlign: 'left' as const,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: 600,
    color: '#f1f5f9',
  },
  toggleDesc: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.2s',
    flexShrink: 0,
    padding: 0,
    position: 'relative' as const,
  },
  toggleKnob: {
    width: 18,
    height: 18,
    borderRadius: '50%',
    background: '#fff',
    position: 'absolute' as const,
    top: 3,
    transition: 'left 0.2s',
  },
  inputGroup: {
    textAlign: 'left' as const,
    marginBottom: 16,
  },
  label: {
    display: 'block',
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 6,
    fontWeight: 500,
  },
  input: {
    width: '100%',
    padding: '10px 14px',
    background: '#0f172a',
    border: '1px solid #334155',
    borderRadius: 8,
    color: '#e2e8f0',
    fontSize: 14,
    outline: 'none',
    fontFamily: 'inherit',
  },
  btnPrimary: {
    display: 'block',
    width: '100%',
    padding: '12px 0',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 24,
    fontFamily: 'inherit',
  },
  btnSecondary: {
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
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: 13,
    cursor: 'pointer',
    marginTop: 12,
    textDecoration: 'underline',
    fontFamily: 'inherit',
  },
  hint: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 8,
  },
};

const TOTAL_STEPS = 5;

export function Onboarding() {
  const [step, setStep] = useState(1);
  const [enabledPlatforms, setEnabledPlatforms] = useState<Platform[]>([]);
  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  function togglePlatform(platform: Platform) {
    setEnabledPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform],
    );
  }

  async function completeOnboarding(): Promise<void> {
    try {
      const consent: ConsentPreferences = {
        enabledPlatforms,
        dataCollectionEnabled: enabledPlatforms.length > 0,
        anonymizedSharingEnabled: false,
        updatedAt: new Date().toISOString(),
      };
      await chrome.storage.local.set({
        consent,
        onboardingComplete: true,
      });
      console.debug(PREFIX, 'Onboarding complete, consent saved');
    } catch (err) {
      console.error(PREFIX, 'Failed to save onboarding state:', err);
    }
  }

  async function handleSendMagicLink(): Promise<void> {
    if (!email.trim()) return;
    // In production this would call the API
    console.debug(PREFIX, 'Magic link requested for:', email);
    setMagicLinkSent(true);
  }

  function next() {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  }

  function renderStepper() {
    return (
      <div style={styles.stepper} role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-label={`Step ${step} of ${TOTAL_STEPS}`}>
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <div
            key={i}
            style={{
              ...styles.stepDot,
              ...(i < step ? styles.stepDotActive : {}),
            }}
          />
        ))}
      </div>
    );
  }

  function renderStep1() {
    return (
      <div style={styles.card}>
        <h1 style={styles.heading}>Welcome to ShopLens</h1>
        <p style={styles.subheading}>
          Track prices, compare across platforms, never miss a deal.
        </p>
        <button type="button" style={styles.btnPrimary} onClick={next}>
          Get Started
        </button>
      </div>
    );
  }

  function renderStep2() {
    const steps = [
      { icon: '\ud83d\uded2', text: 'Browse your favourite stores normally' },
      { icon: '\ud83d\udcca', text: 'ShopLens reads prices from the page' },
      { icon: '\ud83d\udcb0', text: 'Get alerts when prices drop' },
    ];

    return (
      <div style={styles.card}>
        <h1 style={styles.heading}>How it works</h1>
        <div>
          {steps.map((s, i) => (
            <div key={i} style={styles.stepItem}>
              <div style={styles.stepIcon}>{s.icon}</div>
              <div style={styles.stepText}>{s.text}</div>
            </div>
          ))}
        </div>
        <p style={styles.privacyNote}>
          We never see your passwords, payments, or personal info
        </p>
        <button type="button" style={styles.btnPrimary} onClick={next}>
          Continue
        </button>
      </div>
    );
  }

  function renderStep3() {
    return (
      <div style={styles.card}>
        <h1 style={styles.heading}>Choose your platforms</h1>
        <p style={styles.subheading}>
          Select the platforms you shop on. All toggles are off by default.
        </p>
        <div>
          {PLATFORM_OPTIONS.map(({ platform, label, description }) => {
            const enabled = enabledPlatforms.includes(platform);
            return (
              <div key={platform} style={styles.toggleRow}>
                <div>
                  <div style={styles.toggleLabel}>{label}</div>
                  <div style={styles.toggleDesc}>Collects: {description}</div>
                </div>
                <button
                  type="button"
                  style={{
                    ...styles.toggle,
                    background: enabled ? '#10b981' : '#475569',
                  }}
                  onClick={() => togglePlatform(platform)}
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Enable ${label}`}
                >
                  <div style={{ ...styles.toggleKnob, left: enabled ? 23 : 3 }} />
                </button>
              </div>
            );
          })}
        </div>
        <p style={styles.hint}>You can change these anytime in Settings</p>
        <button type="button" style={styles.btnPrimary} onClick={next}>
          Continue
        </button>
      </div>
    );
  }

  function renderStep4() {
    return (
      <div style={styles.card}>
        <h1 style={styles.heading}>Optional account</h1>
        <p style={styles.subheading}>
          Create an account to sync across devices
        </p>
        <div style={styles.inputGroup}>
          <label htmlFor="email" style={styles.label}>Email address</label>
          <input
            id="email"
            type="email"
            style={styles.input}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {magicLinkSent ? (
          <p style={{ ...styles.privacyNote, color: '#10b981' }}>
            Magic link sent! Check your inbox.
          </p>
        ) : (
          <button
            type="button"
            style={styles.btnPrimary}
            onClick={() => void handleSendMagicLink()}
            disabled={!email.trim()}
          >
            Send Magic Link
          </button>
        )}
        <button type="button" style={styles.linkBtn} onClick={next}>
          Skip for now
        </button>
        <p style={styles.hint}>
          Without an account, data stays on this device only
        </p>
      </div>
    );
  }

  function renderStep5() {
    return (
      <div style={styles.card}>
        <h1 style={styles.heading}>You're all set!</h1>
        <p style={styles.subheading}>
          Start browsing and ShopLens will work in the background.
        </p>
        <button
          type="button"
          style={styles.btnPrimary}
          onClick={() => {
            void completeOnboarding().then(() => {
              chrome.tabs.create({ url: 'https://app.shoplens.in/dashboard' }).catch(() => {
                // fallback: just close
                window.close();
              });
            });
          }}
        >
          Open Dashboard
        </button>
        <button
          type="button"
          style={styles.btnSecondary}
          onClick={() => {
            void completeOnboarding().then(() => {
              window.close();
            });
          }}
        >
          Close
        </button>
      </div>
    );
  }

  const stepRenderers: Record<number, () => React.JSX.Element> = {
    1: renderStep1,
    2: renderStep2,
    3: renderStep3,
    4: renderStep4,
    5: renderStep5,
  };

  const renderCurrentStep = stepRenderers[step] ?? renderStep1;

  return (
    <div style={styles.container}>
      {renderStepper()}
      {renderCurrentStep()}
    </div>
  );
}
