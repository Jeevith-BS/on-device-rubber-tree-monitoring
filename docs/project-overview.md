# Project Overview — On-Device Rubber Assistant for Tree-Wise Latex Monitoring

## Purpose
Smallholder and plantation rubber tapping requires tracking latex yield and soil hydration per tree so farmers can identify productive trees, detect dry soil stress early, and keep consistent tapping logs.

## Core Capabilities
1. **RFID Tree Identification (`MFRC522`)**
   - Registered mappings in firmware:
     - `6BB72C1F` → `TREE-001`
     - `632A47A3` → `TREE-002`
     - `A3B14AA3` → `TREE-003`
   - Unregistered tags trigger an unknown-tag warning on the OLED, Serial Monitor, and dashboard.

2. **Latex Weight Measurement (`HX711` + Load Cell)**
   - Uses calibration factor `710.63`.
   - Averages 10 scale readings in grams and clamps negative noise to `0.0 g`.
   - Supports remote **Zero / Tare Scale** (`GET /api/action?action=tare`).

3. **Soil Moisture Monitoring (`GPIO 34`)**
   - Averages 20 analog samples spaced 50 ms apart.
   - Maps raw ADC values using `DRY_VALUE = 2559` and `WET_VALUE = 1300`, constrained to `0–100%`.
   - Classifies `< 40%` as `DRY` and `>= 40%` as `WET`.

4. **Dual Local Display**
   - **On-device OLED (`SSD1306` 128×64)** guides the operator in the field at every stage.
   - **Separated Web Stack (Node.js Backend + React Frontend)** polls live status every 2.5 seconds and displays overview KPIs, tree-wise history, and charts.

5. **Data Storage Scope**
   - The ESP32 stores up to **30 readings** in a circular RAM array (`historyData[30]`).
   - This memory is volatile (cleared on ESP32 power loss/reset). No external persistent database is enabled in this version.
