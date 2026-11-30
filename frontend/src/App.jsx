
import { useState, useEffect, useRef } from "react";
import "./App.css";

import {
  getTranscriptions,
  deleteTranscription,
  updateTranscription
} from "./services/api";

import { startMicrophone } from "./services/audio";

function App() {
  const [language, setLanguage] = useState("English");
  const [transcriptions, setTranscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    transcript_text: "",
    language: ""
  });

  const [isRecording, setIsRecording] = useState(false);
  const [recordingStatus, setRecordingStatus] = useState("Ready");
  const [liveTranscript, setLiveTranscript] = useState("");

  const websocketRef = useRef(null);
  const stopMicrophoneRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");

  useEffect(() => {
    fetchTranscriptions();

    return () => {
      if (stopMicrophoneRef.current) {
        stopMicrophoneRef.current();
      }

      if (websocketRef.current) {
        websocketRef.current.close();
      }
    };
  }, []);

  const fetchTranscriptions = async () => {
    try {
      setLoading(true);
      const data = await getTranscriptions();
      setTranscriptions(data);
      setError("");
    } catch (error) {
      console.error("Fetch error:", error);
      setError("Unable to load transcriptions. Check the backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartRecording = async () => {
    try {
      setLiveTranscript("");
      finalTranscriptRef.current = "";
      interimTranscriptRef.current = "";

      setRecordingStatus("Connecting...");

      const wsBaseUrl = import.meta.env.VITE_API_URL.replace(/^http/, "ws");

      const websocket = new WebSocket(
        `${wsBaseUrl}/ws/transcribe?language=${encodeURIComponent(language)}`
      );

      websocketRef.current = websocket;

      websocket.onopen = async () => {
        try {
          const stopMicrophone = await startMicrophone(websocket);
          stopMicrophoneRef.current = stopMicrophone;

          setIsRecording(true);
          setRecordingStatus("Recording");
        } catch (error) {
          console.error("Microphone error:", error);
          setRecordingStatus("Microphone access failed");
          websocket.close();
        }
      };

      websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "interim") {
            interimTranscriptRef.current = data.text || "";
          }

          if (data.type === "final") {
            const confirmedText = (data.text || "").trim();

            if (confirmedText) {
              finalTranscriptRef.current +=
                (finalTranscriptRef.current ? " " : "") +
                confirmedText;
            }

            interimTranscriptRef.current = "";
          }

          const displayText = [
            finalTranscriptRef.current,
            interimTranscriptRef.current
          ]
            .filter(Boolean)
            .join(" ");

          setLiveTranscript(displayText);
        } catch (error) {
          console.error("Message parsing error:", error);
        }
      };

      websocket.onerror = (error) => {
        console.error("WebSocket error:", error);
        setRecordingStatus("Connection error");
      };

      websocket.onclose = () => {
        setIsRecording(false);
        if (stopMicrophoneRef.current) {
          stopMicrophoneRef.current();
          stopMicrophoneRef.current = null;
        }
        setRecordingStatus((current) =>
          current === "Recording" ? "Disconnected" : current
        );
      };
    } catch (error) {
      console.error("Recording error:", error);
      setRecordingStatus("Unable to start recording");
    }
  };

  const handleStopRecording = async () => {
    try {
      setRecordingStatus("Saving...");

      if (stopMicrophoneRef.current) {
        await stopMicrophoneRef.current();
        stopMicrophoneRef.current = null;
      }

      if (websocketRef.current) {
        websocketRef.current.close();
        websocketRef.current = null;
      }

      setIsRecording(false);

      const transcript = [
        finalTranscriptRef.current,
        interimTranscriptRef.current
      ]
        .filter(Boolean)
        .join(" ")
        .trim();

      if (!transcript) {
        setRecordingStatus("No speech detected");
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/transcriptions/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            title: `Recording - ${new Date().toLocaleString()}`,
            transcript_text: transcript,
            language: language
          })
        }
      );

      if (!response.ok) {
        throw new Error("Failed to save transcription");
      }

      const savedTranscription = await response.json();

      setTranscriptions((previous) => [
        savedTranscription,
        ...previous
      ]);

      setRecordingStatus("Saved successfully");
    } catch (error) {
      console.error("Save error:", error);
      setRecordingStatus("Unable to save transcription");
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setEditForm({
      title: item.title,
      transcript_text: item.transcript_text,
      language: item.language || ""
    });
  };

  const handleSave = async (id) => {
    try {
      const updatedData = {
        title: editForm.title,
        transcript_text: editForm.transcript_text,
        language: editForm.language || null
      };

      const updatedTranscription = await updateTranscription(
        id,
        updatedData
      );

      setTranscriptions((previous) =>
        previous.map((item) =>
          item.id === id ? updatedTranscription : item
        )
      );

      setEditingId(null);
      alert("Transcription updated successfully!");
    } catch (error) {
      console.error("Update error:", error);
      alert("Unable to update transcription.");
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transcription?"
    );

    if (!confirmDelete) return;

    try {
      await deleteTranscription(id);

      setTranscriptions((previous) =>
        previous.filter((item) => item.id !== id)
      );

      alert("Transcription deleted successfully!");
    } catch (error) {
      console.error("Delete error:", error);
      alert("Unable to delete transcription.");
    }
  };

  const filteredTranscriptions = transcriptions.filter((item) => {
    const search = searchTerm.toLowerCase();

    return (
      (item.title || "").toLowerCase().includes(search) ||
      (item.transcript_text || "").toLowerCase().includes(search) ||
      (item.language || "").toLowerCase().includes(search)
    );
  });

  const getStatusClass = () => {
    if (recordingStatus === "Recording") return "recording";
    if (recordingStatus === "Saved successfully") return "success";
    if (
      recordingStatus.includes("failed") ||
      recordingStatus.includes("error") ||
      recordingStatus.includes("Unable")
    ) return "error";

    return "neutral";
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>SpeechFlow</h2>
            <span>AI WORKSPACE</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <a href="#dashboard" className="nav-item active">
            <span>▦</span> Dashboard
          </a>
          <a href="#history" className="nav-item">
            <span>▤</span> Transcriptions
          </a>
          <a href="#settings" className="nav-item">
            <span>⚙</span> Settings
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <div className="help-icon">✦</div>
            <strong>Speech intelligence</strong>
            <p>Turn conversations into searchable text.</p>
          </div>
          <div className="sidebar-footer">
            <div className="footer-avatar">Y</div>
            <div>
              <strong>My Workspace</strong>
              <span>Personal account</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / Dashboard</div>
            <h1>Dashboard</h1>
            <p>Manage your recordings and turn speech into insights.</p>
          </div>

          <div className="topbar-right">
            <div className="topbar-date">
              <span>◷</span>
              {new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
              })}
            </div>
            <div className="profile">Y</div>
          </div>
        </header>

        <section className="welcome">
          <div>
            <span className="welcome-tag">YOUR AI TRANSCRIPTION SPACE</span>
            <h2>Good to see you! 👋</h2>
            <p>Capture your ideas, conversations and meetings in real time.</p>
          </div>
          <div className="welcome-decoration">✦</div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon purple">▤</div>
            <span>Total transcriptions</span>
            <strong>{transcriptions.length}</strong>
            <small>Saved in your workspace</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">✓</div>
            <span>Languages available</span>
            <strong>5</strong>
            <small>English, Hindi and more</small>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">◉</div>
            <span>Recording status</span>
            <strong className="stat-status">
              {isRecording ? "Live" : "Ready"}
            </strong>
            <small>{isRecording ? "Microphone active" : "Ready to record"}</small>
          </div>
        </section>

        <section className="recording-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">CREATE</span>
              <h2>Start a new transcription</h2>
              <p>Choose a language and start speaking naturally.</p>
            </div>
            <div className="mic-decoration">🎙</div>
          </div>

          <div className="recording-controls">
            <div className="language-control">
              <label htmlFor="language">Transcription language</label>
              <select
                id="language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={isRecording}
              >
                <option>English</option>
                <option>Hindi</option>
                <option>Marathi</option>
                <option>Gujarati</option>
                <option>Spanish</option>
              </select>
            </div>

            {!isRecording ? (
              <button
                className="record-button"
                onClick={handleStartRecording}
              >
                <span>●</span> Start recording
              </button>
            ) : (
              <button
                className="record-button stop-button"
                onClick={handleStopRecording}
              >
                <span>■</span> Stop & save
              </button>
            )}
          </div>

          <div className="recording-footer">
            <span className={`status-dot ${isRecording ? "pulse" : ""}`}></span>
            <span>Status: <strong>{recordingStatus}</strong></span>
            <span className="secure-note">🔒 Your recordings are saved to your database</span>
          </div>
        </section>

        <section className="transcript-card">
          <div className="section-heading">
            <div>
              <span className="eyebrow">LIVE CAPTURE</span>
              <h2>Live transcription</h2>
            </div>
            <span className={`status-pill ${getStatusClass()}`}>
              {isRecording ? "● Recording live" : recordingStatus}
            </span>
          </div>

          <div className={`transcript-area ${isRecording ? "active-transcript" : ""}`}>
            <div className="transcript-label">
              <span>TRANSCRIPT PREVIEW</span>
              {isRecording && <span className="live-indicator">LIVE</span>}
            </div>

            {liveTranscript ? (
              <p>{liveTranscript}</p>
            ) : (
              <div className="transcript-placeholder">
                <div className="placeholder-mic">🎙</div>
                <p>Your spoken words will appear here...</p>
                <span>Select a language and start recording to begin.</span>
              </div>
            )}
          </div>
        </section>

        <section className="history-card" id="history">
          <div className="history-heading">
            <div>
              <span className="eyebrow">YOUR LIBRARY</span>
              <h2>Recent transcriptions</h2>
              <p>View and manage your saved recordings.</p>
            </div>

            <button className="refresh-button" onClick={fetchTranscriptions}>
              ↻ Refresh
            </button>
          </div>

          <div className="history-toolbar">
            <div className="search-box">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search transcriptions..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <span className="result-count">
              {filteredTranscriptions.length} recordings
            </span>
          </div>

          {loading && <p className="loading-message">Loading transcriptions...</p>}
          {error && <p className="error-message">{error}</p>}

          {!loading && !error && filteredTranscriptions.length === 0 && (
            <div className="empty-state">
              <div>▤</div>
              <h3>{searchTerm ? "No matching recordings" : "No recordings yet"}</h3>
              <p>
                {searchTerm
                  ? "Try another search term."
                  : "Your saved transcriptions will appear here."}
              </p>
            </div>
          )}

          {!loading && !error && filteredTranscriptions.map((item) => (
            <div className="transcription-item" key={item.id}>
              {editingId === item.id ? (
                <div className="edit-form">
                  <label>Recording title</label>
                  <input
                    value={editForm.title}
                    onChange={(event) =>
                      setEditForm({ ...editForm, title: event.target.value })
                    }
                    placeholder="Enter title"
                  />

                  <label>Transcript text</label>
                  <textarea
                    value={editForm.transcript_text}
                    onChange={(event) =>
                      setEditForm({
                        ...editForm,
                        transcript_text: event.target.value
                      })
                    }
                    placeholder="Enter transcript"
                  />

                  <label>Language</label>
                  <input
                    value={editForm.language}
                    onChange={(event) =>
                      setEditForm({ ...editForm, language: event.target.value })
                    }
                    placeholder="Enter language"
                  />

                  <div className="edit-actions">
                    <button
                      className="save-button"
                      onClick={() => handleSave(item.id)}
                    >
                      Save changes
                    </button>
                    <button
                      className="cancel-button"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="transcription-item-top">
                    <div className="recording-file-icon">▤</div>
                    <div className="recording-details">
                      <h3>{item.title}</h3>
                      <div className="recording-meta">
                        <span>{item.language || "Language not specified"}</span>
                        <span>Recording ID: {item.id}</span>
                        {item.created_at && (
                          <span>
                            {new Date(item.created_at).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        className="edit-button"
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        className="delete-button"
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="transcription-text">{item.transcript_text}</p>
                </>
              )}
            </div>
          ))}
        </section>

        <footer className="page-footer">
          <span>SpeechFlow AI · Real-time Speech Intelligence</span>
          <span>Built with React, FastAPI, PostgreSQL & Gemini</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
