import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { useAuth } from './context/AuthContext';
import { Spinner } from './components/ui';

import Login from './pages/auth/Login';
import RegisterVet from './pages/auth/RegisterVet';
import VerifyEmail from './pages/auth/VerifyEmail';
import ForgotPassword from './pages/auth/ForgotPassword';

import VetDashboard from './pages/vet/VetDashboard';
import VetQueue from './pages/vet/VetQueue';
import VetCase from './pages/vet/VetCase';
import VetReviews from './pages/vet/VetReviews';
import VetProfile from './pages/vet/VetProfile';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminInstructions from './pages/admin/AdminInstructions';
import AdminDiseases from './pages/admin/AdminDiseases';
import AdminModels from './pages/admin/AdminModels';
import AdminPages from './pages/admin/AdminPages';
import AdminAudit from './pages/admin/AdminAudit';

export default function App() {
  const { status, user, error, retry } = useAuth();

  if (status === 'loading') {
    return (
      <div className="center-page">
        <div style={{ textAlign: 'center' }}>
          <Spinner />
          {error && (
            <>
              <p className="muted">{error.friendly || error.message}</p>
              <button className="btn-outline" onClick={retry}>Try again</button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (status === 'out') {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<RegisterVet />} />
        <Route path="/verify" element={<VerifyEmail />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const isAdmin = user.role === 'admin';
  return (
    <Layout>
      <Routes>
        {isAdmin ? (
          <>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/instructions" element={<AdminInstructions />} />
            <Route path="/admin/diseases" element={<AdminDiseases />} />
            <Route path="/admin/models" element={<AdminModels />} />
            <Route path="/admin/pages" element={<AdminPages />} />
            <Route path="/admin/audit" element={<AdminAudit />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </>
        ) : (
          <>
            <Route path="/vet" element={<VetDashboard />} />
            <Route path="/vet/queue" element={<VetQueue />} />
            <Route path="/vet/cases/:id" element={<VetCase />} />
            <Route path="/vet/reviews" element={<VetReviews />} />
            <Route path="/vet/profile" element={<VetProfile />} />
            <Route path="*" element={<Navigate to="/vet" replace />} />
          </>
        )}
      </Routes>
    </Layout>
  );
}
