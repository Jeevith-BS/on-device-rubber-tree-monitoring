# On-Device Rubber Assistant for Tree-Wise Latex Monitoring

> **Recommended GitHub Repository Name:** `on-device-rubber-tree-monitoring`

An end-to-end IoT monitoring system for rubber plantations that combines an **ESP32 hardware node** (RFID tree identification, HX711 latex load cell, GPIO 34 soil moisture sensor, and SSD1306 OLED) with a **Node.js/Express backend** and a **responsive React web dashboard**.


## 1. Project Introduction
Monitoring latex yield and soil moisture tree by tree helps plantation operators track individual tree productivity, detect dry soil conditions early, and streamline field data collection. In this system, an ESP32 reads a tree's RFID tag, guides the operator through weighing collected latex and sampling soil moisture, displays live feedback on an onboard OLED screen, and streams real sensor telemetry over Wi-Fi to a dedicated web dashboard.

## 2. Project Objectives
- Identify registered rubber trees (`TREE-001`, `TREE-002`, `TREE-003`) reliably using RC522 RFID tags and reject unknown tags.
- Measure collected latex weight in grams using an HX711 amplifier and load cell with remote **Zero / Tare** support.
- Measure soil moisture percentage on ESP32 `GPIO 34` and classify soil as `DRY` (`< 40%`) or `WET` (`>= 40%`).
- Provide clear on-device guidance via an SSD1306 128×64 OLED display.
- Separate frontend, backend, and firmware cleanly while preserving real-time 2.5-second telemetry updates and honest ESP32 online/offline status reporting.

## 3. Hardware Components
- **ESP32 Development Board**
- **RC522 RFID Reader** + **RFID Tags**
- **HX711 Load Cell Amplifier** + **Load Cell**
- **Soil Moisture Sensor**
- **SSD1306 OLED Display (128×64, I2C)**

## 4. Pin Connection Details

| Component | ESP32 Pin |
|---|---|
| OLED SDA | `GPIO 21` |
| OLED SCL | `GPIO 22` |
| RFID SS | `GPIO 5` |
| RFID RST | `GPIO 4` |
| HX711 DT | `GPIO 13` |
| HX711 SCK | `GPIO 14` |
| Soil Moisture Sensor | `GPIO 34` |

*(RC522 SPI also uses default ESP32 VSPI pins: SCK `GPIO 18`, MOSI `GPIO 23`, MISO `GPIO 19`, powered at `3.3V`.)*

## 5. Software Technologies
- **Firmware:** Arduino C++ for ESP32 (`WiFi.h`, `WebServer.h`, `Wire.h`, `SPI.h`, `MFRC522.h`, `Adafruit_GFX.h`, `Adafruit_SSD1306.h`, `HX711.h`)
- **Backend:** Node.js, Express.js, CORS, `dotenv`
- **Frontend:** React.js (Vite), Recharts, Lucide Icons, custom responsive CSS (dark-green plantation theme)

## 6. System Architecture

```text
+-------------------------------------------------------+
| ESP32 Hardware Node (arduino/rubber_tree_monitoring)  |
|  - RC522 RFID (GPIO 5,4)   - HX711 Load Cell (13,14)  |
|  - Soil Sensor (GPIO 34)   - SSD1306 OLED (21,22)     |
|  - 30-entry RAM Circular History + HTTP WebServer :80 |
+---------------------------+---------------------------+
                            | HTTP / JSON over Local Wi-Fi
                            | (/api/status, /api/action)
                            v
+-------------------------------------------------------+
| Node.js + Express Backend (backend/server.js :5000)   |
|  - Polls real ESP32 state & tracks Online/Offline     |
|  - Computes per-tree summaries & proxies actions      |
+---------------------------+---------------------------+
                            | REST API (/api/*, 2.5s poll)
                            v
+-------------------------------------------------------+
| React Web Dashboard (frontend/ :5173)                 |
|  - Overview, Tree ID, Latex Weight, Soil Moisture,    |
|    Tree-Wise History, Graphical Analysis, About       |
+-------------------------------------------------------+
```

