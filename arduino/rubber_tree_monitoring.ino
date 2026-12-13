#include <WiFi.h>
#include <WebServer.h>
#include <Wire.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include "HX711.h"

// ---------------- WIFI SETTINGS ----------------
// Create arduino/secrets.h from arduino/secrets.h.example for local Wi-Fi credentials.
#if __has_include("secrets.h")
#include "secrets.h"
#else
#define SECRET_WIFI_SSID "YOUR_WIFI_SSID"
#define SECRET_WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
#endif

const char* WIFI_SSID = SECRET_WIFI_SSID;
const char* WIFI_PASSWORD = SECRET_WIFI_PASSWORD;

// ---------------- PIN CONFIGURATION ----------------
#define OLED_SDA 21
#define OLED_SCL 22
#define RFID_SS 5
#define RFID_RST 4
#define HX711_DT 13
#define HX711_SCK 14
#define SOIL_PIN 34

// ---------------- OBJECTS ----------------
Adafruit_SSD1306 display(128, 64, &Wire, -1);
MFRC522 rfid(RFID_SS, RFID_RST);
HX711 scale;
WebServer server(80);

// ---------------- CALIBRATION ----------------
float calibrationFactor = 710.63;
const int DRY_VALUE = 2559;
const int WET_VALUE = 1300;
const int SOIL_SAMPLES = 20;
const int SOIL_SAMPLE_DELAY_MS = 50;
const int SOIL_WET_THRESHOLD = 40;

// ---------------- VARIABLES ----------------
String treeID = "";
float latexWeight = 0.0;
int moisturePercent = 0;
String soilStatus = "Not measured";
String systemMessage = "Scan a registered RFID tree tag.";
String lastScannedUid = "";
bool unknownTagDetected = false;

enum Stage { SCAN_TREE, WAIT_LATEX, WAIT_SOIL, SHOW_RESULT };
Stage currentStage = SCAN_TREE;

// ---------------- HISTORY ----------------
// Temporary circular buffer in ESP32 RAM (stores up to 30 readings, resets on reboot).
struct Reading {
  String id;
  float weight;
  int moisture;
  String status;
  String timeText;
};

const int HISTORY_CAPACITY = 30;
Reading historyData[HISTORY_CAPACITY];
int historyCount = 0;
int historyNext = 0;

// ---------------- DASHBOARD HTML (LOCAL ESP32 FALLBACK) ----------------
const char DASHBOARD_HTML[] PROGMEM = R"HTML(
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rubber Plantation Assistant</title>

