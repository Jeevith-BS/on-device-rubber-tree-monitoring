import { AlertTriangle, WifiOff } from 'lucide-react';

export default function ErrorBanner({ status, actionError, onOpenSettings }) {
  const showOffline = !status?.esp32Connected;
  const showUnknownTag = Boolean(status?.unknownTag);

  return (
    <>
      {showOffline ? (
        <div className="banner error" role="alert">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <WifiOff size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>ESP32 Disconnected</strong>
              <div>
                {status?.error || 'Unable to reach ESP32 over Wi-Fi. Sensor readings are paused.'}
              </div>
              {status?.stale ? (
                <small style={{ opacity: 0.85 }}>
                  Showing last cached snapshot from {new Date(status.lastUpdated).toLocaleTimeString()} (read-only).
                </small>
              ) : null}
            </div>
          </div>
          <button type="button" className="btn sm" onClick={onOpenSettings}>
            Configure IP
          </button>
        </div>
      ) : null}

      {showUnknownTag ? (
        <div className="banner warning" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <div>
              <strong>Unknown RFID Tag Warning:</strong> UID{' '}
              <code>{status.lastUid || 'Unknown'}</code> is not registered. Only TREE-001, TREE-002,
              and TREE-003 are authorized.
            </div>
          </div>
        </div>
      ) : null}

      {actionError ? (
        <div className="banner error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <span>{actionError}</span>
          </div>
        </div>
      ) : null}
    </>
  );
}
