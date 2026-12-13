import { useState } from 'react';
import { History, Database } from 'lucide-react';

export default function HistoryPage({ status }) {
  const [selectedTree, setSelectedTree] = useState('ALL');
  const history = status?.history || [];
  const treeSummaries = status?.treeSummaries || [];

  // Latest readings first
  const reversed = history.slice().reverse();
  const filtered =
    selectedTree === 'ALL'
      ? reversed
      : reversed.filter((entry) => entry.id === selectedTree);

  return (
    <div>
      <div className="cards-grid-3" style={{ marginBottom: 18 }}>
        {treeSummaries.map((tree) => (
          <div key={tree.id} className="panel" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16, color: '#eef8f1' }}>{tree.id}</strong>
              <span className={`badge ${tree.monitored ? 'ok' : 'neutral'}`}>
                {tree.readingCount} reading{tree.readingCount === 1 ? '' : 's'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: '#a8cab8', marginTop: 10 }}>
              {tree.latestReading ? (
                <>
                  <div>
                    Latest: <strong>{Number(tree.latestReading.weight).toFixed(1)} g</strong> |{' '}
                    <strong>{tree.latestReading.moisture}%</strong> ({tree.latestReading.status})
                  </div>
                  <div style={{ color: '#7aa58f', marginTop: 4 }}>
                    Avg: {Number(tree.avgWeight).toFixed(1)} g | {tree.avgMoisture}%
                  </div>
                </>
              ) : (
                <span style={{ color: '#7aa58f' }}>No recorded readings yet.</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 14
          }}
        >
          <h3 style={{ margin: 0 }}>
            <History size={18} /> Tree-Wise Measurement History
          </h3>

          <span className="badge neutral">
            <Database size={13} /> {history.length} / {status?.historyCapacity ?? 30} ESP32 RAM slots
          </span>
        </div>

        <div className="filter-tabs">
          {['ALL', 'TREE-001', 'TREE-002', 'TREE-003'].map((id) => (
            <button
              key={id}
              type="button"
              className={`tab-btn ${selectedTree === id ? 'active' : ''}`}
              onClick={() => setSelectedTree(id)}
            >
              {id === 'ALL' ? 'All Trees' : id}
            </button>
          ))}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tree ID</th>
                <th>Latex Weight (g)</th>
                <th>Soil Moisture (%)</th>
                <th>Soil Status</th>
                <th>Measurement Time</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: '#7aa58f', textAlign: 'center', padding: 28 }}>
                    No measurements recorded yet{selectedTree !== 'ALL' ? ` for ${selectedTree}` : ''}.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr key={`${row.id}-${row.time}-${idx}`}>
                    <td>
                      <strong>{row.id}</strong>
                    </td>
                    <td>{Number(row.weight).toFixed(1)} g</td>
                    <td>{row.moisture}%</td>
                    <td>
                      <span className={`badge ${row.status === 'WET' ? 'wet' : 'dry'}`}>
                        {row.status}
                      </span>
                    </td>
                    <td>{row.time}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p style={{ fontSize: 12, color: '#7aa58f', marginTop: 14, marginBottom: 0 }}>
          Note: Readings are stored in the ESP32&apos;s temporary 30-entry circular RAM buffer (newest shown first) and clear if the ESP32 restarts.
        </p>
      </div>
    </div>
  );
}
