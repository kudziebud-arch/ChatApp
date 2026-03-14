import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import {
  register,
  login,
  fetchMessages,
  getMe,
  updateMe,
  uploadAvatar,
  searchUsers,
  uploadFileMessage
} from './api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const SOCKET_URL = API_URL;
const ROOMS = ['general', 'gaming', 'music', 'coding'];

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [currentRoom, setCurrentRoom] = useState('general');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [profile, setProfile] = useState(null);
  const [bioDraft, setBioDraft] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const EMOJIS = ['😀', '😂', '😍', '🙌', '🔥', '👍', '😎', '🤔', '😭', '🎉', '❤️', '🙏'];

  useEffect(() => {
    if (!token) return;

    const s = io(SOCKET_URL, {
      auth: { token }
    });
    setSocket(s);

    s.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    s.on('new_message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    s.on('online_users', (payload) => {
      setOnlineUsers(payload || []);
    });

    s.emit('join_room', currentRoom);

    return () => {
      s.disconnect();
    };
  }, [token]);

  useEffect(() => {
    if (!token || !socket) return;

    setLoadingMessages(true);
    socket.emit('join_room', currentRoom);
    fetchMessages(token, currentRoom)
      .then((data) => {
        if (Array.isArray(data)) {
          setMessages(data);
        } else {
          console.error('Failed to load messages', data);
        }
      })
      .finally(() => setLoadingMessages(false));
  }, [token, socket, currentRoom]);

  useEffect(() => {
    if (!token) return;
    getMe(token).then((data) => {
      if (data && data.username) {
        setProfile(data);
        setBioDraft(data.bio || '');
      }
    });
  }, [token]);

  const handleRegister = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = {
      username: form.get('username'),
      email: form.get('email'),
      password: form.get('password')
    };
    const res = await register(payload);
    if (res.token) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
    } else {
      alert(res.message || 'Registration failed');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const payload = {
      emailOrUsername: form.get('emailOrUsername'),
      password: form.get('password')
    };
    const res = await login(payload);
    if (res.token) {
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
    } else {
      alert(res.message || 'Login failed');
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!socket || !text.trim()) return;
    socket.emit('send_message', { text, room: currentRoom });
    setText('');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setMessages([]);
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
  };

  const handleSaveBio = async (e) => {
    e.preventDefault();
    if (!token) return;
    const updated = await updateMe(token, { bio: bioDraft });
    if (updated && updated.username) {
      setProfile(updated);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setAvatarUploading(true);
    try {
      const updated = await uploadAvatar(token, file);
      if (updated && updated.username) {
        setProfile(updated);
      }
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!token || !searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    const results = await searchUsers(token, searchTerm.trim());
    if (Array.isArray(results)) {
      setSearchResults(results);
    }
  };

  const insertEmoji = (emoji) => {
    setText((prev) => (prev || '') + emoji);
  };

  const handleFileButtonClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    try {
      const msg = await uploadFileMessage(token, file, currentRoom, '');
      if (msg && msg._id) {
        setMessages((prev) => [...prev, msg]);
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleRecording = async () => {
    if (isRecording) {
      const recorder = mediaRecorderRef.current;
      if (recorder) recorder.stop();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !token) {
      alert('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], 'voice-message.webm', { type: 'audio/webm' });
        const duration = Math.round(blob.size / 2000);
        const msg = await uploadFileMessage(token, file, currentRoom, '');
        if (msg && msg._id) {
          setMessages((prev) => [...prev, msg]);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      mediaRecorder.addEventListener('stop', () => {
        setIsRecording(false);
        stream.getTracks().forEach((t) => t.stop());
      });
    } catch (err) {
      console.error('Error starting recording', err);
      alert('Could not start recording.');
    }
  };

  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create an account'}</h2>
          {mode === 'register' ? (
            <form onSubmit={handleRegister} className="auth-form">
              <input name="username" placeholder="Username" required />
              <input name="email" placeholder="Email" type="email" required />
              <input name="password" placeholder="Password" type="password" required />
              <button type="submit">Register</button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="auth-form">
              <input
                name="emailOrUsername"
                placeholder="Email or Username"
                required
              />
              <input name="password" placeholder="Password" type="password" required />
              <button type="submit">Login</button>
            </form>
          )}
          <p className="auth-toggle">
            {mode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <header className="chat-header">
        <div>
          <h2>MERN Chat</h2>
          {user && <span className="chat-username">Logged in as {user.username}</span>}
        </div>
        <div className="chat-header-right">
          {profile && (
            <div className="profile-mini">
              <label className="avatar-wrapper">
                {profile.avatarUrl ? (
                  <img
                    src={`${API_URL}${profile.avatarUrl}`}
                    alt="avatar"
                    className="avatar-img"
                  />
                ) : (
                  <div className="avatar-placeholder">
                    {profile.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  disabled={avatarUploading}
                  style={{ display: 'none' }}
                />
              </label>
              <form onSubmit={handleSaveBio} className="profile-bio-form">
                <input
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  placeholder="Add a short bio"
                />
              </form>
            </div>
          )}
        </div>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </header>

      <main className="chat-main">
        <aside className="chat-sidebar">
          <div className="sidebar-section">
            <h3>Rooms</h3>
            <ul className="room-list">
              {ROOMS.map((room) => (
                <li key={room}>
                  <button
                    type="button"
                    className={
                      room === currentRoom ? 'room-btn room-btn-active' : 'room-btn'
                    }
                    onClick={() => setCurrentRoom(room)}
                  >
                    #{room}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="sidebar-section">
            <h3>Search users</h3>
            <form onSubmit={handleSearchSubmit} className="search-form">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by username"
              />
            </form>
            <ul className="search-results">
              {searchResults.map((u) => (
                <li key={u._id || u.username} className="search-result-item">
                  {u.avatarUrl ? (
                    <img
                      src={`${API_URL}${u.avatarUrl}`}
                      alt=""
                      className="avatar-img avatar-img-sm"
                    />
                  ) : (
                    <div className="avatar-placeholder avatar-img-sm">
                      {u.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span>{u.username}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sidebar-section">
            <h3>Online</h3>
            <ul className="online-list">
              {onlineUsers.map((u) => (
                <li key={u.id} className="online-item">
                  <span className="online-dot" />
                  <span>{u.username}</span>
                </li>
              ))}
              {onlineUsers.length === 0 && (
                <li className="muted small">Nobody online yet</li>
              )}
            </ul>
          </div>
        </aside>

        <section className="chat-content">
          <div className="chat-messages">
            {loadingMessages && <p className="muted">Loading messages…</p>}
            {messages.map((m) => (
              <div
                key={m._id}
                className={
                  m.sender && user && m.sender.username === user.username
                    ? 'message message-own'
                    : 'message'
                }
              >
                <div className="message-meta">
                  <strong>{m.sender?.username || 'Unknown'}</strong>
                  <span className="message-time">
                    {new Date(m.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <div className="message-text">
                  {(!m.type || m.type === 'text') && m.text}
                  {m.type === 'file' && (
                    <div className="message-file">
                      {m.fileType && m.fileType.startsWith('image/') ? (
                        <img
                          src={`${API_URL}${m.fileUrl}`}
                          alt={m.fileName || 'attachment'}
                          className="message-image"
                        />
                      ) : (
                        <a
                          href={`${API_URL}${m.fileUrl}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {m.fileName || 'Download file'}
                        </a>
                      )}
                    </div>
                  )}
                  {m.type === 'audio' && (
                    <audio controls src={`${API_URL}${m.audioUrl}`} />
                  )}
                </div>
              </div>
            ))}
            {!loadingMessages && messages.length === 0 && (
              <p className="muted">No messages yet in this room. Say hi!</p>
            )}
          </div>

          <form onSubmit={handleSend} className="chat-input-row">
            <div className="chat-input-left">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowEmojiPicker((v) => !v)}
              >
                😊
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={handleFileButtonClick}
              >
                📎
              </button>
              <button
                type="button"
                className={`icon-btn ${isRecording ? 'icon-btn-recording' : ''}`}
                onClick={handleToggleRecording}
              >
                🎤
              </button>
            </div>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message #${currentRoom}...`}
            />
            <button type="submit">Send</button>
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </form>

          {showEmojiPicker && (
            <div className="emoji-picker">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="emoji-btn"
                  onClick={() => insertEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;

