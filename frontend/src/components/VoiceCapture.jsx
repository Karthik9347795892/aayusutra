import { useState, useRef, useEffect, useCallback } from 'react';
import { API_BASE } from '../api';

/* ── Static Data ───────────────────────────────── */
const LANGUAGES = [
  { code: 'te-IN', label: 'తెలుగు', name: 'Telugu' },
  { code: 'hi-IN', label: 'हिन्दी', name: 'Hindi' },
  { code: 'en-IN', label: 'English', name: 'English' },
];

const CATEGORIES = ['Blessings', 'Recipes', 'Life Stories', 'Check-ins'];

const CAT_ICONS = {
  Blessings: '🤲',
  Recipes: '🍛',
  'Life Stories': '📖',
  'Check-ins': '💙',
};

const SAMPLE_PROMPTS = [
  { text: 'Tell us about your childhood', category: 'Life Stories' },
  { text: 'Share your favourite recipe', category: 'Recipes' },
  { text: 'Give a blessing for the family', category: 'Blessings' },
  { text: 'How are you feeling today?', category: 'Check-ins' },
];

/* ── Component ─────────────────────────────────── */
export default function VoiceCapture({ context, onSaved }) {
  const [language, setLanguage] = useState('te-IN');
  const [category, setCategory] = useState('Life Stories');
  const [speaker, setSpeaker] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingRef = useRef(false); // stable ref for onend callback

  /* Check browser support on mount */
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setSpeechSupported(false);
  }, []);

  /* Apply nudge context when it changes */
  useEffect(() => {
    if (context) {
      if (context.category) setCategory(context.category);
      if (context.prompt) setTranscript(context.prompt);
    }
  }, [context]);

  /* ── Start Recording ───────────────── */
  const startRecording = useCallback(async () => {
    setTranscript('');
    setInterimText('');
    setMessage(null);
    audioChunksRef.current = [];
    recordingRef.current = true;

    // 1. MediaRecorder for audio capture
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let opts = {};
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus'))
          opts = { mimeType: 'audio/webm;codecs=opus' };
        else if (MediaRecorder.isTypeSupported('audio/webm'))
          opts = { mimeType: 'audio/webm' };
      }
      const mr = new MediaRecorder(stream, opts);
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.start(1000);
    } catch (err) {
      console.warn('MediaRecorder unavailable:', err.message);
    }

    // 2. SpeechRecognition for live transcription
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      const recognition = new SR();
      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalParts = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          if (r.isFinal) {
            finalParts += r[0].transcript + ' ';
          } else {
            interim += r[0].transcript;
          }
        }
        if (finalParts) setTranscript(finalParts.trim());
        setInterimText(interim);
      };

      recognition.onerror = (event) => {
        console.warn('SpeechRecognition error:', event.error);
        if (event.error === 'not-allowed') {
          setMessage({
            type: 'error',
            text: 'Microphone permission denied. Please allow mic access and try again.',
          });
          stopRecording();
        }
      };

      recognition.onend = () => {
        // Auto-restart while still recording (browser stops after silence)
        if (recordingRef.current && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch {
            /* already started */
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    }

    setIsRecording(true);
  }, [language]);

  /* ── Stop Recording ────────────────── */
  const stopRecording = useCallback(() => {
    recordingRef.current = false;
    setIsRecording(false);
    setInterimText('');

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream
        .getTracks()
        .forEach((t) => t.stop());
    }
  }, []);

  /* ── Save Memory ───────────────────── */
  const saveMemory = async () => {
    const text = transcript.trim();
    if (!text) {
      setMessage({
        type: 'error',
        text: 'Nothing to save — please speak or type a memory first.',
      });
      return;
    }

    setSaving(true);
    const fd = new FormData();
    fd.append('transcript', text);
    fd.append('speaker', speaker || 'Elder');
    fd.append('language', language);
    fd.append('category', category);

    if (audioChunksRef.current.length > 0) {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      fd.append('audio', blob, 'recording.webm');
    }

    try {
      const res = await fetch(`${API_BASE}/api/memories`, {
        method: 'POST',
        body: fd,
      });
      if (!res.ok) throw new Error('Server error');
      setMessage({
        type: 'success',
        text: '🙏 Memory saved to the family vault!',
      });
      setTranscript('');
      audioChunksRef.current = [];
      onSaved?.();
    } catch {
      setMessage({
        type: 'error',
        text: 'Failed to save. Please check the backend and try again.',
      });
    }
    setSaving(false);
  };

  /* ── Sample Prompt Handler ─────────── */
  const handleSample = (p) => {
    setTranscript(p.text);
    setCategory(p.category);
  };

  /* ── Render ────────────────────────── */
  return (
    <div className="voice-capture">
      <h2>🎙️ Speak Your Memory</h2>
      <p className="section-desc">
        Share a story, recipe, blessing, or check-in in your language
      </p>

      {/* Language */}
      <div className="selector-group">
        <label>Language</label>
        <div className="chip-row">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              className={`chip ${language === l.code ? 'active' : ''}`}
              onClick={() => setLanguage(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="selector-group">
        <label>Category</label>
        <div className="chip-row">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={`chip ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {CAT_ICONS[c]} {c}
            </button>
          ))}
        </div>
      </div>

      {/* Speaker */}
      <div className="selector-group">
        <label>Speaker Name</label>
        <input
          type="text"
          className="speaker-input"
          placeholder="e.g., Thatha, Nani, Dadi…"
          value={speaker}
          onChange={(e) => setSpeaker(e.target.value)}
        />
      </div>

      {/* Mic Button */}
      <div className="mic-container">
        {speechSupported ? (
          <button
            className={`mic-button ${isRecording ? 'recording' : ''}`}
            onClick={isRecording ? stopRecording : startRecording}
            aria-label={isRecording ? 'Stop recording' : 'Start recording'}
          >
            <span className="mic-icon">{isRecording ? '⏹' : '🎤'}</span>
          </button>
        ) : (
          <div className="mic-fallback">
            <p>🔇 Speech recognition is not available in this browser.</p>
            <p>Use Chrome or Edge for voice input, or type your memory below.</p>
          </div>
        )}
        <p className="mic-label">
          {isRecording
            ? '🔴 Listening… Tap to stop'
            : 'Tap the mic to start speaking'}
        </p>
      </div>

      {/* Transcript */}
      <div className="transcript-area">
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your spoken words will appear here, or type a memory…"
          rows={4}
        />
        {interimText && <p className="interim">…{interimText}</p>}
      </div>

      {/* Sample Prompts */}
      {!isRecording && !transcript && (
        <div className="sample-prompts">
          <p className="prompts-label">Need inspiration? Try a prompt:</p>
          <div className="chip-row">
            {SAMPLE_PROMPTS.map((p, i) => (
              <button
                key={i}
                className="chip prompt-chip"
                onClick={() => handleSample(p)}
              >
                {p.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Save */}
      {transcript && (
        <button className="save-button" onClick={saveMemory} disabled={saving}>
          {saving ? 'Saving…' : '🙏 Save to Family Vault'}
        </button>
      )}

      {/* Status Message */}
      {message && (
        <div className={`toast ${message.type}`}>{message.text}</div>
      )}
    </div>
  );
}
