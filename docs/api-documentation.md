# API Documentation

Both the ESP32 firmware (`:80`) and the Node.js Express backend (`:5000`) use compatible REST endpoints so the React dashboard receives real hardware telemetry and never fabricates connection states.

---

## 1. `GET /api/status`

Returns current system telemetry, connection status, calculated averages, and the ESP32 circular history array.

### Example Response (ESP32 Online)
```json
{
  "esp32Connected": true,
  "connectionStatus": "ONLINE",
  "stale": false,
  "error": null,
  "esp32Url": "http://192.168.1.50",
  "lastUpdated": "2026-12-13T17:15:00.000Z",
  "ip": "192.168.1.50",
  "tree": "TREE-001",
  "weight": 142.5,
  "moisture": 58,
  "soilStatus": "WET",
  "message": "Measurement complete. Scan the next registered tree.",
  "stage": "Measurement complete",
  "stageCode": "SHOW_RESULT",
  "avgWeight": 142.5,
  "avgMoisture": 58,
  "totalTrees": 3,
  "monitored": 1,
  "unknownTag": false,
  "lastUid": "6BB72C1F",
  "historyCount": 1,
  "historyCapacity": 30,
  "history": [
    {
      "id": "TREE-001",
      "weight": 142.5,
      "moisture": 58,
      "status": "WET",
      "time": "125 s"
    }
  ],
  "storage": {
    "type": "esp32-ram-circular-buffer",
    "persistent": false,
    "capacity": 30
  }
}
```

### Example Response (ESP32 Offline)
```json
{
  "esp32Connected": false,
  "connectionStatus": "OFFLINE",
  "error": "Cannot reach ESP32 at http://192.168.1.50 (ECONNREFUSED). Check Wi-Fi and ESP32 power."
}
```

---

## 2. `GET /api/action?action=confirm`

Advances the ESP32 state machine:
- When `stageCode` is `WAIT_LATEX`: triggers `measureLatex()` and transitions to `WAIT_SOIL`.
- When `stageCode` is `WAIT_SOIL`: triggers `measureSoil()`, saves the reading to `historyData[30]`, updates OLED, and transitions to `SHOW_RESULT`.

### Example Response
```json
{
  "ok": true,
  "action": "confirm",
  "stageCode": "WAIT_SOIL",
  "message": "Latex weight recorded. Insert soil probe and press Confirm."
}
```

---

## 3. `GET /api/action?action=tare`

Zeros the HX711 scale (`scale.tare(10)`). Returns `503` if the HX711 or ESP32 is not ready/reachable.

### Example Response
```json
{
  "ok": true,
  "action": "tare",
  "stageCode": "WAIT_LATEX",
  "message": "Scale zeroed (tare complete)."
}
```

---

## 4. Additional Backend Endpoints

- `GET /api/trees` — Returns the 3 registered trees (`TREE-001`, `TREE-002`, `TREE-003`), their RFID UIDs, and per-tree aggregates computed from ESP32 history.
- `GET /api/config` — Returns the currently configured ESP32 base URL and connection flag.
- `POST /api/config` — Updates the ESP32 target URL at runtime (`{ "esp32Url": "http://192.168.1.50" }`).
- `GET /api/health` — Returns backend health and current ESP32 reachability.
