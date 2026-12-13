import { ScanLine, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

export default function IdentificationPage({ status }) {
  const trees = status?.treeSummaries || [];
  const activeTree = status?.tree || '';
  const isReadyToScan = status?.stageCode === 'SCAN_TREE' || status?.stageCode === 'SHOW_RESULT';

  let scanStatusLabel = 'Waiting for ESP32';
  if (status?.esp32Connected) {
    if (status?.unknownTag) {
      scanStatusLabel = 'Unknown RFID tag rejected';
    } else if (status?.stageCode === 'SCAN_TREE') {
      scanStatusLabel = 'Ready — hold RFID tag near RC522 reader';
    } else if (status?.stageCode === 'SHOW_RESULT') {
      scanStatusLabel = 'Measurement complete — ready for next RFID tag';
    } else {
      scanStatusLabel = `Measurement in progress for ${activeTree}`;
    }
  }

  return (
    <div>
      {status?.unknownTag ? (
        <div className="banner warning">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <div>
              <strong>Unknown RFID Tag Detected:</strong> Card UID{' '}
              <code>{status.lastUid || 'N/A'}</code> is not registered in the firmware.
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid-2">
        <div className="panel">
          <h3>
            <ScanLine size={18} /> RC522 RFID Reader Status
          </h3>

          <div className="stat-label">RFID Scanning Status</div>
          <div style={{ margin: '8px 0 16px' }}>
            <span className={`badge ${isReadyToScan ? 'ok' : 'neutral'}`}>{scanStatusLabel}</span>
          </div>

          <div className="stat-label">Active Tree ID</div>
          <div className="stat-value" style={{ fontSize: 28 }}>
            {activeTree || 'Waiting for RFID scan'}
          </div>

          <div className="notice-box" style={{ marginTop: 14 }}>
            {status?.message || 'Scan a registered RFID tree tag.'}
          </div>
        </div>

        <div className="panel">
          <h3>RC522 Hardware Details</h3>
          <p style={{ color: '#a8cab8', fontSize: 13.5, marginTop: 0 }}>
            The RC522 RFID reader communicates over SPI (SS: <code>GPIO 5</code>, RST:{' '}
            <code>GPIO 4</code>). Only the three registered rubber trees configured in firmware are
            accepted for measurement.
          </p>
          <div className="notice-box">
            Last Scanned UID: <code>{status?.lastUid || 'None yet'}</code>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Registered Rubber Trees &amp; Measurement Status</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tree ID</th>
                <th>RFID UID</th>
                <th>Measurement Status</th>
                <th>Recorded Readings</th>
                <th>Latest Reading</th>
              </tr>
            </thead>
            <tbody>
              {trees.map((t) => {
                const isSelected = activeTree === t.id;
                return (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.id}</strong>{' '}
                      {isSelected ? <span className="badge ok">Active</span> : null}
                    </td>
                    <td>
                      <code>{t.uid}</code>
                    </td>
                    <td>
                      {t.monitored ? (
                        <span className="badge ok">
                          <CheckCircle2 size={13} /> Monitored
                        </span>
                      ) : (
                        <span className="badge neutral">
                          <Clock size={13} /> Pending
                        </span>
                      )}
                    </td>
                    <td>{t.readingCount}</td>
                    <td>
                      {t.latestReading ? (
                        `${Number(t.latestReading.weight).toFixed(1)} g | ${t.latestReading.moisture}% (${t.latestReading.status})`
                      ) : (
                        <span style={{ color: '#7aa58f' }}>No readings yet</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
