import type { Platform, TelemetryEvent, TelemetryBatch } from '@shoplens/shared';
import { TELEMETRY_BATCH } from '@shoplens/shared';
import { postTelemetry } from './api';

const queue: TelemetryEvent[] = [];

function getExtensionVersion(): string {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return 'unknown';
  }
}

export function reportExtractionFailure(
  platform: Platform,
  url: string,
  details: string,
): void {
  const event: TelemetryEvent = {
    type: 'extraction_failure',
    platform,
    url,
    details,
    timestamp: new Date().toISOString(),
    extensionVersion: getExtensionVersion(),
  };

  queue.push(event);
  console.debug('[ShopLens] Telemetry queued:', event.type, platform);

  if (queue.length >= TELEMETRY_BATCH.MAX_SIZE) {
    void flushTelemetry();
  }
}

export async function flushTelemetry(): Promise<void> {
  if (queue.length === 0) {
    return;
  }

  const events = queue.splice(0, TELEMETRY_BATCH.MAX_SIZE);
  const batch: TelemetryBatch = { events };

  try {
    console.debug('[ShopLens] Flushing telemetry:', events.length, 'events');
    await postTelemetry(batch);
  } catch (err) {
    console.error('[ShopLens] Telemetry flush failed:', err);
    // Re-queue events on failure
    queue.unshift(...events);
  }
}
