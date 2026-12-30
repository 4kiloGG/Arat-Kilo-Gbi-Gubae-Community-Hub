import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/Auth/ProtectedRoute';

import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import BackgroundBlur from './components/Layout/BackgroundBlur';

import HomePage from './pages/HomePage';
import AboutPage from './pages/About';
import DivisionsPage from './pages/DivisionsPage';
import ResourcesPage from './pages/ResourcesPage';
import EventsPage from './pages/EventsPage';
import GalleryPage from './pages/GalleryPage';
import BahreHasabPage from './pages/BahreHasabPage';
import VolunteeringPage from './pages/VolunteeringPage';
import HymnsPage from './pages/HymnsPage';
import BibleStudyPage from './pages/BibleStudyPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';
import FamilyPage from './pages/FamilyPage';
import HawaryatDashboardPage from './pages/HawaryatDashboardPage';
import MediaDashboardPage from './pages/MediaDashboardPage';

export function AppShell() {
  const { signedOut, clearSignedOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (signedOut && location.pathname === '/') {
      clearSignedOut();
    }
  }, [signedOut, location.pathname, clearSignedOut]);

  return (
    <>
      <BackgroundBlur />
      <Navbar />
      <Routes>
        {/* Public routes — never wrapped in ProtectedRoute */}
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/divisions" element={<DivisionsPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/bahre-hasab" element={<BahreHasabPage />} />
        <Route path="/volunteering" element={<VolunteeringPage />} />
        <Route path="/hymns" element={<HymnsPage />} />
        <Route path="/bible-study" element={<BibleStudyPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes — backed by AuthContext mock session */}
        <Route
          path="/family"
          element={
            <ProtectedRoute allowedRoles={['member', 'hawarya', 'media_team']}>
              <FamilyPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/hawaryat"
          element={
            <ProtectedRoute allowedRoles={['hawarya']}>
              <HawaryatDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/media"
          element={
            <ProtectedRoute allowedRoles={['media_team']}>
              <MediaDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppShell />
      </Router>
    </AuthProvider>
  );
}
