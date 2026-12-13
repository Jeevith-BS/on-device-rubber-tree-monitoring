import { FIRMWARE_CONSTANTS, REGISTERED_TREES } from '../config/esp32Config.js';

export const STORAGE_INFO = Object.freeze({
  type: 'esp32-ram-circular-buffer',
  persistent: false,
  capacity: FIRMWARE_CONSTANTS.historyCapacity,
  note: 'Readings are stored temporarily in ESP32 volatile RAM (up to 30 entries) and reset when the ESP32 restarts. No persistent database is configured.'
});

const STAGE_LABELS = {
  SCAN_TREE: 'Scan RFID tag',
  WAIT_LATEX: 'Place latex cup & Confirm',
  WAIT_SOIL: 'Insert soil probe & Confirm',
  SHOW_RESULT: 'Measurement complete'
};

/**
 * Computes per-tree statistics strictly from the real ESP32 history array.
 */
export function buildTreeSummaries(history = []) {
  return REGISTERED_TREES.map((tree) => {
    const entries = history.filter((item) => item.id === tree.id);
    const count = entries.length;
    const latest = count > 0 ? entries[count - 1] : null;
    const avgWeight =
      count > 0
        ? Number((entries.reduce((sum, item) => sum + Number(item.weight || 0), 0) / count).toFixed(1))
        : 0;
    const avgMoisture =
      count > 0
        ? Math.round(entries.reduce((sum, item) => sum + Number(item.moisture || 0), 0) / count)
        : 0;

    return {
      id: tree.id,
      uid: tree.uid,
      label: tree.label,
      monitored: count > 0,
      readingCount: count,
      latestReading: latest,
      avgWeight,
      avgMoisture
    };
  });
}

function normalizeHistoryEntry(entry) {
  return {
    id: String(entry?.id ?? ''),
    weight: Number(Number(entry?.weight ?? 0).toFixed(1)),
    moisture: Math.round(Number(entry?.moisture ?? 0)),
    status: String(entry?.status ?? 'Not measured'),
    time: String(entry?.time ?? '')
  };
}

/**
 * Normalizes a live JSON response from ESP32 GET /api/status.
 */
export function normalizeEsp32Payload(raw, esp32Url) {
  const history = Array.isArray(raw?.history) ? raw.history.map(normalizeHistoryEntry) : [];
  const treeSummaries = buildTreeSummaries(history);
  const monitoredFromHistory = treeSummaries.filter((t) => t.monitored).length;

  const avgWeight =
    raw?.avgWeight !== undefined
      ? Number(Number(raw.avgWeight).toFixed(1))
      : history.length > 0
        ? Number((history.reduce((s, r) => s + r.weight, 0) / history.length).toFixed(1))
        : 0;

  const avgMoisture =
    raw?.avgMoisture !== undefined
      ? Math.round(Number(raw.avgMoisture))
      : history.length > 0
        ? Math.round(history.reduce((s, r) => s + r.moisture, 0) / history.length)
        : 0;

  const stageCode = String(raw?.stageCode ?? 'SCAN_TREE');

  return {
    esp32Connected: true,
    connectionStatus: 'ONLINE',
    stale: false,
    error: null,
    esp32Url,
    lastUpdated: new Date().toISOString(),
    ip: String(raw?.ip ?? ''),
    tree: String(raw?.tree ?? ''),
    weight: Number(Number(raw?.weight ?? 0).toFixed(1)),
    moisture: Math.round(Number(raw?.moisture ?? 0)),
    soilStatus: String(raw?.soilStatus ?? 'Not measured'),
    message: String(raw?.message ?? 'Scan a registered RFID tree tag.'),
    stage: String(raw?.stage ?? STAGE_LABELS[stageCode] ?? 'Scan RFID tag'),
    stageCode,
    avgWeight,
    avgMoisture,
    totalTrees: REGISTERED_TREES.length,
    monitored: raw?.monitored !== undefined ? Number(raw.monitored) : monitoredFromHistory,
    unknownTag: Boolean(raw?.unknownTag || raw?.tree === 'UNKNOWN TREE'),
    lastUid: String(raw?.lastUid ?? ''),
    historyCount: raw?.historyCount !== undefined ? Number(raw.historyCount) : history.length,
    historyCapacity: FIRMWARE_CONSTANTS.historyCapacity,
    history,
    treeSummaries,
    registeredTrees: REGISTERED_TREES,
    calibration: FIRMWARE_CONSTANTS,
    storage: STORAGE_INFO
  };
}

/**
 * Builds an honest offline response when the ESP32 cannot be reached.
 * Never fabricates an online status or fake live sensor readings.
 */
export function buildOfflinePayload({ esp32Url, errorMessage, lastSnapshot, lastSeenAt }) {
  const history = lastSnapshot?.history ?? [];

  return {
    esp32Connected: false,
    connectionStatus: 'OFFLINE',
    stale: Boolean(lastSnapshot),
    error: errorMessage,
    esp32Url,
    lastUpdated: lastSeenAt,
    ip: lastSnapshot?.ip ?? '',
    tree: lastSnapshot?.tree ?? '',
    weight: lastSnapshot?.weight ?? 0,
    moisture: lastSnapshot?.moisture ?? 0,
    soilStatus: lastSnapshot?.soilStatus ?? 'Not measured',
    message: errorMessage,
    stage: lastSnapshot?.stage ?? 'ESP32 Offline',
    stageCode: lastSnapshot?.stageCode ?? 'OFFLINE',
    avgWeight: lastSnapshot?.avgWeight ?? 0,
    avgMoisture: lastSnapshot?.avgMoisture ?? 0,
    totalTrees: REGISTERED_TREES.length,
    monitored: lastSnapshot?.monitored ?? 0,
    unknownTag: false,
    lastUid: lastSnapshot?.lastUid ?? '',
    historyCount: lastSnapshot?.historyCount ?? history.length,
    historyCapacity: FIRMWARE_CONSTANTS.historyCapacity,
    history,
    treeSummaries: lastSnapshot?.treeSummaries ?? buildTreeSummaries([]),
    registeredTrees: REGISTERED_TREES,
    calibration: FIRMWARE_CONSTANTS,
    storage: STORAGE_INFO
  };
}
