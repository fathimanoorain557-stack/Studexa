const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

async function request(path, options = {}, token = '') {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload;
}

export const loginUser = (credentials) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });

export const registerUser = (details) =>
  request('/auth/register', { method: 'POST', body: JSON.stringify(details) });

export const getAllStudents = (token, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return request(`/students${query ? `?${query}` : ''}`, {}, token);
};

export const createStudent = (data, token) =>
  request('/students', { method: 'POST', body: JSON.stringify(data) }, token);

export const deleteStudent = (id, token) =>
  request(`/students/${id}`, { method: 'DELETE' }, token);

export const updateStudent = (id, data, token) =>
  request(`/students/${id}`, { method: 'PATCH', body: JSON.stringify(data) }, token);