## 7. Measurement Workflow (4 Stages)
1. **Stage 1 (`SCAN_TREE`)**: Scan a registered RFID tag (`6BB72C1F` → `TREE-001`, `632A47A3` → `TREE-002`, `A3B14AA3` → `TREE-003`). Unknown tags trigger an alert.
2. **Stage 2 (`WAIT_LATEX`)**: Place the latex collection cup on the load cell and press **Confirm / Continue** on the dashboard.
3. **Stage 3 (`WAIT_SOIL`)**: ESP32 records the latex weight on OLED and dashboard. Insert the soil moisture probe and press **Confirm / Continue**.
4. **Stage 4 (`SHOW_RESULT`)**: ESP32 reads 20 soil samples (50 ms interval), classifies `DRY` (`< 40%`) or `WET` (`>= 40%`), saves the record into its 30-entry circular RAM buffer, displays final results on the OLED, and unlocks the next RFID scan.

> **Data Storage Note:** Measurements are currently stored in the ESP32's temporary 30-reading circular RAM buffer (`historyData[30]`) and reset if the ESP32 restarts.

## 8. API Documentation
Full endpoint payloads and examples are documented in [docs/api-documentation.md](docs/api-documentation.md):
- `GET /api/status` — Live telemetry, stage, averages, monitored count, ESP32 Online/Offline state, and history.
- `GET /api/action?action=confirm` — Confirms current measurement step (`WAIT_LATEX` or `WAIT_SOIL`).
- `GET /api/action?action=tare` — Zeros/tares the HX711 scale.
- `GET /api/trees` — Registered tree mappings and per-tree summary metrics.
- `GET /api/config` & `POST /api/config` — View or update the ESP32 IP URL at runtime.
- `GET /api/health` — Backend service and ESP32 connectivity check.

## 9. Installation & Running Instructions

### A. Flash the ESP32 Firmware
1. Open [arduino/rubber_tree_monitoring.ino](arduino/rubber_tree_monitoring.ino) in Arduino IDE.
2. Copy `arduino/secrets.h.example` to `arduino/secrets.h` and enter your Wi-Fi SSID and password (`secrets.h` is gitignored).
3. Install required libraries (`MFRC522`, `Adafruit GFX`, `Adafruit SSD1306`, `HX711`) and upload to your ESP32.
4. Open Serial Monitor (`115200` baud) and note the ESP32's local IP address.

### B. Configure & Start the Backend
```bash
cd backend
cp .env.example .env      # On Windows PowerShell: Copy-Item .env.example .env
# Edit .env and set ESP32_BASE_URL=http://<YOUR_ESP32_IP>
npm install
npm start
```
The backend runs on `http://localhost:5000` (and also serves the built dashboard if `frontend/dist` exists).

### C. Build or Start the React Frontend
```bash
cd frontend
npm install
npm run build   # Builds static bundle served at http://localhost:5000
npm run dev     # Or start Vite dev server at http://localhost:5173
```
Open `http://localhost:5000` (production build) or `http://localhost:5173` (dev server) in your browser. You can also update the ESP32 IP directly from the **ESP32 Setup** button in the dashboard top bar.

## 10. Screenshots
*(Add screenshots of your running dashboard and hardware setup here before final submission.)*

- `Overview Dashboard` — Live plantation KPIs, 4-stage workflow stepper, and ESP32 Online/Offline indicator.
- `Tree Identification & History` — RFID scan status, registered tree table, and chronological measurements.
- `Graphical Analysis` — Real-data Recharts comparisons for tree-wise latex weight and soil moisture.

## 11. Future Enhancements
- Add persistent database storage (e.g., SQLite / PostgreSQL / Firebase) so readings survive ESP32 reboots.
- Sync real wall-clock timestamps via NTP on the ESP32 instead of uptime seconds (`millis() / 1000`).
- Support dynamic RFID tag registration from the web dashboard.
- Export tree-wise harvest and soil reports as CSV/PDF.

