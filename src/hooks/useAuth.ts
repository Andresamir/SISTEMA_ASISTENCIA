// Singleton de sesión compartida entre todos los componentes
let _isAuthenticated = false;
let _listeners: Array<() => void> = [];

function notifyListeners() {
  _listeners.forEach((fn) => fn());
}

function loadSession() {
  try {
    const sessionData = localStorage.getItem('blas_session');
    if (sessionData) {
      const parsed = JSON.parse(sessionData);
      _isAuthenticated = !!parsed?.isAuthenticated;
    } else {
      _isAuthenticated = false;
    }
  } catch {
    _isAuthenticated = false;
    localStorage.removeItem('blas_session');
  }
}

// Cargar sesión al inicio
loadSession();

import { useState, useEffect } from 'react';

export const useAuth = () => {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const listener = () => forceUpdate((n) => n + 1);
    _listeners.push(listener);
    return () => {
      _listeners = _listeners.filter((l) => l !== listener);
    };
  }, []);

  const login = (username: string, password: string): boolean => {
    if (username === 'AsisPascal' && password === 'IEPascal') {
      const userData = { username, isAuthenticated: true };
      localStorage.setItem('blas_session', JSON.stringify(userData));
      _isAuthenticated = true;
      notifyListeners();
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem('blas_session');
    _isAuthenticated = false;
    notifyListeners();
  };

  return {
    isAuthenticated: _isAuthenticated,
    loading: false,
    login,
    logout,
  };
};
