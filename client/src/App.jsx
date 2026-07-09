import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './lib/AuthContext';
import Sidebar from './components/Sidebar';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TrackerPage from './pages/TrackerPage';
import ClientsPage from './pages/ClientsPage';
import ClientDetailPage from './pages/ClientDetailPage';
import AdminUsersPage from './pages/AdminUsersPage';

export default function App() {
  const { user, loading, needsBootstrap } = useAuth();

  if (loading) {
    return <div className="loading-state" style={{ paddingTop: 100 }}>Loading Roster…</div>;
  }

  if (needsBootstrap || !user) {
    return <LoginPage />;
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main">
        <div className="content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/trackers/:key" element={<TrackerPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:id" element={<ClientDetailPage />} />
            <Route
              path="/admin/users"
              element={user.role === 'ADMIN' ? <AdminUsersPage /> : <Navigate to="/" replace />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}
