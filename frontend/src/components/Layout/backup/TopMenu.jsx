import api from '../../api/client.js';

export default function TopMenu({ user, onLogout }) {
  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      onLogout();
    }
  };

  const displayName = user?.name || user?.emailid || 'Admin';

  return (
    <nav className="top-menu">
      <h1>📋 Sort Partner Panel</h1>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span className="user-info">👤 {displayName}</span>
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
}
