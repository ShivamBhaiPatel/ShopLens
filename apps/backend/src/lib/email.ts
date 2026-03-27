import { env } from './env';
import { logger } from './logger';

interface ResendClient {
  emails: {
    send: (params: {
      from: string;
      to: string;
      subject: string;
      html: string;
    }) => Promise<unknown>;
  };
}

let resendClient: ResendClient | null = null;

async function getResend(): Promise<ResendClient | null> {
  if (resendClient) {
    return resendClient;
  }

  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn('RESEND_API_KEY not set, emails will be logged to console');
    return null;
  }

  // Dynamic import to avoid failing when resend is not installed in dev
  const { Resend } = await import('resend') as { Resend: new (key: string) => ResendClient };
  resendClient = new Resend(apiKey);
  return resendClient;
}

export async function sendMagicLink(email: string, token: string): Promise<void> {
  const client = await getResend();

  if (!client) {
    logger.info({ email, token }, 'DEV MODE: Magic link token (no email sent)');
    return;
  }

  const dashboardUrl = process.env.DASHBOARD_URL ?? 'https://app.shoplens.in';
  const verifyUrl = `${dashboardUrl}/auth/verify?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;

  try {
    await client.emails.send({
      from: process.env.EMAIL_FROM ?? 'ShopLens <noreply@shoplens.in>',
      to: email,
      subject: 'Sign in to ShopLens',
      html: `
        <h2>Sign in to ShopLens</h2>
        <p>Click the link below to sign in. This link expires in 10 minutes.</p>
        <p><a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#4F46E5;color:white;border-radius:8px;text-decoration:none;">Sign In</a></p>
        <p>Or use this code: <strong>${token}</strong></p>
        <p>If you didn't request this, you can safely ignore this email.</p>
      `,
    });
    logger.info({ email }, 'Magic link email sent');
  } catch (err) {
    logger.error({ err, email }, 'Failed to send magic link email');
    throw err;
  }
}
