import { Scale, ArrowRight, RotateCcw } from 'lucide-react';
import StatCard from '../components/StatCard';

export default function LatexWeightPage({ status, onAction, actionBusy }) {
  const connected = Boolean(status?.esp32Connected);
  const canConfirm =
    connected && (status?.stageCode === 'WAIT_LATEX' || status?.stageCode === 'WAIT_SOIL');

  const history = status?.history || [];
  const latestRecorded = history.length > 0 ? history[history.length - 1] : null;

  return (
    <div>
      <div className="cards-grid-3" style={{ marginBottom: 18 }}>
        <StatCard
          icon={Scale}
          label="Selected Tree ID"
          value={status?.tree || '--'}
          hint="Identified via RC522 RFID"
          tone="green"
        />
        <StatCard
          icon={Scale}
          label="Current Latex Weight"
          value={Number(status?.weight ?? 0).toFixed(1)}
          unit="g"
          hint={`Calibration factor: ${status?.calibration?.hx711Factor ?? 710.63}`}
          tone="amber"
        />
        <StatCard
          icon={Scale}
          label="Latest Recorded Weight"
          value={latestRecorded ? Number(latestRecorded.weight).toFixed(1) : '0.0'}
          unit="g"
          hint={
            latestRecorded
              ? `${latestRecorded.id} at ${latestRecorded.time}`
              : 'No saved reading yet'
          }
          tone="teal"
        />
      </div>

      <div className="panel">
        <h3>
          <Scale size={18} /> HX711 Load Cell Measurement Control
        </h3>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div>
            <div className="stat-label">Measurement Status</div>
            <div className="stat-value" style={{ fontSize: 20 }}>
              {status?.stage || 'Scan RFID tag'}
            </div>
            <div className="notice-box" style={{ marginTop: 12 }}>
              {status?.message || 'Scan a registered RFID tree tag.'}
            </div>
          </div>

          <div>
            <p style={{ color: '#a8cab8', fontSize: 13.5, marginTop: 0 }}>
              Place the empty collection cup or latex sample on the HX711 load cell (DT:{' '}
              <code>GPIO 13</code>, SCK: <code>GPIO 14</code>). Use <strong>Zero / Tare Scale</strong>{' '}
              before weighing if needed, then press <strong>Confirm / Continue</strong> to capture
              a 10-sample average in grams.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
              <button
                type="button"
                className="btn primary"
                disabled={!canConfirm || actionBusy}
                onClick={() => onAction('confirm')}
              >
                Confirm / Continue <ArrowRight size={16} />
              </button>

              <button
                type="button"
                className="btn"
                disabled={!connected || actionBusy}
                onClick={() => onAction('tare')}
              >
                <RotateCcw size={16} /> Zero / Tare Scale
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
