# 🌉 SkillBridge AI — Syllabus to Skill Mapper

> **An AI-powered Career Coach that maps your syllabus skills to real industry demands, analyzes your resume, and conducts mock technical interviews.**

![Python](https://img.shields.io/badge/Python-3.10+-blue?style=for-the-badge&logo=python)
![Google ADK](https://img.shields.io/badge/Google%20ADK-Gemini%202.5-orange?style=for-the-badge&logo=google)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green?style=for-the-badge&logo=fastapi)
![HTML/CSS/JS](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JS-yellow?style=for-the-badge&logo=html5)

---

## ✨ Features

- 🔍 **Skill Search** — Enter any skill (e.g. "Machine Learning", "React") and get:
  - Industry context & job demand
  - Tools to learn
  - Top companies hiring
  - Interview challenge question
  - Pro career tip

- 📄 **Resume Analysis** — Upload your PDF resume and get:
  - Strengths & skill gaps
  - Personalized next steps

- 🎤 **Interview Mode** — AI-powered mock interviewer that:
  - Asks questions from your actual projects
  - Scales difficulty based on your answers
  - Gives feedback after each response
  - Provides a final score & improvement summary

- 🗂️ **Search History** — Keeps track of all your skill searches with company tables

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **AI Agent** | Google ADK + Gemini 2.5 Flash | Powers the Career Coach brain |
| **Backend** | FastAPI + Uvicorn | REST API server |
| **PDF Parsing** | pypdf | Extract text from uploaded resumes |
| **Env Config** | python-dotenv | Manage API keys securely |
| **Frontend** | HTML + CSS + Vanilla JS | UI — chat, skill search, resume panel |

---

## 📁 Project Structure

```
syllabus_to_skill_mapper/
│
├── main.py                   # FastAPI app — endpoints & server setup
├── requirements.txt          # Python dependencies
├── .env                      # Environment variables (API keys) — NOT committed
│
├── my_agent/
│   ├── __init__.py
│   ├── agent.py              # SkillBridge AI agent definition (Gemini 2.5 Flash)
│   └── resume_store.py       # In-memory resume storage module
│
└── frontend/
    ├── skillp.html           # Main UI page
    ├── style.css             # Styling & animations
    └── script.js             # Frontend logic — chat, file upload, skill search
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.10+
- A [Google AI Studio](https://aistudio.google.com/) API key

### 2. Clone the Repository

```bash
git clone https://github.com/SYEDA-KHADIJA-25/Project.git
cd Project
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```env
GOOGLE_API_KEY=your_google_api_key_here
```

### 5. Run the Server

```bash
python main.py
```

The server will start at `http://localhost:8000`

### 6. Open the App

Navigate to:
```
http://localhost:8000/skillbridge
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/upload_resume` | Upload a PDF resume for analysis |
| `GET` | `/resume_text` | Retrieve the currently stored resume text |
| `GET` | `/skillbridge` | Serve the frontend UI |

---

## 🤖 Agent Capabilities

The `CareerCoach` agent (`SkillBridge AI`) is built on **Gemini 2.5 Flash** via Google ADK and supports:

- **Skill Mapping** — Maps syllabus topics to real-world industry tools
- **Resume Analysis** — Reads your uploaded resume and gives targeted feedback
- **Interview Simulation** — Conducts a structured mock interview with scoring
- **Skill Gap Identification** — Lists gaps with concrete action steps

---

## 📸 How It Works

```
User uploads Resume (PDF)
        ↓
pypdf extracts text → stored in resume_store
        ↓
User chats with SkillBridge AI
        ↓
Agent calls get_resume_content() tool
        ↓
Gemini 2.5 Flash generates personalized response
        ↓
FastAPI streams response → Frontend displays it
```

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

## 👩‍💻 Author

**Syeda Khadija** — [GitHub](https://github.com/SYEDA-KHADIJA-25)

---

> *"Bridge the gap between what you learned and what the industry needs."* 🌉
