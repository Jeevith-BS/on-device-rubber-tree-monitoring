import {
  LayoutDashboard,
  ScanLine,
  Scale,
  Droplets,
  History,
  BarChart3,
  Info,
  Sprout,
  Wifi,
  WifiOff
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'identification', label: 'Tree Identification', icon: ScanLine },
  { id: 'latex', label: 'Latex Weight Monitoring', icon: Scale },
  { id: 'soil', label: 'Soil Moisture Monitoring', icon: Droplets },
  { id: 'history', label: 'Tree-Wise History', icon: History },
  { id: 'analysis', label: 'Graphical Analysis', icon: BarChart3 },
  { id: 'about', label: 'About Project', icon: Info }
];

export default function Sidebar({ activePage, onSelectPage, status, mobileOpen, onCloseMobile }) {
  const connected = Boolean(status?.esp32Connected);

  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">
            <Sprout size={24} />
          </div>
          <div>
            <span className="brand-title">RUBBER ASSISTANT</span>
            <small className="brand-sub">IOT TREE MONITORING</small>
          </div>
        </div>

        <nav className="nav-list" aria-label="Dashboard sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${isActive ? 'active' : ''}`}
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-status">
          <div className="sidebar-status-row">
            {connected ? <Wifi size={16} color="#7ed5a8" /> : <WifiOff size={16} color="#ff9ea4" />}
            <span>{connected ? 'ESP32 Connected' : 'ESP32 Offline'}</span>
          </div>
          <small>
            {connected
              ? `IP: ${status.ip || status.esp32Url || 'Connected'}`
              : status?.esp32Url
                ? `Target: ${status.esp32Url}`
                : 'Target IP not configured'}
          </small>
        </div>
      </aside>
    </>
  );
}
