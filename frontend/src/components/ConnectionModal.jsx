import { useState, useEffect } from 'react';
import { X, Wifi } from 'lucide-react';

export default function ConnectionModal({ isOpen, currentUrl, onClose, onSave }) {
  const [urlInput, setUrlInput] = useState(currentUrl || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUrlInput(currentUrl || '');
      setError('');
    }
  }, [isOpen, currentUrl]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(urlInput);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#7ed5a8' }}>
            <Wifi size={18} /> ESP32 Wi-Fi Target
          </h3>
          <button type="button" className="btn sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 13, color: '#a8cab8', marginTop: 10 }}>
          Enter the local IP address or URL printed in the ESP32 Serial Monitor / OLED display
          (for example <code>http://192.168.1.50</code>).
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="esp32UrlInput" style={{ fontSize: 12, color: '#9be0bd', fontWeight: 600 }}>
            ESP32 Base URL
          </label>
          <input
            id="esp32UrlInput"
            className="input-field"
            type="text"
            placeholder="http://192.168.1.50"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            required
          />

          {error ? (
            <div className="banner error" style={{ marginBottom: 14 }}>
              <span>{error}</span>
            </div>
          ) : null}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Connecting...' : 'Save & Test Connection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
