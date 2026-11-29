import { useState, useEffect, useRef } from 'react';
import { API_BASE } from '../api';

const LANG_LABELS = { 'te-IN': 'తెలుగు', 'hi-IN': 'हिन्दी', 'en-IN': 'English' };
const CAT_ICONS = {
  Blessings: '🤲',
  Recipes: '🍛',
  'Life Stories': '📖',
  'Check-ins': '💙',
};
const FILTER_OPTS = ['All', 'Blessings', 'Recipes', 'Life Stories', 'Check-ins'];

export default function MemoryVault() {
  const [memories, setMemories] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState(null);
  const audioRef = useRef(null);

  /* Fetch memories on mount */
  const fetchMemories = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/memories`);
      setMemories(await res.json());
    } catch (err) {
      console.error('Fetch failed:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMemories();
  }, []);

  /* Delete */
  const deleteMemory = async (id) => {
    if (!window.confirm('Remove this memory from the vault?')) return;
    try {
      await fetch(`${API_BASE}/api/memories/${id}`, { method: 'DELETE' });
      setMemories((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  /* Play audio */
  const togglePlay = (memory) => {
    if (playingId === memory.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const audio = new Audio(`${API_BASE}/uploads/${memory.audioFile}`);
    audioRef.current = audio;
    audio.onended = () => setPlayingId(null);
    audio.onerror = () => setPlayingId(null);
    audio.play().catch(() => setPlayingId(null));
    setPlayingId(memory.id);
  };

  /* Filter + search */
  const q = search.toLowerCase();
  const filtered = memories.filter((m) => {
    if (filter !== 'All' && m.category !== filter) return false;
    if (
      q &&
      !m.transcript.toLowerCase().includes(q) &&
      !m.speaker.toLowerCase().includes(q) &&
      !(LANG_LABELS[m.language] || '').toLowerCase().includes(q)
    )
      return false;
    return true;
  });

  const fmtDate = (d) =>
    new Date(d).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  /* ── Render ────────────────────────── */
  return (
    <div className="memory-vault">
      <h2>📚 Family Memory Vault</h2>
      <p className="section-desc">
        Browse and cherish memories from your elders
      </p>

      {/* Search */}
      <input
        type="text"
        className="search-input"
        placeholder="🔍  Search memories, speakers, languages…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Filter chips */}
      <div className="chip-row filter-row">
        {FILTER_OPTS.map((c) => (
          <button
            key={c}
            className={`chip ${filter === c ? 'active' : ''}`}
            onClick={() => setFilter(c)}
          >
            {c === 'All' ? '📋' : CAT_ICONS[c]} {c}
          </button>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="loading-state">Loading memories…</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <p className="empty-icon">🕊️</p>
          <p>No memories found.</p>
          <p>
            Switch to the <strong>Speak</strong> tab to record the first family
            memory!
          </p>
        </div>
      ) : (
        <div className="memory-grid">
          {filtered.map((m) => (
            <article key={m.id} className="memory-card">
              <div className="card-header">
                <span className="card-category">
                  {CAT_ICONS[m.category] || '📝'} {m.category}
                </span>
                <span className="card-lang">
                  {LANG_LABELS[m.language] || m.language}
                </span>
              </div>

              <p className="card-transcript">{m.transcript}</p>

              <div className="card-footer">
                <span className="card-speaker">🧓 {m.speaker}</span>
                <span className="card-date">{fmtDate(m.createdAt)}</span>
              </div>

              <div className="card-actions">
                {m.audioFile && (
                  <button
                    className="action-btn play-btn"
                    onClick={() => togglePlay(m)}
                    title={playingId === m.id ? 'Pause' : 'Play audio'}
                  >
                    {playingId === m.id ? '⏸️' : '▶️'}
                  </button>
                )}
                <button
                  className="action-btn delete-btn"
                  onClick={() => deleteMemory(m.id)}
                  title="Remove memory"
                >
                  🗑️
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="memory-count">
        {filtered.length} of {memories.length} memories
      </p>
    </div>
  );
}
