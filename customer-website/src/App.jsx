import React, { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Layout from './components/Layout';
import SplashIntro from './components/SplashIntro';
import { CourtProvider } from './context/CourtContext';
import HomePage from './pages/HomePage';
import BookSlotPage from './pages/BookSlotPage';
import CustomerDetailsPage from './pages/CustomerDetailsPage';
import ConfirmationPage from './pages/ConfirmationPage';
import MyBookingsPage from './pages/MyBookingsPage';
import GalleryPage from './pages/GalleryPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import {
  CustomerForgotPasswordPage,
  CustomerLoginPage,
  CustomerRegisterPage,
} from './pages/AuthPages';

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('jsk_splash_seen') !== '1';
    } catch {
      return true;
    }
  });

  const handleSplashDone = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem('jsk_splash_seen', '1');
    } catch {
      // ignore storage issues
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <CourtProvider>
        <SplashIntro visible={showSplash} onComplete={handleSplashDone} />
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<CustomerLoginPage />} />
              <Route path="/register" element={<CustomerRegisterPage />} />
              <Route path="/forgot-password" element={<CustomerForgotPasswordPage />} />
              <Route path="/book" element={<BookSlotPage />} />
              <Route path="/checkout" element={<CustomerDetailsPage />} />
              <Route path="/confirmation" element={<ConfirmationPage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </CourtProvider>
    </MotionConfig>
  );
}
