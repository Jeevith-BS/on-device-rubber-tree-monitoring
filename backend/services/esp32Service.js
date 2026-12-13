import { normalizeEsp32Url } from '../config/esp32Config.js';
import { buildOfflinePayload, normalizeEsp32Payload } from '../models/telemetryModel.js';

const CACHE_TTL_MS = 600;

export function createEsp32Service(config) {
  let lastSnapshot = null;
  let lastSeenAt = null;
  let lastAttemptAt = 0;
  let lastPayload = null;
  let inFlightStatus = null;

  function formatFetchError(err) {
    if (!config.esp32BaseUrl) {
      return 'ESP32 URL is not configured. Set ESP32_BASE_URL in backend/.env or update it in Dashboard settings.';
    }
    const reason = err?.cause?.code || err?.name || err?.message || 'Unknown error';
    return `Cannot reach ESP32 at ${config.esp32BaseUrl} (${reason}). Check Wi-Fi and ESP32 power.`;
  }

  async function fetchLiveStatus() {
    if (!config.esp32BaseUrl) {
      const offline = buildOfflinePayload({
        esp32Url: '',
        errorMessage: formatFetchError(null),
        lastSnapshot,
        lastSeenAt
      });
      lastPayload = offline;
      return offline;
    }

    try {
      const response = await fetch(`${config.esp32BaseUrl}/api/status`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(config.timeoutMs)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const raw = await response.json();
      const normalized = normalizeEsp32Payload(raw, config.esp32BaseUrl);

      lastSnapshot = normalized;
      lastSeenAt = normalized.lastUpdated;
      lastAttemptAt = Date.now();
      lastPayload = normalized;

      return normalized;
    } catch (err) {
      lastAttemptAt = Date.now();
      const offline = buildOfflinePayload({
        esp32Url: config.esp32BaseUrl,
        errorMessage: formatFetchError(err),
        lastSnapshot,
        lastSeenAt
      });
      lastPayload = offline;
      return offline;
    }
  }

  async function getStatus(forceRefresh = false) {
    const age = Date.now() - lastAttemptAt;
    if (!forceRefresh && lastPayload && age < CACHE_TTL_MS) {
      return lastPayload;
    }

    if (!inFlightStatus) {
      inFlightStatus = fetchLiveStatus().finally(() => {
        inFlightStatus = null;
      });
    }

    return inFlightStatus;
  }

  async function sendAction(action) {
    const cleanAction = String(action || '').trim().toLowerCase();
    if (cleanAction !== 'confirm' && cleanAction !== 'tare') {
      const err = new Error('Unsupported action. Supported actions are: confirm, tare.');
      err.statusCode = 400;
      throw err;
    }

    if (!config.esp32BaseUrl) {
      const err = new Error('ESP32 URL is not configured.');
      err.statusCode = 503;
      throw err;
    }

    try {
      const url = `${config.esp32BaseUrl}/api/action?action=${encodeURIComponent(cleanAction)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(config.timeoutMs + 1500)
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok && response.status >= 500) {
        const err = new Error(body.message || `ESP32 returned HTTP ${response.status}`);
        err.statusCode = response.status;
        throw err;
      }

      // Immediately refresh snapshot after confirm/tare so callers receive fresh state
      const status = await getStatus(true);

      return {
        ok: body.ok !== false && response.ok,
        action: cleanAction,
        message: body.message || `Action '${cleanAction}' executed.`,
        stageCode: body.stageCode || status.stageCode,
        status
      };
    } catch (err) {
      if (err.statusCode) throw err;
      const offlineErr = new Error(formatFetchError(err));
      offlineErr.statusCode = 503;
      throw offlineErr;
    }
  }

  function getConfigSummary() {
    return {
      esp32Url: config.esp32BaseUrl,
      timeoutMs: config.timeoutMs,
      esp32Connected: Boolean(lastPayload?.esp32Connected),
      lastSeenAt
    };
  }

  function updateEsp32Url(newUrl) {
    const normalized = normalizeEsp32Url(newUrl);
    if (!normalized) {
      throw new Error('Please provide a valid ESP32 IP or URL (e.g. http://192.168.1.50).');
    }
    config.esp32BaseUrl = normalized;
    lastAttemptAt = 0;
    lastPayload = null;
    return getConfigSummary();
  }

  return {
    getStatus,
    sendAction,
    getConfigSummary,
    updateEsp32Url
  };
}
