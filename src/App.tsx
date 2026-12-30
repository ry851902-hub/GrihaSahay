import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExternalPortalModal } from './components/ExternalPortalModal';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ScrollToTop } from './components/ScrollToTop';
import { SiteSearchModal } from './components/SiteSearchModal';
import { TaxSahayChatWidget } from './components/TaxSahayChatWidget';
import { AuthProvider } from './contexts/AuthContext';
import { ChatProvider } from './contexts/ChatContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLogin } from './pages/AdminLogin';
import { AfterSurvey } from './pages/AfterSurvey';
import { Announcements } from './pages/Announcements';
import { AwarenessTools } from './pages/AwarenessTools';
import { BeforeSurvey } from './pages/BeforeSurvey';
import { Feedback } from './pages/Feedback';
import { Home } from './pages/Home';
import { NotFound } from './pages/NotFound';
import { PrivacyPolicy } from './pages/PrivacyPolicy';
import { ReportIssue } from './pages/ReportIssue';
import { TaxGuide } from './pages/TaxGuide';

function AppShell() {
  const { t } = useLanguage();
  const location = useLocation();
  const [portalModalOpen, setPortalModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const openPortalModal = () => setPortalModalOpen(true);
  const closePortalModal = () => setPortalModalOpen(false);
  const openSearch = () => setSearchOpen(true);
  const closeSearch = () => setSearchOpen(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-transparent text-[#1C1F24]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-[#0F2744] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {t.nav.skipToContent}
      </a>
      <ScrollToTop />
      <Navbar onOpenSearch={openSearch} />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div key={location.pathname} className="route-fade">
          <Routes>
            <Route path="/" element={<Home onOpenPortalModal={openPortalModal} />} />
            <Route path="/guide" element={<TaxGuide onOpenPortalModal={openPortalModal} />} />
            <Route
              path="/announcements"
              element={<Announcements onOpenPortalModal={openPortalModal} />}
            />
            <Route path="/survey/before" element={<BeforeSurvey />} />
            <Route path="/survey/after" element={<AfterSurvey />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/poster" element={<AwarenessTools />} />
            <Route
              path="/privacy"
              element={<PrivacyPolicy onOpenPortalModal={openPortalModal} />}
            />
            <Route path="/report" element={<ReportIssue />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </main>
      <Footer onOpenPortalModal={openPortalModal} />
      <ExternalPortalModal open={portalModalOpen} onClose={closePortalModal} />
      <SiteSearchModal open={searchOpen} onClose={closeSearch} />
      <TaxSahayChatWidget />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <ChatProvider>
            <BrowserRouter>
              <AppShell />
            </BrowserRouter>
          </ChatProvider>
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
