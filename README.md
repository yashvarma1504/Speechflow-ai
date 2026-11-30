# SpeechFlow AI 🎙️

**Real-Time Multilingual Speech-to-Text Application**

SpeechFlow AI is an AI-powered speech-to-text application that converts spoken audio into text in real time. It supports multiple languages and provides a dashboard to manage transcription history.

## 🚀 Features

- Real-time speech-to-text transcription
- Multilingual support: English, Hindi, Marathi, Gujarati and Spanish
- Live microphone audio capture
- AI-powered transcription using Google Gemini Live API
- Save transcription history
- View, edit and delete previous transcriptions
- PostgreSQL database integration
- REST API and WebSocket communication
- Responsive React dashboard

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| AI Model | Google Gemini Live API |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| API Communication | REST API, WebSockets |
| HTTP Client | Axios |

## 🏗️ Architecture

1. User speaks through the browser microphone.
2. React captures audio and converts it into PCM audio chunks.
3. Audio chunks are sent to the FastAPI backend using WebSockets.
4. The backend streams audio to Google Gemini Live API.
5. Transcription results are returned to the frontend in real time.
6. Transcriptions are saved in PostgreSQL through SQLAlchemy.
7. Users can manage their saved transcription history through REST APIs.

## 📁 Project Structure

```text
speechflow-ai/
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── main.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── crud.py
│   │   └── config.py
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   └── package.json
│
└── .gitignore
```

## ⚙️ Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/yashvarma1504/Speechflow-ai.git
cd Speechflow-ai
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure environment variables

Create a `.env` file inside the backend directory:

```env
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/speechflow_db
GOOGLE_API_KEY=YOUR_GEMINI_API_KEY
```

Replace the placeholders with your own credentials. Never commit your `.env` file.

### 4. Start the backend

From the backend directory:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 5. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## 🔗 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend welcome message |
| GET | `/health` | Backend and database health |
| POST | `/transcriptions/` | Create transcription |
| GET | `/transcriptions/` | Retrieve transcription history |
| GET | `/transcriptions/{id}` | Retrieve a transcription |
| PUT | `/transcriptions/{id}` | Update transcription |
| DELETE | `/transcriptions/{id}` | Delete transcription |
| WebSocket | `/ws/transcribe` | Real-time audio transcription |

## 🔐 Security

- API keys and database credentials are stored in environment variables.
- Sensitive files and virtual environments are excluded using `.gitignore`.

## 👨‍💻 Author

**Yash Varma**

AI Engineer | Python | Generative AI | RAG | Machine Learning

GitHub: [yashvarma1504](https://github.com/yashvarma1504)

---

*Built as an AI engineering project demonstrating real-time audio processing, LLM integration, backend development and database management.*
