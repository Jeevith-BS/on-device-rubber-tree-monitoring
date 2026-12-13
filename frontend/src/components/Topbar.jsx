import { Menu, Settings, Trees } from 'lucide-react';

export default function Topbar({ status, onToggleMenu, onOpenSettings }) {
  const connected = Boolean(status?.esp32Connected);
  const activeTree = status?.tree ? status.tree : '--';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="menu-toggle"
          onClick={onToggleMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1>ON-DEVICE RUBBER ASSISTANT</h1>
          <div className="topbar-sub">Tree-Wise Latex Weight &amp; Soil Moisture Monitoring</div>
        </div>
      </div>

      <div className="topbar-pills">
        <span className={`pill ${connected ? 'online' : 'offline'}`}>
          <span className={`dot ${connected ? 'pulse' : ''}`} />
          {connected ? 'ESP32 Online' : 'ESP32 Offline'}
        </span>

        <span className="pill">
          <Trees size={14} />
          Active: {activeTree}
        </span>

        <button
          type="button"
          className="pill pill-btn"
          onClick={onOpenSettings}
          title="Configure ESP32 IP Address"
        >
          <Settings size={14} />
          ESP32 Setup
        </button>
      </div>
    </header>
  );
}
