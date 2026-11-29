# 🙏 AayuSutra — Voice Memories That Bridge Generations

> *An intergenerational memory vault and care bridge for Indian families*

**Build for Bharat 2026 Hackathon Entry**

AayuSutra lets elderly parents and grandparents **speak** their memories, recipes, life stories, and blessings in **Telugu (తెలుగు), Hindi (हिन्दी), or English** — no typing, no complex menus. Family members can browse, search, and listen to these treasured voice memories anytime, anywhere.

---

## 🎯 Problem

Millions of Indian elders in regional towns hold irreplaceable memories — recipes perfected over decades, childhood stories, festival traditions, life wisdom — but struggle with text-heavy apps. Meanwhile, younger family members in cities lose touch with this heritage. AayuSutra bridges this gap with a **voice-first** experience.

## ✨ Core Features

| Feature | Description |
|---------|-------------|
| 🎙️ **Elder-First Voice Capture** | Large, accessible mic button with live transcription in Telugu, Hindi, and English |
| 📚 **Family Memory Vault** | Browse, search, filter, and play back voice memories across categories |
| 💛 **Care & Empathy Nudges** | Gentle prompts for exam blessings, recipe sharing, weekly check-ins |
| 🔊 **Audio Playback** | Listen to the original voice recording alongside the transcript |
| 🏷️ **Smart Categories** | Blessings, Recipes, Life Stories, Check-ins — organized for easy browsing |

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)

### Run with One Command

```bash
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** — the AayuSutra app loads immediately.

- **Frontend (UI):** `http://localhost:3000`
- **Backend (API):** `http://localhost:4000`
- **Health Check:** `http://localhost:4000/api/health`

### Zero API Keys Required

The app starts and works fully with **zero secret keys**. No `.env` file needed.

Optional cloud keys can be added to `.env` (copy from `.env.example`):

```bash
cp .env.example .env
# Edit .env to add optional keys
```

The UI shows a **status badge** indicating which optional keys are set vs. not set.

## 🏗️ Architecture

```
aayusutra/
├── docker-compose.yml          # One-command startup
├── .env.example                # Optional env vars (no secrets)
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── server.js               # Express API (Node.js)
│   └── data/
│       └── memories.json       # Seed data + persistent storage
└── frontend/
    ├── Dockerfile
    ├── nginx.conf              # Production reverse proxy
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        └── components/
            ├── VoiceCapture.jsx  # Voice recording + transcription
            ├── MemoryVault.jsx   # Browse & search memories
            ├── CareNudges.jsx    # Empathy prompts
            └── HealthBadge.jsx   # API key status
```

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check with API key status |
| `GET` | `/api/memories` | List all memories |
| `POST` | `/api/memories` | Create a memory (multipart: transcript, speaker, language, category, audio) |
| `DELETE` | `/api/memories/:id` | Delete a memory by ID |

## 🗣️ Voice & Browser Support

AayuSutra uses the **Web Speech API** (`SpeechRecognition`) for live transcription and **MediaRecorder** for audio capture. For the best experience:

- ✅ **Google Chrome** (desktop & Android) — full support
- ✅ **Microsoft Edge** — full support
- ⚠️ **Firefox** — MediaRecorder works; SpeechRecognition requires flag
- ⚠️ **Safari** — partial support

If speech APIs are unavailable, the app shows a friendly fallback with sample prompt buttons and a text input area.

> **Note:** Microphone access requires HTTPS in production. `localhost` is exempt for development.

## 🛠️ Local Development (without Docker)

```bash
# Backend
cd backend && npm install && node server.js

# Frontend (separate terminal)
cd frontend && npm install && npm run dev
```

## 📄 License

MIT — Built with ❤️ for Indian families.
