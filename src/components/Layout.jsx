import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VET_LINKS = [
  ['/vet', 'Dashboard'],
  ['/vet/queue', 'Review queue'],
  ['/vet/reviews', 'My reviews'],
  ['/vet/profile', 'My profile'],
];

const ADMIN_LINKS = [
  ['/admin', 'Dashboard'],
  ['/admin/users', 'Users & vets'],
  ['/admin/instructions', 'Instructions'],
  ['/admin/diseases', 'Diseases'],
  ['/admin/models', 'Model versions'],
  ['/admin/pages', 'App pages'],
  ['/admin/audit', 'Activity log'],
];

export default function Layout({ children }) {
  const { user, vetProfile, logout } = useAuth();
  const admin = user.role === 'admin';
  const links = admin ? ADMIN_LINKS : VET_LINKS;
  const pendingApproval = user.role === 'vet' && vetProfile && !vetProfile.is_approved;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">🐶 DogSkin<small>{admin ? 'Admin portal' : 'Vet portal'}</small></div>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/vet' || to === '/admin'}
            className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            {label}
          </NavLink>
        ))}
        <div className="nav-spacer" />
        <div className="small muted" style={{ padding: '0 12px 8px' }}>{user.full_name}<br />{user.email}</div>
        <button className="btn-outline btn-sm" onClick={logout}>Sign out</button>
      </aside>
      <main className="main">
        {pendingApproval && (
          <div className="alert alert-info">
            Your vet account is waiting for admin approval. You can fill in your profile now; cases appear once you are approved.
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
