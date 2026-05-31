import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage       from './pages/LoginPage.jsx';
import SortPartnerPage from './pages/SortPartnerPage.jsx';
import api             from './api/client.js';

export default function App() {
  const [authState, setAuthState] = useState({
    checked: false,
    authenticated: false,
    user: null,
  });

  // Check session on first load
  useEffect(() => {
    api.get('/auth/check')
      .then(res => setAuthState({
        checked:       true,
        authenticated: res.data.authenticated,
        user:          res.data.user || null,
      }))
      .catch(() => setAuthState({ checked: true, authenticated: false, user: null }));
  }, []);

  if (!authState.checked) {
    return (
      <div className="spinner-wrap" style={{ marginTop: 80 }}>
        <div className="spinner" />
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>

        {/* Public */}
        <Route
          path="/login"
          element={
            authState.authenticated
              ? <Navigate to="/" replace />
              : <LoginPage onLogin={(user) =>
                  setAuthState({ checked: true, authenticated: true, user })
                } />
          }
        />

        {/* Protected */}
        <Route
          path="/"
          element={
            authState.authenticated
              ? <SortPartnerPage
                  user={authState.user}
                  onLogout={() => setAuthState({ checked: true, authenticated: false, user: null })}
                />
              : <Navigate to="/login" replace />
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </BrowserRouter>
  );
}
