const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const register = (data) =>
  fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then((r) => r.json());

export const login = (data) =>
  fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then((r) => r.json());

export const fetchMessages = (token, room) => {
  const params = room ? `?room=${encodeURIComponent(room)}` : '';
  return fetch(`${API_URL}/api/messages${params}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }).then((r) => r.json());
};

export const getMe = (token) =>
  fetch(`${API_URL}/api/users/me`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }).then((r) => r.json());

export const updateMe = (token, data) =>
  fetch(`${API_URL}/api/users/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(data)
  }).then((r) => r.json());

export const uploadAvatar = (token, file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  return fetch(`${API_URL}/api/users/me/avatar`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: formData
  }).then((r) => r.json());
};

export const searchUsers = (token, q) => {
  const params = q ? `?q=${encodeURIComponent(q)}` : '';
  return fetch(`${API_URL}/api/users/search${params}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }).then((r) => r.json());
};

export const uploadFileMessage = (token, file, room, text) => {
  const formData = new FormData();
  formData.append('file', file);
  if (room) formData.append('room', room);
  if (text) formData.append('text', text);

  return fetch(`${API_URL}/api/messages/file`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`
    },
    body: formData
  }).then((r) => r.json());
};


