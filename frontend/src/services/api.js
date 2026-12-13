const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

export async function fetchTelemetryStatus(force = false) {
  const query = force ? '?force=1' : '';
  const response = await fetch(`${API_BASE}/api/status${query}`, {
    headers: { Accept: 'application/json' }
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || `Backend error (${response.status})`);
  }
  return data;
}

export async function triggerEsp32Action(action) {
  const response = await fetch(
    `${API_BASE}/api/action?action=${encodeURIComponent(action)}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' }
    }
  );
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || `Action failed (${response.status})`);
  }
  return data;
}

export async function updateEsp32Config(esp32Url) {
  const response = await fetch(`${API_BASE}/api/config`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({ esp32Url })
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update ESP32 URL');
  }
  return data;
}
