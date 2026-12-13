import { Droplets, ArrowRight } from 'lucide-react';
import StatCard from '../components/StatCard';

export default function SoilMoisturePage({ status, onAction, actionBusy }) {
  const connected = Boolean(status?.esp32Connected);
  const moisture = Math.min(100, Math.max(0, Number(status?.moisture ?? 0)));
  const soilStatus = status?.soilStatus || 'Not measured';
  const canConfirmSoil = connected && status?.stageCode === 'WAIT_SOIL';

  const history = status?.history || [];
  const latestRecorded = history.length > 0 ? history[history.length - 1] : null;

  const badgeClass =
    soilStatus === 'WET' ? 'wet' : soilStatus === 'DRY' ? 'dry' : 'neutral';

  return (
    <div>
      <div className="cards-grid-3" style={{ marginBottom: 18 }}>
        <StatCard
          icon={Droplets}
          label="Selected Tree ID"
          value={status?.tree || '--'}
          hint="Active RFID tree"
          tone="green"
        />
        <StatCard
          icon={Droplets}
          label="Soil Moisture Percentage"
          value={moisture}
          unit="%"
          hint="Sensor pin: ESP32 GPIO 34"
          tone="cyan"
        />
        <StatCard
          icon={Droplets}
          label="Latest Recorded Moisture"
          value={latestRecorded ? latestRecorded.moisture : 0}
          unit="%"
          hint={
            latestRecorded
              ? `${latestRecorded.id} — ${latestRecorded.status} (${latestRecorded.time})`
              : 'No saved reading yet'
          }
          tone="teal"
        />
      </div>

      <div className="panel">
        <h3>
          <Droplets size={18} /> Soil Condition &amp; Moisture Level
        </h3>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="stat-label">Soil Condition Classification</div>
            <div style={{ marginTop: 8 }}>
              <span className={`badge ${badgeClass}`} style={{ fontSize: 14, padding: '6px 14px' }}>
                {soilStatus}
              </span>
            </div>
          </div>

          <div style={{ fontSize: 13, color: '#a8cab8' }}>
            Threshold rule: <strong>&lt; 40% = DRY</strong> | <strong>&ge; 40% = WET</strong>
          </div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#7aa58f' }}>
            <span>0% (DRY: {status?.calibration?.soilDryRaw ?? 2559})</span>
            <span>40% Threshold</span>
            <span>100% (WET: {status?.calibration?.soilWetRaw ?? 1300})</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${moisture}%` }} />
            <div className="threshold-marker" title="40% DRY/WET threshold" />
          </div>
        </div>

        <div className="notice-box" style={{ marginTop: 14 }}>
          {status?.message || 'Insert the soil moisture sensor probe and press Confirm / Continue.'}
        </div>

        <div style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn primary"
            disabled={!canConfirmSoil || actionBusy}
            onClick={() => onAction('confirm')}
          >
            Confirm Soil Measurement <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
