import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { BarChart3, Scale, Droplets } from 'lucide-react';
import StatCard from '../components/StatCard';

const TOOLTIP_STYLE = {
  backgroundColor: '#0e2419',
  border: '1px solid #2e5f46',
  borderRadius: '10px',
  color: '#eef8f1',
  fontSize: '12.5px'
};

export default function AnalysisPage({ status }) {
  const history = status?.history || [];
  const treeSummaries = status?.treeSummaries || [];

  const treeChartData = treeSummaries.map((t) => ({
    treeId: t.id,
    avgWeight: Number(t.avgWeight || 0),
    latestWeight: t.latestReading ? Number(t.latestReading.weight) : 0,
    avgMoisture: Number(t.avgMoisture || 0),
    latestMoisture: t.latestReading ? Number(t.latestReading.moisture) : 0
  }));

  const timelineData = history.map((item, idx) => ({
    index: `#${idx + 1} (${item.id})`,
    treeId: item.id,
    weight: Number(item.weight),
    moisture: Number(item.moisture),
    time: item.time
  }));

  const hasData = history.length > 0;

  return (
    <div>
      <div className="grid-2" style={{ marginBottom: 18 }}>
        <StatCard
          icon={Scale}
          label="Overall Average Latex Weight"
          value={Number(status?.avgWeight ?? 0).toFixed(1)}
          unit="g"
          hint={`Calculated from ${history.length} saved reading(s)`}
          tone="amber"
        />
        <StatCard
          icon={Droplets}
          label="Overall Average Soil Moisture"
          value={status?.avgMoisture ?? 0}
          unit="%"
          hint="DRY < 40% | WET >= 40%"
          tone="cyan"
        />
      </div>

      {!hasData ? (
        <div className="panel">
          <h3>
            <BarChart3 size={18} /> Live Graphical Analysis
          </h3>
          <div className="empty-chart">
            No real sensor readings have been saved by the ESP32 yet. Complete at least one
            measurement cycle (RFID Scan &rarr; Latex Confirm &rarr; Soil Confirm) to view
            tree-wise charts and historical comparisons.
          </div>
        </div>
      ) : (
        <>
          <div className="grid-2">
            <div className="panel">
              <h3>Tree-Wise Latex Weight (g)</h3>
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={treeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#214432" />
                    <XAxis dataKey="treeId" stroke="#9be0bd" fontSize={12} />
                    <YAxis stroke="#9be0bd" fontSize={12} unit=" g" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar dataKey="latestWeight" name="Latest Weight (g)" fill="#45b889" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="avgWeight" name="Average Weight (g)" fill="#f2ad24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="panel">
              <h3>Tree-Wise Soil Moisture (%)</h3>
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={treeChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#214432" />
                    <XAxis dataKey="treeId" stroke="#9be0bd" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#9be0bd" fontSize={12} unit="%" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <ReferenceLine
                      y={40}
                      stroke="#f2ad24"
                      strokeDasharray="4 4"
                      label={{ value: '40% WET threshold', fill: '#ffd67a', fontSize: 11 }}
                    />
                    <Bar dataKey="latestMoisture" name="Latest Moisture (%)" fill="#27a9df" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="avgMoisture" name="Average Moisture (%)" fill="#00a995" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="panel">
            <h3>Historical Measurement Comparisons ({history.length} Recorded Readings)</h3>
            <div style={{ width: '100%', height: 320 }}>
              <ResponsiveContainer>
                <LineChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#214432" />
                  <XAxis dataKey="index" stroke="#9be0bd" fontSize={11} />
                  <YAxis yAxisId="left" stroke="#f2ad24" fontSize={12} unit=" g" />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} stroke="#27a9df" fontSize={12} unit="%" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="weight"
                    name="Latex Weight (g)"
                    stroke="#f2ad24"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="moisture"
                    name="Soil Moisture (%)"
                    stroke="#27a9df"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
