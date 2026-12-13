# Arduino ESP32 Firmware (`rubber_tree_monitoring.ino`)

## Overview
This firmware runs on an **ESP32 Development Board** and preserves the complete hardware measurement workflow for tree-wise rubber latex and soil moisture monitoring:

1. **Stage 1 (`SCAN_TREE`)**: Reads an RFID tag via RC522 and maps registered UIDs (`6BB72C1F` → `TREE-001`, `632A47A3` → `TREE-002`, `A3B14AA3` → `TREE-003`). Unknown tags are rejected with an OLED + API warning.
2. **Stage 2 (`WAIT_LATEX`)**: Displays the selected tree ID and waits for dashboard **Confirm / Continue** before reading the HX711 load cell (`calibrationFactor = 710.63`).
3. **Stage 3 (`WAIT_SOIL`)**: Displays recorded latex weight in grams and waits for dashboard **Confirm / Continue** before sampling the soil moisture sensor on `GPIO 34` (20 readings, 50 ms delay, `DRY_VALUE = 2559`, `WET_VALUE = 1300`, `< 40% = DRY`, `>= 40% = WET`).
4. **Stage 4 (`SHOW_RESULT`)**: Saves the measurement to the 30-entry RAM circular buffer, displays the final summary on the SSD1306 OLED, and allows scanning the next registered tree.

## Required Arduino Libraries
Install these libraries in Arduino IDE (**Sketch → Include Library → Manage Libraries...**):
- `MFRC522`
- `Adafruit GFX Library`
- `Adafruit SSD1306`
- `HX711` (by Bogdan Necula)
- Built-in ESP32 core libraries: `WiFi.h`, `WebServer.h`, `Wire.h`, `SPI.h`

## Pin Configuration
| Component | ESP32 Pin |
|---|---|
| OLED SDA | GPIO 21 |
| OLED SCL | GPIO 22 |
| RFID SS (SDA) | GPIO 5 |
| RFID RST | GPIO 4 |
| HX711 DT | GPIO 13 |
| HX711 SCK | GPIO 14 |
| Soil Moisture Sensor (AO) | GPIO 34 |

## Wi-Fi Configuration (Safe for GitHub)
1. Copy `arduino/secrets.h.example` to `arduino/secrets.h`.
2. Update `SECRET_WIFI_SSID` and `SECRET_WIFI_PASSWORD` with your local Wi-Fi credentials.
3. `arduino/secrets.h` is ignored by `.gitignore` so credentials are never committed.

## Upload Instructions
1. Open `arduino/rubber_tree_monitoring.ino` in Arduino IDE.
2. Select your ESP32 board (e.g., **ESP32 Dev Module**) and COM port.
3. Upload the sketch and open Serial Monitor at **115200 baud** to view the ESP32's local IP address.
4. Set that IP address in `backend/.env` (`ESP32_BASE_URL=http://<ESP32_IP>`) or in the dashboard's **ESP32 Connection** settings.
