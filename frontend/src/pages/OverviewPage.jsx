import {
  Trees,
  CheckCircle2,
  Scale,
  Droplets,
  Wifi,
  WifiOff,
  Activity,
  ArrowRight,
  Database
} from 'lucide-react';
import StatCard from '../components/StatCard';
import WorkflowStepper from '../components/WorkflowStepper';

export default function OverviewPage({ status, onAction, actionBusy }) {
  const connected = Boolean(status?.esp32Connected);
  const canConfirm =
    connected && (status?.stageCode === 'WAIT_LATEX' || status?.stageCode === 'WAIT_SOIL');

  return (
    <div>
      <div className="cards-grid">
        <StatCard
          icon={Trees}
          label="Total Registered Trees"
          value={status?.totalTrees ?? 3}
          hint="TREE-001, TREE-002, TREE-003"
          tone="green"
        />
        <StatCard
          icon={CheckCircle2}
          label="Total Trees Monitored"
          value={`${status?.monitored ?? 0} / ${status?.totalTrees ?? 3}`}
          hint="Trees with recorded readings"
          tone="teal"
        />
        <StatCard
          icon={Scale}
          label="Average Latex Weight"
          value={Number(status?.avgWeight ?? 0).toFixed(1)}
          unit="g"
          hint={`Latest: ${Number(status?.weight ?? 0).toFixed(1)} g`}
          tone="amber"
        />
        <StatCard
          icon={Droplets}
          label="Average Soil Moisture"
          value={status?.avgMoisture ?? 0}
          unit="%"
          hint={`Latest: ${status?.moisture ?? 0}% (${status?.soilStatus || 'Not measured'})`}
          tone="cyan"
        />
      </div>

      <WorkflowStepper stageCode={status?.stageCode} />

      <div className="grid-2">
        <div className="panel">
          <h3>
            <Activity size={18} /> Live Measurement State
          </h3>

          <div className="grid-2" style={{ gap: 14 }}>
            <div>
              <div className="stat-label">Selected / Active Tree ID</div>
              <div className="stat-value" style={{ fontSize: 22 }}>
                {status?.tree || 'Waiting for scan'}
              </div>
            </div>
            <div>
              <div className="stat-label">Current Measurement Stage</div>
              <div className="stat-value" style={{ fontSize: 18 }}>
                {status?.stage || 'Scan RFID tag'}
              </div>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 14, marginTop: 14 }}>
            <div>
              <div className="stat-label">Latest Latex Weight</div>
              <div className="stat-value" style={{ fontSize: 21 }}>
                {Number(status?.weight ?? 0).toFixed(1)} <small>g</small>
              </div>
            </div>
            <div>
              <div className="stat-label">Latest Soil Moisture</div>
              <div className="stat-value" style={{ fontSize: 21 }}>
                {status?.moisture ?? 0} <small>% ({status?.soilStatus || 'Not measured'})</small>
              </div>
            </div>
          </div>

          <div className="stat-label" style={{ marginTop: 16 }}>
            Latest System Message
          </div>
          <div className="notice-box" style={{ marginTop: 6 }}>
            {status?.message || 'Scan a registered RFID tree tag.'}
          </div>
        </div>

        <div className="panel">
          <h3>
            {connected ? <Wifi size={18} /> : <WifiOff size={18} />} ESP32 Control &amp; Connectivity
          </h3>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div className="stat-label">ESP32 Wi-Fi Status</div>
              <div style={{ marginTop: 6 }}>
                <span className={`badge ${connected ? 'ok' : 'dry'}`}>
                  {connected ? `Online (${status?.ip || 'Connected'})` : 'Offline'}
                </span>
              </div>
            </div>

            <div>
              <div className="stat-label">Auto-Refresh</div>
              <div style={{ marginTop: 6, fontSize: 13, color: '#a8cab8' }}>
                Every 2.5 seconds
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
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
              <Scale size={16} /> Zero / Tare Scale
            </button>
          </div>

          <p style={{ fontSize: 12.5, color: '#7aa58f', marginTop: 12 }}>
            Confirm / Continue advances from <strong>WAIT_LATEX</strong> (after placing the cup)
            and <strong>WAIT_SOIL</strong> (after inserting the soil probe).
          </p>

          <div className="banner info" style={{ marginTop: 14, marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <Database size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <small>
                <strong>Temporary ESP32 Memory:</strong>{' '}
                {status?.storage?.note ||
                  'History holds up to 30 readings in ESP32 volatile RAM and resets when rebooted.'}
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
