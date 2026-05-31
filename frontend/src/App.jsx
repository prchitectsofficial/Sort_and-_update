import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SortPartnerPage from './pages/SortPartnerPage.jsx';

// Login removed — app opens directly to the main page
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"  element={<SortPartnerPage />} />
        <Route path="*"  element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
