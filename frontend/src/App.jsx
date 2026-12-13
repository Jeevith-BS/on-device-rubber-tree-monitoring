import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import Topbar from './components/Topbar';
import ErrorBanner from './components/ErrorBanner';
import ConnectionModal from './components/ConnectionModal';
import OverviewPage from './pages/OverviewPage';
import IdentificationPage from './pages/IdentificationPage';
import LatexWeightPage from './pages/LatexWeightPage';
import SoilMoisturePage from './pages/SoilMoisturePage';
import HistoryPage from './pages/HistoryPage';
import AnalysisPage from './pages/AnalysisPage';
import AboutPage from './pages/AboutPage';
import {
  fetchTelemetryStatus,
  triggerEsp32Action,
  updateEsp32Config
} from './services/api';

const PAGE_DESCRIPTIONS = {
  overview: 'Real-time telemetry, measurement stage, and plantation summary metrics',
  identification: 'RC522 RFID tree identification and registered tag status',
  latex: 'HX711 load cell weight monitoring and scale tare controls',
  soil: 'GPIO 34 soil moisture level and DRY / WET condition analysis',
  history: 'Chronological tree-wise measurement records from ESP32 memory',
  analysis: 'Interactive charts built from real backend and ESP32 sensor readings',
  about: 'System overview, hardware components, and ESP32 pin mapping'
};

const INITIAL_STATUS = {
  esp32Connected: false,
  connectionStatus: 'OFFLINE',
  error: 'Connecting to backend...',
  esp32Url: '',
  ip: '',
  tree: '',
  weight: 0,
  moisture: 0,
  soilStatus: 'Not measured',
  message: 'Waiting for backend response...',
  stage: 'Connecting...',
  stageCode: 'SCAN_TREE',
  avgWeight: 0,
  avgMoisture: 0,
  totalTrees: 3,
  monitored: 0,
  unknownTag: false,
  lastUid: '',
  historyCapacity: 30,
  history: [],
  treeSummaries: [
    { id: 'TREE-001', uid: '6BB72C1F', monitored: false, readingCount: 0, latestReading: null, avgWeight: 0, avgMoisture: 0 },
    { id: 'TREE-002', uid: '632A47A3', monitored: false, readingCount: 0, latestReading: null, avgWeight: 0, avgMoisture: 0 },
    { id: 'TREE-003', uid: 'A3B14AA3', monitored: false, readingCount: 0, latestReading: null, avgWeight: 0, avgMoisture: 0 }
  ]
};

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const refreshStatus = useCallback(async (force = false) => {
    try {
      const data = await fetchTelemetryStatus(force);
      setStatus(data);
    } catch (err) {
      setStatus((prev) => ({
        ...prev,
        esp32Connected: false,
        connectionStatus: 'OFFLINE',
        error: `Backend unreachable: ${err.message}`
      }));
    }
  }, []);

  useEffect(() => {
    refreshStatus(true);
    const timer = setInterval(() => {
      refreshStatus(false);
    }, 2500);
    return () => clearInterval(timer);
  }, [refreshStatus]);

  async function handleAction(action) {
    setActionBusy(true);
    setActionError('');
    try {
      const result = await triggerEsp32Action(action);
      if (result?.status) {
        setStatus(result.status);
      } else {
        await refreshStatus(true);
      }
      if (result && result.ok === false && result.message) {
        setActionError(result.message);
      }
    } catch (err) {
      setActionError(err.message);
      await refreshStatus(true);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSaveEsp32Url(url) {
    const result = await updateEsp32Config(url);
    if (result?.status) {
      setStatus(result.status);
    } else {
      await refreshStatus(true);
    }
  }

  const navMeta = NAV_ITEMS.find((item) => item.id === activePage) || NAV_ITEMS[0];

  function renderPage() {
    switch (activePage) {
      case 'overview':
        return <OverviewPage status={status} onAction={handleAction} actionBusy={actionBusy} />;
      case 'identification':
        return <IdentificationPage status={status} />;
      case 'latex':
        return <LatexWeightPage status={status} onAction={handleAction} actionBusy={actionBusy} />;
      case 'soil':
        return <SoilMoisturePage status={status} onAction={handleAction} actionBusy={actionBusy} />;
      case 'history':
        return <HistoryPage status={status} />;
      case 'analysis':
        return <AnalysisPage status={status} />;
      case 'about':
        return <AboutPage />;
      default:
        return <OverviewPage status={status} onAction={handleAction} actionBusy={actionBusy} />;
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        status={status}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <Topbar
          status={status}
          onToggleMenu={() => setMobileMenuOpen((v) => !v)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="content">
          <div className="page-header">
            <div>
              <h2>{navMeta.label}</h2>
              <p>{PAGE_DESCRIPTIONS[activePage]}</p>
            </div>

            <div className="header-actions">
              <button
                type="button"
                className="btn"
                onClick={() => refreshStatus(true)}
              >
                <RefreshCw size={15} /> Refresh Now
              </button>
            </div>
          </div>

          <ErrorBanner
            status={status}
            actionError={actionError}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          {renderPage()}
        </main>
      </div>

      <ConnectionModal
        isOpen={settingsOpen}
        currentUrl={status?.esp32Url || ''}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveEsp32Url}
      />
    </div>
  );
}
