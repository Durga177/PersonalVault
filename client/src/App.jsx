import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { PageLoader } from './components/common/ui.jsx';
import Layout from './components/common/Layout.jsx';
import ResourcePage from './components/common/ResourcePage.jsx';
import { Login, Register, VerifyOtp, ForgotPassword, ResetPassword } from './pages/Auth/Auth.jsx';
import Dashboard from './pages/Dashboard/Dashboard.jsx';
import Timeline from './pages/Timeline/Timeline.jsx';
import Settings from './pages/Settings/Settings.jsx';
import ImageToPdf from './pages/Utilities/ImageToPdf.jsx';
import InternshipDetail from './pages/Internships/InternshipDetail.jsx';
import ProjectDetail from './pages/Projects/ProjectDetail.jsx';
import SharedProject from './pages/Shared/SharedProject.jsx';
import { certificatesCfg, resumesCfg, internshipsCfg, projectsCfg, eventsCfg, linksCfg } from './pages/resourceConfigs.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoader />;
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
}
function Public({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/shared/:token" element={<SharedProject />} />
      <Route path="/login" element={<Public><Login /></Public>} />
      <Route path="/register" element={<Public><Register /></Public>} />
      <Route path="/verify" element={<Public><VerifyOtp /></Public>} />
      <Route path="/forgot-password" element={<Public><ForgotPassword /></Public>} />
      <Route path="/reset-password" element={<Public><ResetPassword /></Public>} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="certificates" element={<ResourcePage key="c" cfg={certificatesCfg} />} />
        <Route path="resumes" element={<ResourcePage key="r" cfg={resumesCfg} />} />
        <Route path="internships" element={<ResourcePage key="i" cfg={internshipsCfg} />} />
        <Route path="internships/:id" element={<InternshipDetail />} />
        <Route path="projects" element={<ResourcePage key="p" cfg={projectsCfg} />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="events" element={<ResourcePage key="e" cfg={eventsCfg} />} />
        <Route path="timeline" element={<Timeline />} />
        <Route path="links" element={<ResourcePage key="l" cfg={linksCfg} />} />
        <Route path="tools/image-to-pdf" element={<ImageToPdf />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
