# Hardware Connections

## Bill of Materials
- ESP32 Development Board
- RC522 RFID Reader + RFID Tags
- HX711 Load Cell Amplifier + Load Cell
- Capacitive / Analog Soil Moisture Sensor
- SSD1306 128×64 I2C OLED Display
- Jumper wires & breadboard / enclosure

## ESP32 Pin Mapping

| Component | Module Pin | ESP32 Pin | Notes |
|---|---|---|---|
| **SSD1306 OLED** | SDA | `GPIO 21` | I2C Data (`0x3C`) |
| **SSD1306 OLED** | SCL | `GPIO 22` | I2C Clock |
| **RC522 RFID** | SDA / SS | `GPIO 5` | SPI Chip Select |
| **RC522 RFID** | RST | `GPIO 4` | SPI Reset |
| **RC522 RFID** | SCK / MOSI / MISO | `GPIO 18 / 23 / 19` | Default ESP32 VSPI pins |
| **RC522 RFID** | 3.3V / GND | `3.3V / GND` | **Do not connect RC522 to 5V** |
| **HX711 Amplifier** | DT (DOUT) | `GPIO 13` | Load cell data |
| **HX711 Amplifier** | SCK (PD_SCK) | `GPIO 14` | Load cell clock |
| **Soil Moisture Sensor** | AO (Analog Out) | `GPIO 34` | Input-only ADC1 pin |

## Calibration Constants (Preserved in Firmware)
- `calibrationFactor = 710.63`
- `DRY_VALUE = 2559`
- `WET_VALUE = 1300`
- `SOIL_SAMPLES = 20`, `SOIL_SAMPLE_DELAY_MS = 50`
- `SOIL_WET_THRESHOLD = 40` (`< 40%` = `DRY`, `>= 40%` = `WET`)
