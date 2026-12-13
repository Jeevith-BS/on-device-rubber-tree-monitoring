import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server.js';

function startMockEsp32() {
  let state = {
    ip: '192.168.1.77',
    tree: '',
    weight: 0,
    moisture: 0,
    soilStatus: 'Not measured',
    message: 'Scan a registered RFID tree tag.',
    stage: 'Scan RFID tag',
    stageCode: 'SCAN_TREE',
    avgWeight: 0,
    avgMoisture: 0,
    monitored: 0,
    unknownTag: false,
    lastUid: '',
    history: []
  };

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json');

    if (url.pathname === '/api/status') {
      res.end(JSON.stringify(state));
      return;
    }

    if (url.pathname === '/api/action') {
      const action = url.searchParams.get('action');
      if (action === 'tare') {
        state.weight = 0;
        state.message = 'Scale zeroed (tare complete).';
        res.end(JSON.stringify({ ok: true, action: 'tare', stageCode: state.stageCode, message: state.message }));
        return;
      }

      if (action === 'confirm') {
        if (state.stageCode === 'WAIT_LATEX') {
          state.weight = 142.5;
          state.stageCode = 'WAIT_SOIL';
          state.stage = 'Insert soil probe & Confirm';
          state.message = 'Latex weight recorded. Insert soil probe and press Confirm.';
          res.end(JSON.stringify({ ok: true, action: 'confirm', stageCode: state.stageCode, message: state.message }));
          return;
        }
        if (state.stageCode === 'WAIT_SOIL') {
          state.moisture = 58;
          state.soilStatus = 'WET';
          state.stageCode = 'SHOW_RESULT';
          state.stage = 'Measurement complete';
          state.message = 'Measurement complete. Scan the next registered tree.';
          state.history.push({
            id: state.tree,
            weight: state.weight,
            moisture: state.moisture,
            status: state.soilStatus,
            time: '125 s'
          });
          state.avgWeight = 142.5;
          state.avgMoisture = 58;
          state.monitored = 1;
          res.end(JSON.stringify({ ok: true, action: 'confirm', stageCode: state.stageCode, message: state.message }));
          return;
        }

        res.end(JSON.stringify({ ok: false, action: 'confirm', stageCode: state.stageCode, message: 'Scan a registered RFID tree tag first.' }));
        return;
      }

      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, message: 'Unsupported action.' }));
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ ok: false }));
  });

  return {
    server,
    setState(patch) {
      state = { ...state, ...patch };
    }
  };
}

test('Backend reports honest OFFLINE state when ESP32 is unreachable', async () => {
  const { app } = createApp({ esp32BaseUrl: 'http://127.0.0.1:59991', timeoutMs: 300 });
  const srv = app.listen(0);
  const port = srv.address().port;

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.esp32Connected, false);
    assert.equal(data.connectionStatus, 'OFFLINE');
    assert.equal(data.storage.persistent, false);
    assert.equal(data.storage.capacity, 30);
    assert.match(data.error, /Cannot reach ESP32/);

    const actRes = await fetch(`http://127.0.0.1:${port}/api/action?action=tare`);
    assert.equal(actRes.status, 503);
    const actBody = await actRes.json();
    assert.equal(actBody.ok, false);
    assert.equal(actBody.error, 'ESP32 Offline');
  } finally {
    srv.close();
  }
});

test('Backend proxies live ESP32 status, workflow confirmation, tare, and tree summaries', async () => {
  const mock = startMockEsp32();
  await new Promise((resolve) => mock.server.listen(0, resolve));
  const espPort = mock.server.address().port;

  const { app } = createApp({ esp32BaseUrl: `http://127.0.0.1:${espPort}`, timeoutMs: 1000 });
  const srv = app.listen(0);
  const apiPort = srv.address().port;

  try {
    // Simulate RFID scan of TREE-001 -> WAIT_LATEX
    mock.setState({
      tree: 'TREE-001',
      stageCode: 'WAIT_LATEX',
      stage: 'Place latex cup & Confirm',
      message: 'Tree detected. Place the latex cup and press Confirm.'
    });

    const s1 = await (await fetch(`http://127.0.0.1:${apiPort}/api/status?force=1`)).json();
    assert.equal(s1.esp32Connected, true);
    assert.equal(s1.connectionStatus, 'ONLINE');
    assert.equal(s1.tree, 'TREE-001');
    assert.equal(s1.stageCode, 'WAIT_LATEX');

    // Tare scale
    const tareRes = await (await fetch(`http://127.0.0.1:${apiPort}/api/action?action=tare`)).json();
    assert.equal(tareRes.ok, true);
    assert.match(tareRes.message, /tare/i);

    // Confirm latex measurement -> WAIT_SOIL
    const c1 = await (await fetch(`http://127.0.0.1:${apiPort}/api/action?action=confirm`)).json();
    assert.equal(c1.ok, true);
    assert.equal(c1.stageCode, 'WAIT_SOIL');
    assert.equal(c1.status.weight, 142.5);

    // Confirm soil measurement -> SHOW_RESULT + history updated
    const c2 = await (await fetch(`http://127.0.0.1:${apiPort}/api/action?action=confirm`)).json();
    assert.equal(c2.ok, true);
    assert.equal(c2.stageCode, 'SHOW_RESULT');
    assert.equal(c2.status.moisture, 58);
    assert.equal(c2.status.soilStatus, 'WET');
    assert.equal(c2.status.monitored, 1);
    assert.equal(c2.status.history.length, 1);

    // Verify /api/trees endpoint
    const trees = await (await fetch(`http://127.0.0.1:${apiPort}/api/trees`)).json();
    assert.equal(trees.totalTrees, 3);
    assert.equal(trees.monitored, 1);
    const t1 = trees.trees.find((t) => t.id === 'TREE-001');
    assert.equal(t1.uid, '6BB72C1F');
    assert.equal(t1.readingCount, 1);
    assert.equal(t1.avgWeight, 142.5);

    // Unsupported action returns 400
    const bad = await fetch(`http://127.0.0.1:${apiPort}/api/action?action=invalid`);
    assert.equal(bad.status, 400);

    // Root serves built frontend HTML
    const rootRes = await fetch(`http://127.0.0.1:${apiPort}/`);
    assert.equal(rootRes.status, 200);
    const html = await rootRes.text();
    assert.match(html, /On-Device Rubber Assistant/);
  } finally {
    srv.close();
    mock.server.close();
  }
});
