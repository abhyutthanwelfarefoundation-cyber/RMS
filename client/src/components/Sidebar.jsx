import { NavLink } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export const TRACKERS = [
  { key: 'daily-calling-sheet', name: 'Daily Calling Sheet' },
  { key: 'interview-tracker', name: 'Interview Tracker' },
  { key: 'selection-tracker', name: 'Selection Tracker' },
  { key: 'monthly-performance', name: 'Monthly Performance' },
  { key: 'joining-tracker', name: 'Joining Tracker' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  const initials = (user?.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">Roster</span>
      </div>
      <div className="brand-sub" style={{ padding: '0 10px 18px', marginTop: -14 }}>
        Recruitment tracker
      </div>

      <div className="nav-section-label">Overview</div>
      <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
        <span className="nav-index">•</span> Dashboard
      </NavLink>

      <div className="nav-section-label">Pipeline</div>
      {TRACKERS.map((t, i) => (
        <NavLink key={t.key} to={`/trackers/${t.key}`} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <span className="nav-index">{String(i + 1).padStart(2, '0')}</span> {t.name}
        </NavLink>
      ))}

      <div className="nav-section-label">Clients</div>
      <NavLink to="/clients" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
        <span className="nav-index">•</span> Client Submissions
      </NavLink>

      {user?.role === 'ADMIN' && (
        <>
          <div className="nav-section-label">Admin</div>
          <NavLink to="/admin/users" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <span className="nav-index">•</span> Team Members
          </NavLink>
        </>
      )}

      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar">{initials}</div>
          <div className="user-meta">
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role === 'ADMIN' ? 'Administrator' : 'Recruiter'}</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 6, color: 'var(--sidebar-text)' }} onClick={logout}>
          Sign out
        </button>
      </div>
    </aside>
  );
}
