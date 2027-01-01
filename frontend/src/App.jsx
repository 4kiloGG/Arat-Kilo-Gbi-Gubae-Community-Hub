import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';
import BackgroundBlur from './components/Layout/BackgroundBlur';

import HomePage from './pages/HomePage';
import ResourcesPage from './pages/ResourcesPage';
import GalleryPage from './pages/GalleryPage';
import BahreHasabPage from './pages/BahreHasabPage';
import ContactPage from './pages/ContactPage';
import BibleStudyPage from './pages/BibleStudyPage';
import EventsPage from './pages/EventsPage';

export default function App() {
  return (
    <Router>
      <BackgroundBlur />
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/bahre-hasab" element={<BahreHasabPage />} />
        <Route path="/bible-study" element={<BibleStudyPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Footer />
    </Router>
  );
}
