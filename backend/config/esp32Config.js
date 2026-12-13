import dotenv from 'dotenv';

dotenv.config();

/**
 * Validates and normalizes an HTTP(S) URL for the ESP32 device.
 */
export function normalizeEsp32Url(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '';
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return '';
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  const parsed = new URL(withProtocol);

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('ESP32 URL must use http:// or https://');
  }

  return `${parsed.protocol}//${parsed.host}`;
}

// Registered RFID UID -> Tree ID mappings matching arduino/rubber_tree_monitoring.ino
export const REGISTERED_TREES = Object.freeze([
  { id: 'TREE-001', uid: '6BB72C1F', label: 'Tree 001' },
  { id: 'TREE-002', uid: '632A47A3', label: 'Tree 002' },
  { id: 'TREE-003', uid: 'A3B14AA3', label: 'Tree 003' }
]);

// Hardware calibration constants preserved from the Arduino firmware
export const FIRMWARE_CONSTANTS = Object.freeze({
  hx711CalibrationFactor: 710.63,
  soilDryRaw: 2559,
  soilWetRaw: 1300,
  soilSamples: 20,
  soilSampleDelayMs: 50,
  soilWetThresholdPercent: 40,
  historyCapacity: 30,
  pollIntervalMs: 2500
});

export function createConfig(overrides = {}) {
  const initialUrl = overrides.esp32BaseUrl ?? process.env.ESP32_BASE_URL ?? '';
  let normalizedUrl = '';
  try {
    normalizedUrl = normalizeEsp32Url(initialUrl);
  } catch {
    normalizedUrl = '';
  }

  return {
    port: Number(overrides.port ?? process.env.PORT ?? 5000),
    esp32BaseUrl: normalizedUrl,
    timeoutMs: Number(overrides.timeoutMs ?? process.env.ESP32_TIMEOUT_MS ?? 2200),
    corsOrigin: overrides.corsOrigin ?? process.env.CORS_ORIGIN ?? '*'
  };
}
