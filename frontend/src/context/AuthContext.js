import React, { createContext, useContext, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Connect the socket synchronously on first render so child pages can subscribe immediately
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (stored && token) {
      connectSocket(token);
      return JSON.parse(stored);
    }
    return null;
  });
  const [loading, setLoading] = useState(false);

  async function authenticate(path, payload, fallback) {
    setLoading(true);
    try {
      const { data } = await api.post(path, payload);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      connectSocket(data.token);
      setUser(data.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorMessage(err, fallback) };
    } finally {
      setLoading(false);
    }
  }

  const login = (email, password) => authenticate('/auth/login', { email, password }, 'Login failed');
  const register = (payload) => authenticate('/auth/register', payload, 'Registration failed');

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    disconnectSocket();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, register, logout, loading }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
