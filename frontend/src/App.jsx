import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Import protected route wrappers (small, keep in main bundle)
import ProtectedRoute from './components/ProtectedRoute';
import AuthorityProtectedRoute from './components/AuthorityProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Lazy load page components for code splitting
const HomePage = lazy(() => import('./pages/HomePage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MedicalProfilePage = lazy(() => import('./pages/MedicalProfilePage'));
const ProfileUpdatePage = lazy(() => import('./pages/ProfileUpdatePage'));
const EmergencyPage = lazy(() => import('./pages/EmergencyPageClean'));
const AuthorityLoginPage = lazy(() => import('./pages/AuthorityLoginPage'));
const AuthorityDashboardPage = lazy(() => import('./pages/AuthorityDashboardPage'));
const FirstAidManualPage = lazy(() => import('./pages/FirstAidManualPage'));

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-[#0A0F1A]">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
  </div>
);

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#0A0F1A] flex flex-col">
        <Navbar />
        <div className="flex-grow pt-16">
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/emergency/:token" element={<EmergencyPage />} />
              <Route path="/authority/login" element={<AuthorityLoginPage />} />
              <Route path="/first-aid" element={<FirstAidManualPage />} />

              {/* Protected user routes */}
              <Route
                path="/profile/create"
                element={
                  <ProtectedRoute>
                    <MedicalProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile/update"
                element={
                  <ProtectedRoute>
                    <ProfileUpdatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected authority routes */}
              <Route
                path="/authority/dashboard"
                element={
                  <AuthorityProtectedRoute>
                    <AuthorityDashboardPage />
                  </AuthorityProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </div>
        <Footer />

        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </div>
    </Router>
  );
}

export default App;