<style>
*{box-sizing:border-box}
body{margin:0;background:#071810;color:#eef8f1;font-family:Arial,sans-serif}
.sidebar{position:fixed;left:0;top:0;bottom:0;width:244px;background:linear-gradient(180deg,#e1f5e9,#70c69e);padding:20px 14px;color:white;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:12px;font-weight:bold;font-size:17px;margin:8px 4px 42px}
.logo{width:44px;height:44px;border-radius:12px;background:#48a982;display:grid;place-items:center;font-size:25px}
.brand small{display:block;color:#5dbb91;font-size:11px;letter-spacing:1px;margin-top:8px}
.nav button{width:100%;border:0;background:transparent;color:white;text-align:left;padding:14px 12px;margin:4px 0;border-radius:9px;font-size:14px;font-weight:bold;cursor:pointer}
.nav button.active,.nav button:hover{background:#419b77}
.connection{margin-top:auto;background:#418e70;padding:14px;border-radius:9px;font-size:12px;font-weight:bold}
.connection small{display:block;color:#b8e4ce;margin-top:8px}
.main{margin-left:244px;min-height:100vh}
.topbar{min-height:80px;background:#10271b;border-bottom:1px solid #214432;display:flex;align-items:center;justify-content:space-between;padding:14px 30px;gap:12px}
.topbar h3{color:#45b889;margin:0;font-size:19px}
.topbar small{color:#8fb8a4}
.topright{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.pill{padding:9px 14px;border-radius:22px;background:#163b2b;border:1px solid #28553d;color:#9be0bd;font-size:12px}
.offline{background:#ffe4e4;color:#d52c37;border-color:#ffb8bc}
.content{padding:30px 32px}
.heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:28px}
h2{color:#45b889;margin:0 0 8px;font-size:22px}
.sub{color:#8fb8a4;font-size:13px}
.actions{display:flex;gap:10px;flex-wrap:wrap}
.btn{border:0;border-radius:8px;padding:12px 17px;background:#183d2b;color:#8fe0b7;font-weight:bold;cursor:pointer}
.btn.primary{background:#409b77;color:white}
.btn:disabled{opacity:.4;cursor:not-allowed}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.card{background:#10271c;border:1px solid #214432;border-left:4px solid #45b889;border-radius:12px;padding:22px;min-height:136px;display:flex;align-items:center;gap:15px}
.card:nth-child(2){border-left-color:#00a995}
.card:nth-child(3){border-left-color:#f2ad24}
.card:nth-child(4){border-left-color:#27a9df}
.symbol{width:52px;height:52px;border-radius:12px;background:#173729;display:grid;place-items:center;font-size:24px;flex-shrink:0}
.card:nth-child(3) .symbol{background:#fff1c9}
.card:nth-child(4) .symbol{background:#dff2ff}
.label{font-size:11px;color:#9bb9aa;font-weight:bold;letter-spacing:.4px}
.value{font-size:28px;font-weight:bold;margin:7px 0 3px;color:white}
.value small{font-size:13px;color:#a6c4b4}
.hint{font-size:11px;color:#6f9d84}
.workflow{margin-top:28px;background:#10271c;border:1px solid #214432;border-radius:12px;padding:22px;display:grid;grid-template-columns:repeat(4,1fr);gap:15px}
.step{display:flex;align-items:center;gap:12px}
.number{width:34px;height:34px;border-radius:50%;background:#194432;display:grid;place-items:center;flex-shrink:0}
.step strong{font-size:13px}
.step small{display:block;color:#8fb8a4;margin-top:7px;font-size:11px}
.section{display:none;margin-top:24px}
.section.show{display:block}
.panel{background:#10271c;border:1px solid #214432;border-radius:12px;padding:22px;margin-bottom:18px}
.panel h3{margin:0 0 16px;color:#7ed5a8;font-size:16px}
.tablewrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:13px;border-bottom:1px solid #214432}
th{color:#8dc6a7}
td{color:#e2f2e8}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
.barline{height:12px;border-radius:10px;background:#234634;overflow:hidden;margin:12px 0}
.barline span{display:block;height:100%;background:#43bd8a;width:0}
.notice{padding:12px;background:#173728;border-radius:8px;color:#a9ddbf;font-size:13px;margin-top:12px}
.muted{color:#8fb8a4}
@media(max-width:1050px){
.cards{grid-template-columns:repeat(2,1fr)}
.workflow{grid-template-columns:repeat(2,1fr)}
}
@media(max-width:700px){
.sidebar{position:relative;width:100%;height:auto;padding:10px}
.brand{margin:5px 4px 12px}
.nav{display:grid;grid-template-columns:repeat(2,1fr)}
.connection{display:none}
.main{margin-left:0}
.topbar{padding:12px 16px;flex-wrap:wrap}
.content{padding:20px 14px}
.heading{align-items:flex-start;flex-direction:column}
.cards,.grid2{grid-template-columns:1fr}
.workflow{grid-template-columns:1fr}
}
</style>
</head>

<body>

<aside class="sidebar">
<div class="brand">
<div class="logo">🌱</div>
<div>RUBBER ASSISTANT
<small>IOT TREE MONITORING</small>
</div>
</div>

<div class="nav">
<button class="active" onclick="showPage('overview',this)">◷ &nbsp; Overview</button>
<button onclick="showPage('identification',this)">🌲 &nbsp; Tree Identification</button>
<button onclick="showPage('latex',this)">⚖ &nbsp; Latex Weight</button>
<button onclick="showPage('soil',this)">💧 &nbsp; Soil Moisture</button>
<button onclick="showPage('history',this)">◴ &nbsp; Tree-Wise History</button>
<button onclick="showPage('analysis',this)">▥ &nbsp; Graphical Analysis</button>
<button onclick="showPage('about',this)">ⓘ &nbsp; About Project</button>
</div>

<div class="connection">
<span id="sideStatus">Connecting...</span>
<small id="ipText">ESP32 Wi-Fi</small>
</div>
</aside>

<main class="main">

<header class="topbar">
<div>
<h3>RUBBER PLANTATION ASSISTANT</h3>
<small>Tree-Wise Latex Monitoring and Soil Analysis System</small>
</div>

<div class="topright">
<span class="pill offline" id="connectionPill">● Connecting</span>
<span class="pill" id="activeTree">Active: --</span>
</div>
</header>

<div class="content">

<div class="heading">
<div>
<h2 id="pageTitle">Plantation Overview</h2>
<div class="sub" id="pageSub">Real-time telemetry and aggregate health metrics across rubber tree plots</div>
</div>

<div class="actions">
<button class="btn" onclick="refreshData()">⟳ Refresh</button>
<button class="btn primary" onclick="doAction('tare')">⚖ Zero / Tare Scale</button>
</div>
</div>

<div id="overview" class="section show">

<div class="cards">

<div class="card">
<div class="symbol">🌳</div>
<div>
<div class="label">TOTAL REGISTERED TREES</div>
<div class="value" id="totalTrees">3</div>
<div class="hint">TREE-001, 002, 003</div>
</div>
</div>

<div class="card">
<div class="symbol">☑</div>
<div>
<div class="label">TREES MONITORED</div>
<div class="value" id="monitored">0 / 3</div>
<div class="hint">Trees with recorded readings</div>
</div>
</div>

<div class="card">
<div class="symbol">⚖</div>
<div>
<div class="label">AVERAGE LATEX WEIGHT</div>
<div class="value"><span id="avgWeight">0.0</span><small> g</small></div>
<div class="hint">Based on saved readings</div>
</div>
</div>

<div class="card">
<div class="symbol">💧</div>
<div>
<div class="label">AVERAGE SOIL MOISTURE</div>
<div class="value"><span id="avgMoisture">0</span><small> %</small></div>
<div class="hint">Plantation soil hydration</div>
</div>
</div>

</div>

<div class="workflow">

<div class="step">
<div class="number">1</div>
<div><strong>RFID Tree Scan</strong><small>Scan registered RFID tag</small></div>
</div>

<div class="step">
<div class="number">2</div>
<div><strong>Latex Weight (HX711)</strong><small>Place cup and confirm</small></div>
</div>

<div class="step">
<div class="number">3</div>
<div><strong>Soil Moisture (GPIO 34)</strong><small>Insert probe and confirm</small></div>
</div>

<div class="step">
<div class="number">4</div>
<div><strong>Sync & Log</strong><small>Results saved in ESP32</small></div>
</div>

</div>

<div class="panel" style="margin-top:22px">
<h3>Current Measurement</h3>

<div class="grid2">

<div>
<div class="label">ACTIVE TREE</div>
<div class="value" id="currentTree">Waiting for scan</div>
<div class="notice" id="systemMessage">Scan a registered RFID tree tag.</div>
</div>

<div>
<div class="label">NEXT ACTION</div>
<div class="value" style="font-size:19px" id="stageText">Scan RFID tag</div>
<button class="btn primary" id="confirmBtn" onclick="doAction('confirm')" disabled>Confirm / Continue</button>
<div class="hint" style="margin-top:8px">Press when the cup or soil probe is ready.</div>
</div>

</div>
</div>

</div>

<div id="identification" class="section">
<div class="panel">
<h3>Tree Identification</h3>
<p class="muted">Scan an RFID tag near the RC522 reader.</p>
<div class="value" id="treeDetail">Waiting for RFID scan</div>
<div class="notice">Registered tags: TREE-001, TREE-002 and TREE-003.</div>
</div>
</div>

<div id="latex" class="section">
<div class="panel">
<h3>Latex Weight Monitoring</h3>
<div class="label">LATEST LATEX WEIGHT</div>
<div class="value"><span id="latexDetail">0.0</span><small> g</small></div>
<p class="muted">Place the latex cup on the load cell and press Confirm / Continue.</p>
</div>
</div>

<div id="soil" class="section">
<div class="panel">
<h3>Soil Moisture Monitoring</h3>
<div class="label">LATEST SOIL MOISTURE</div>
<div class="value"><span id="soilDetail">0</span><small> %</small></div>
<div class="barline"><span id="soilBar"></span></div>
<div class="notice" id="soilStatus">Not measured</div>
</div>
</div>

<div id="history" class="section">
<div class="panel">
<h3>Tree-Wise History</h3>
<div class="tablewrap">
<table>
<thead>
<tr>
<th>Tree ID</th>
<th>Latex Weight</th>
<th>Soil Moisture</th>
<th>Soil Status</th>
<th>Time</th>
</tr>
</thead>
<tbody id="historyRows">
<tr><td colspan="5" class="muted">No readings saved yet.</td></tr>
</tbody>
</table>
</div>
</div>
</div>

<div id="analysis" class="section">
<div class="grid2">
<div class="panel">
<h3>Latex Weight Analysis</h3>
<div class="value"><span id="chartWeight">0.0</span><small> g average</small></div>
<div class="barline"><span id="weightBar"></span></div>
</div>

<div class="panel">
<h3>Soil Moisture Analysis</h3>
<div class="value"><span id="chartMoisture">0</span><small> % average</small></div>
<div class="barline"><span id="moistureBar"></span></div>
</div>
</div>
</div>

<div id="about" class="section">
<div class="panel">
<h3>About Project</h3>
<p>This system monitors rubber trees using RFID-based tree identification, a load cell for latex weight measurement, and a soil moisture sensor for soil condition monitoring.</p>
<p class="muted">Hardware: ESP32, RC522 RFID reader, HX711 load cell amplifier, load cell, soil moisture sensor and SSD1306 OLED display.</p>
<p class="muted">Readings are displayed on the OLED and this local Wi-Fi dashboard.</p>
</div>
</div>

</div>
</main>

<script>

function showPage(id,btn){

document.querySelectorAll('.section').forEach(x=>x.classList.remove('show'));
document.getElementById(id).classList.add('show');

document.querySelectorAll('.nav button').forEach(x=>x.classList.remove('active'));
btn.classList.add('active');

const names={
overview:['Plantation Overview','Real-time telemetry and aggregate health metrics across rubber tree plots'],
identification:['Tree Identification','RFID-based identification of registered rubber trees'],
latex:['Latex Weight','Load cell measurement using HX711'],
soil:['Soil Moisture','Soil hydration measurement'],
history:['Tree-Wise History','Previously recorded tree measurements'],
analysis:['Graphical Analysis','Summary of latex and soil measurements'],
about:['About Project','Project information and hardware details']
};

document.getElementById('pageTitle').textContent=names[id][0];
document.getElementById('pageSub').textContent=names[id][1];

}

async function refreshData(){

try{

const response=await fetch('/api/status');

if(!response.ok) throw new Error('HTTP error');

const d=await response.json();
render(d);

}catch(e){

document.getElementById('connectionPill').textContent='● ESP32 Offline';
document.getElementById('connectionPill').className='pill offline';
document.getElementById('sideStatus').textContent='ESP32 Disconnected';

}

}

async function doAction(action){

try{

const response=await fetch('/api/action?action='+encodeURIComponent(action));
const d=await response.json();

if(d.message) document.getElementById('systemMessage').textContent=d.message;

await refreshData();

}catch(e){

alert('Cannot reach ESP32. Check Wi-Fi connection.');

}

}

function render(d){

document.getElementById('connectionPill').textContent='● ESP32 Online';
document.getElementById('connectionPill').className='pill';
document.getElementById('sideStatus').textContent='ESP32 Connected';
document.getElementById('ipText').textContent='IP: '+d.ip;

document.getElementById('activeTree').textContent='Active: '+(d.tree||'--');
document.getElementById('currentTree').textContent=d.tree||'Waiting for scan';
document.getElementById('treeDetail').textContent=d.tree||'Waiting for RFID scan';

document.getElementById('latexDetail').textContent=Number(d.weight).toFixed(1);
document.getElementById('soilDetail').textContent=d.moisture;
document.getElementById('soilBar').style.width=d.moisture+'%';
document.getElementById('soilStatus').textContent=d.soilStatus;

document.getElementById('systemMessage').textContent=d.message;
document.getElementById('stageText').textContent=d.stage;

document.getElementById('confirmBtn').disabled=!(
d.stageCode==='WAIT_LATEX'||d.stageCode==='WAIT_SOIL'
);

document.getElementById('avgWeight').textContent=Number(d.avgWeight).toFixed(1);
document.getElementById('avgMoisture').textContent=d.avgMoisture;
document.getElementById('monitored').textContent=d.monitored+' / 3';

document.getElementById('chartWeight').textContent=Number(d.avgWeight).toFixed(1);
document.getElementById('chartMoisture').textContent=d.avgMoisture;

document.getElementById('weightBar').style.width=Math.min(100,Number(d.avgWeight))+'%';
document.getElementById('moistureBar').style.width=d.avgMoisture+'%';

const rows=document.getElementById('historyRows');
rows.innerHTML='';

if(!d.history.length){

rows.innerHTML='<tr><td colspan="5" class="muted">No readings saved yet.</td></tr>';

}else{

d.history.slice().reverse().forEach(x=>{

const tr=document.createElement('tr');

[x.id,Number(x.weight).toFixed(1)+' g',x.moisture+' %',x.status,x.time].forEach(v=>{

const td=document.createElement('td');
td.textContent=v;
tr.appendChild(td);

});

rows.appendChild(tr);

});

}

}

refreshData();
setInterval(refreshData,2500);

</script>
</body>
</html>
)HTML";

// ---------------- OLED MESSAGE ----------------
void showMessage(String line1, String line2 = "", String line3 = "") {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);

  display.setCursor(0, 5);
  display.println(line1);

  display.setCursor(0, 25);
  display.println(line2);

  display.setCursor(0, 43);
  display.println(line3);

  display.display();
}

// ---------------- HELPERS ----------------
String jsonEscape(const String& input) {
  String out;
  out.reserve(input.length() + 8);
  for (size_t i = 0; i < input.length(); i++) {
    char c = input[i];
    if (c == '\\') out += "\\\\";
    else if (c == '"') out += "\\\"";
    else if (c == '\n') out += "\\n";
    else if (c == '\r') out += "\\r";
    else if (c == '\t') out += "\\t";
    else out += c;
  }
  return out;
}

String getStageCode() {
  switch (currentStage) {
    case SCAN_TREE:   return "SCAN_TREE";
    case WAIT_LATEX:  return "WAIT_LATEX";
    case WAIT_SOIL:   return "WAIT_SOIL";
    case SHOW_RESULT: return "SHOW_RESULT";
  }
  return "SCAN_TREE";
}

String getStageLabel() {
  switch (currentStage) {
    case SCAN_TREE:   return "Scan RFID tag";
    case WAIT_LATEX:  return "Place latex cup & Confirm";
    case WAIT_SOIL:   return "Insert soil probe & Confirm";
    case SHOW_RESULT: return "Measurement complete";
  }
  return "Scan RFID tag";
}

void sendCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

// ---------------- RFID FUNCTIONS ----------------
String getTreeID(String uid) {
  if (uid == "6BB72C1F") return "TREE-001";
  if (uid == "632A47A3") return "TREE-002";
  if (uid == "A3B14AA3") return "TREE-003";

  return "UNKNOWN TREE";
}

String readRFID() {
  // Check whether a new RFID card is present.
  if (!rfid.PICC_IsNewCardPresent()) return "";

  // Read the card UID.
  if (!rfid.PICC_ReadCardSerial()) return "";

  String uid = "";

  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) {
      uid += "0";
    }
    uid += String(rfid.uid.uidByte[i], HEX);
  }

  uid.toUpperCase();

  Serial.print("RFID UID detected: ");
  Serial.println(uid);

  // Stop communication with this card.
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  return uid;
}

// ---------------- HISTORY ----------------
void saveHistory() {
  historyData[historyNext].id = treeID;
  historyData[historyNext].weight = latexWeight;
  historyData[historyNext].moisture = moisturePercent;
  historyData[historyNext].status = soilStatus;
  historyData[historyNext].timeText = String(millis() / 1000) + " s";

  historyNext = (historyNext + 1) % HISTORY_CAPACITY;

  if (historyCount < HISTORY_CAPACITY) historyCount++;
}

int countMonitoredTrees() {
  bool seen1 = false;
  bool seen2 = false;
  bool seen3 = false;

  for (int i = 0; i < historyCount; i++) {
    if (historyData[i].id == "TREE-001") seen1 = true;
    else if (historyData[i].id == "TREE-002") seen2 = true;
    else if (historyData[i].id == "TREE-003") seen3 = true;
  }

  return (seen1 ? 1 : 0) + (seen2 ? 1 : 0) + (seen3 ? 1 : 0);
}

// ---------------- START TREE ----------------
void startNewTree(String id) {
  treeID = id;
  latexWeight = 0;
  moisturePercent = 0;
  soilStatus = "Not measured";
  unknownTagDetected = false;

  currentStage = WAIT_LATEX;

  systemMessage = "Tree detected. Place the latex cup and press Confirm.";

  showMessage("TREE: " + treeID, "Place latex cup", "Use dashboard Confirm");

  Serial.println();
  Serial.println("Tree detected: " + treeID);
  Serial.println("Place latex cup and press Confirm on dashboard.");
}

// ---------------- MEASURE LATEX ----------------
void measureLatex() {
  showMessage("Measuring latex...", "Please wait");
  delay(300);

  if (!scale.is_ready()) {
    systemMessage = "HX711 is not ready. Check its wiring.";
    showMessage("Load cell error", "Check HX711 wiring");
    Serial.println("ERROR: HX711 is not ready.");
    return;
  }

  float reading = scale.get_units(10);
  if (reading < 0) reading = 0;

  latexWeight = reading;
  currentStage = WAIT_SOIL;

  systemMessage = "Latex weight recorded. Insert soil probe and press Confirm.";

  showMessage("Weight: " + String(latexWeight, 1) + " g",
              "Insert soil sensor", "Use dashboard Confirm");

  Serial.print("Latex weight: ");
  Serial.print(latexWeight, 1);
  Serial.println(" g");
}

// ---------------- FINAL OLED RESULT ----------------
void showFinalResult() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);

  display.setCursor(0, 0);
  display.println("TREE: " + treeID);

  display.setCursor(0, 17);
  display.print("Latex: ");
  display.print(latexWeight, 1);
  display.println(" g");

  display.setCursor(0, 32);
  display.print("Moisture: ");
  display.print(moisturePercent);
  display.println("%");

  display.setCursor(0, 47);
  display.print("Soil: ");
  display.println(soilStatus);

  display.display();
}

// ---------------- MEASURE SOIL ----------------
void measureSoil() {
  showMessage("Reading soil...", "Please wait");

  long total = 0;

  for (int i = 0; i < SOIL_SAMPLES; i++) {
    total += analogRead(SOIL_PIN);
    delay(SOIL_SAMPLE_DELAY_MS);
  }

  int rawValue = total / SOIL_SAMPLES;

  moisturePercent = map(rawValue, DRY_VALUE, WET_VALUE, 0, 100);
  moisturePercent = constrain(moisturePercent, 0, 100);

  soilStatus = (moisturePercent < SOIL_WET_THRESHOLD) ? "DRY" : "WET";

  currentStage = SHOW_RESULT;

  saveHistory();

  systemMessage = "Measurement complete. Scan the next registered tree.";

  showFinalResult();

  Serial.println();
  Serial.println("========== TREE RESULTS ==========");
  Serial.println("Tree ID: " + treeID);
  Serial.print("Latex weight: ");
  Serial.print(latexWeight, 1);
  Serial.println(" g");
  Serial.print("Soil moisture: ");
  Serial.print(moisturePercent);
  Serial.print("% (");
  Serial.print(soilStatus);
  Serial.println(")");
  Serial.println("==================================");
}

// ---------------- WEB SERVER HANDLERS ----------------
void handleRoot() {
  sendCorsHeaders();
  server.send_P(200, "text/html", DASHBOARD_HTML);
}

void handleStatus() {
  sendCorsHeaders();

  float totalWeight = 0.0;
  long totalMoisture = 0;

  for (int i = 0; i < historyCount; i++) {
    totalWeight += historyData[i].weight;
    totalMoisture += historyData[i].moisture;
  }

  float avgWeight = (historyCount > 0) ? (totalWeight / historyCount) : 0.0;
  int avgMoisture = (historyCount > 0) ? (int)((totalMoisture + (historyCount / 2)) / historyCount) : 0;
  int monitored = countMonitoredTrees();

  String json = "{";
  json += "\"ip\":\"" + jsonEscape(WiFi.localIP().toString()) + "\",";
  json += "\"tree\":\"" + jsonEscape(treeID) + "\",";
  json += "\"weight\":" + String(latexWeight, 1) + ",";
  json += "\"moisture\":" + String(moisturePercent) + ",";
  json += "\"soilStatus\":\"" + jsonEscape(soilStatus) + "\",";
  json += "\"message\":\"" + jsonEscape(systemMessage) + "\",";
  json += "\"stage\":\"" + jsonEscape(getStageLabel()) + "\",";
  json += "\"stageCode\":\"" + getStageCode() + "\",";
  json += "\"avgWeight\":" + String(avgWeight, 1) + ",";
  json += "\"avgMoisture\":" + String(avgMoisture) + ",";
  json += "\"monitored\":" + String(monitored) + ",";
  json += "\"unknownTag\":" + String(unknownTagDetected ? "true" : "false") + ",";
  json += "\"lastUid\":\"" + jsonEscape(lastScannedUid) + "\",";
  json += "\"historyCount\":" + String(historyCount) + ",";
  json += "\"historyCapacity\":" + String(HISTORY_CAPACITY) + ",";
  json += "\"history\":[";

  int startIdx = (historyCount < HISTORY_CAPACITY) ? 0 : historyNext;
  for (int i = 0; i < historyCount; i++) {
    int idx = (startIdx + i) % HISTORY_CAPACITY;
    if (i > 0) json += ",";
    json += "{";
    json += "\"id\":\"" + jsonEscape(historyData[idx].id) + "\",";
    json += "\"weight\":" + String(historyData[idx].weight, 1) + ",";
    json += "\"moisture\":" + String(historyData[idx].moisture) + ",";
    json += "\"status\":\"" + jsonEscape(historyData[idx].status) + "\",";
    json += "\"time\":\"" + jsonEscape(historyData[idx].timeText) + "\"";
    json += "}";
  }

  json += "]}";

  server.send(200, "application/json", json);
}

void handleAction() {
  sendCorsHeaders();

  String action = server.arg("action");
  action.trim();
  action.toLowerCase();

  if (action == "confirm") {
    bool ok = false;
    if (currentStage == WAIT_LATEX) {
      measureLatex();
      ok = (currentStage == WAIT_SOIL);
    } else if (currentStage == WAIT_SOIL) {
      measureSoil();
      ok = (currentStage == SHOW_RESULT);
    } else {
      systemMessage = "Scan a registered RFID tree tag first.";
      ok = false;
    }

    String resp = "{\"ok\":" + String(ok ? "true" : "false") +
                  ",\"action\":\"confirm\",\"stageCode\":\"" + getStageCode() +
                  "\",\"message\":\"" + jsonEscape(systemMessage) + "\"}";
    server.send(200, "application/json", resp);
    return;
  }

  if (action == "tare") {
    if (!scale.wait_ready_timeout(500)) {
      systemMessage = "HX711 is not ready. Check its wiring.";
      String resp = "{\"ok\":false,\"action\":\"tare\",\"stageCode\":\"" + getStageCode() +
                    "\",\"message\":\"" + jsonEscape(systemMessage) + "\"}";
      server.send(503, "application/json", resp);
      return;
    }

    scale.tare(10);
    if (currentStage == WAIT_LATEX || currentStage == SCAN_TREE) {
      latexWeight = 0.0;
    }

    systemMessage = "Scale zeroed (tare complete).";

    if (currentStage == WAIT_LATEX) {
      showMessage("TREE: " + treeID, "Scale zeroed", "Place latex cup");
    } else if (currentStage == SCAN_TREE) {
      showMessage("Scale Zeroed", "Ready to scan", "Place RFID tag");
    }

    Serial.println("HX711 tare complete.");
    String resp = "{\"ok\":true,\"action\":\"tare\",\"stageCode\":\"" + getStageCode() +
                  "\",\"message\":\"" + jsonEscape(systemMessage) + "\"}";
    server.send(200, "application/json", resp);
    return;
  }

  String resp = "{\"ok\":false,\"message\":\"Unsupported action. Use confirm or tare.\"}";
  server.send(400, "application/json", resp);
}

void handleOptions() {
  sendCorsHeaders();
  server.send(204);
}

void handleNotFound() {
  if (server.method() == HTTP_OPTIONS) {
    handleOptions();
    return;
  }
  sendCorsHeaders();
  server.send(404, "application/json", "{\"ok\":false,\"message\":\"Endpoint not found.\"}");
}

// ---------------- SETUP ----------------
void setup() {
  Serial.begin(115200);
  delay(200);

  Wire.begin(OLED_SDA, OLED_SCL);
  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("ERROR: SSD1306 OLED allocation failed.");
  } else {
    showMessage("Rubber Assistant", "Initializing...", "Please wait");
  }

  SPI.begin();
  rfid.PCD_Init();

  scale.begin(HX711_DT, HX711_SCK);
  scale.set_scale(calibrationFactor);
  if (scale.wait_ready_timeout(1500)) {
    scale.tare();
    Serial.println("HX711 initialized and tared.");
  } else {
    Serial.println("WARNING: HX711 not ready during setup.");
  }

  pinMode(SOIL_PIN, INPUT);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("Connecting to Wi-Fi");
  showMessage("Connecting Wi-Fi", String(WIFI_SSID), "Please wait...");

  unsigned long wifiStart = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - wifiStart < 20000) {
    delay(400);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("Wi-Fi connected! ESP32 IP: ");
    Serial.println(WiFi.localIP());
    showMessage("System Ready", "IP: " + WiFi.localIP().toString(), "Scan RFID tag");
  } else {
    Serial.println("Wi-Fi connection failed. Check secrets.h.");
    systemMessage = "Wi-Fi connection failed. Check ESP32 credentials.";
    showMessage("Wi-Fi Failed", "Check secrets.h", "Offline mode");
  }

  server.on("/", HTTP_GET, handleRoot);
  server.on("/api/status", HTTP_GET, handleStatus);
  server.on("/api/action", HTTP_GET, handleAction);
  server.onNotFound(handleNotFound);
  server.begin();
  Serial.println("HTTP WebServer started on port 80.");
}

// ---------------- LOOP ----------------
void loop() {
  server.handleClient();

  if (currentStage == SCAN_TREE || currentStage == SHOW_RESULT) {
    String uid = readRFID();
    if (uid.length() > 0) {
      lastScannedUid = uid;
      String detectedTree = getTreeID(uid);

      if (detectedTree == "UNKNOWN TREE") {
        unknownTagDetected = true;
        treeID = "";
        currentStage = SCAN_TREE;
        systemMessage = "Unknown RFID tag detected (" + uid + "). Scan a registered tree tag.";
        showMessage("UNKNOWN TREE", "UID: " + uid, "Access rejected");
        Serial.println("Unknown RFID tag rejected: " + uid);
      } else {
        startNewTree(detectedTree);
      }
    }
  }
}
