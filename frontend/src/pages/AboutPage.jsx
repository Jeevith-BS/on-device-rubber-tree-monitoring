import { Cpu, Layers, Sprout } from 'lucide-react';

const HARDWARE_LIST = [
  'ESP32 Development Board',
  'RC522 RFID Reader',
  'RFID Tags',
  'HX711 Load Cell Amplifier',
  'Load Cell',
  'Soil Moisture Sensor',
  'SSD1306 OLED Display'
];

const PIN_MAP = [
  { component: 'OLED SDA', pin: 'GPIO 21' },
  { component: 'OLED SCL', pin: 'GPIO 22' },
  { component: 'RFID SS', pin: 'GPIO 5' },
  { component: 'RFID RST', pin: 'GPIO 4' },
  { component: 'HX711 DT', pin: 'GPIO 13' },
  { component: 'HX711 SCK', pin: 'GPIO 14' },
  { component: 'Soil Moisture Sensor', pin: 'GPIO 34' }
];

export default function AboutPage() {
  return (
    <div>
      <div className="panel">
        <h3>
          <Sprout size={18} /> On-Device Rubber Assistant for Tree-Wise Latex Monitoring
        </h3>
        <p style={{ color: '#e2f2e8', fontSize: 15, marginTop: 0 }}>
          This IoT-based system helps monitor individual rubber trees by identifying each tree
          using RFID technology, measuring collected latex weight using a load cell, and monitoring
          soil moisture using a soil moisture sensor. The ESP32 processes sensor data and displays
          the results on an OLED display and a Wi-Fi-based web dashboard.
        </p>
      </div>

      <div className="grid-2">
        <div className="panel">
          <h3>
            <Cpu size={18} /> Hardware Components
          </h3>
          <ul style={{ margin: 0, paddingLeft: 20, color: '#bfe8d1', lineHeight: 1.9 }}>
            {HARDWARE_LIST.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h3>
            <Layers size={18} /> ESP32 Pin Configuration
          </h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Component</th>
                  <th>ESP32 Pin</th>
                </tr>
              </thead>
              <tbody>
                {PIN_MAP.map((row) => (
                  <tr key={row.component}>
                    <td>{row.component}</td>
                    <td>
                      <code>{row.pin}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Firmware Calibration &amp; Storage Notes</h3>
        <ul style={{ margin: 0, paddingLeft: 20, color: '#a8cab8', lineHeight: 1.9, fontSize: 13.5 }}>
          <li>
            <strong>Registered Trees:</strong> <code>TREE-001</code> (6BB72C1F),{' '}
            <code>TREE-002</code> (632A47A3), <code>TREE-003</code> (A3B14AA3)
          </li>
          <li>
            <strong>HX711 Calibration Factor:</strong> <code>710.63</code>
          </li>
          <li>
            <strong>Soil Sensor Calibration:</strong> Dry = <code>2559</code>, Wet ={' '}
            <code>1300</code>, 20 samples @ 50 ms, DRY &lt; 40% / WET &ge; 40%
          </li>
          <li>
            <strong>Storage:</strong> Temporary 30-reading circular buffer in ESP32 RAM (no
            persistent database attached).
          </li>
        </ul>
      </div>
    </div>
  );
}
