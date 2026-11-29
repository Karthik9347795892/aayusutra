import { useState } from 'react';
import VoiceCapture from './components/VoiceCapture';
import MemoryVault from './components/MemoryVault';
import CareNudges from './components/CareNudges';
import HealthBadge from './components/HealthBadge';

/* ───────────────────────────────────────────────── */
/*  AayuSutra — Voice memories that bridge generations
/* ───────────────────────────────────────────────── */
export default function App() {
  const [activeTab, setActiveTab] = useState('capture');
  const [captureContext, setCaptureContext] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleNudgeSelect = (nudge) => {
    setCaptureContext(nudge);
    setActiveTab('capture');
  };

  const handleMemorySaved = () => {
    setRefreshKey((k) => k + 1);
    setCaptureContext(null);
  };

  return (
    <div className="app">
      {/* ── Header ─────────────────────────── */}
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">🙏</span>
          <div>
            <h1>AayuSutra</h1>
            <p className="tagline">Voice memories that bridge generations</p>
          </div>
        </div>
        <HealthBadge />
      </header>

      {/* ── Tab Navigation ─────────────────── */}
      <nav className="tab-nav">
        {[
          { id: 'capture', icon: '🎙️', label: 'Speak' },
          { id: 'vault', icon: '📚', label: 'Memories' },
          { id: 'nudges', icon: '💛', label: 'Care Nudges' },
        ].map((t) => (
          <button
            key={t.id}
            className={activeTab === t.id ? 'active' : ''}
            onClick={() => setActiveTab(t.id)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      {/* ── Main Content ───────────────────── */}
      <main className="app-main">
        {activeTab === 'capture' && (
          <VoiceCapture context={captureContext} onSaved={handleMemorySaved} />
        )}
        {activeTab === 'vault' && <MemoryVault key={refreshKey} />}
        {activeTab === 'nudges' && <CareNudges onSelect={handleNudgeSelect} />}
      </main>

      {/* ── Footer ─────────────────────────── */}
      <footer className="app-footer">
        <p>Built with ❤️ for Indian families · Build for Bharat 2026</p>
      </footer>
    </div>
  );
}
