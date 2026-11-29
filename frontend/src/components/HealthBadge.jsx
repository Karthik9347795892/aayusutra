import { useState, useEffect } from 'react';
import { API_BASE } from '../api';

export default function HealthBadge() {
  const [health, setHealth] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth({ status: 'error', keys: {} }));
  }, []);

  if (!health) return null;

  return (
    <div className="health-badge">
      <button
        className="health-toggle"
        onClick={() => setOpen(!open)}
        title="API & key status"
      >
        {health.status === 'ok' ? '🟢' : '🔴'} Status
      </button>

      {open && (
        <div className="health-dropdown">
          <p>
            <strong>AayuSutra API:</strong>{' '}
            {health.status === 'ok' ? '✅ Running' : '❌ Unreachable'}
          </p>
          {health.keys &&
            Object.entries(health.keys).map(([key, val]) => (
              <p key={key}>
                <code>{key}</code>:{' '}
                <span className={val === 'set' ? 'key-set' : 'key-missing'}>
                  {val === 'set' ? '✅ Set' : '⚠️ Not set'}
                </span>
              </p>
            ))}
          <p className="health-note">
            Core voice flow works without external keys
          </p>
        </div>
      )}
    </div>
  );
}
