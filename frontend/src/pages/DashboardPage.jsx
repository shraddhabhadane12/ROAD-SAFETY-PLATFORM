import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import QRCodeDisplay from '../components/QRCodeDisplay';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleUpdateProfile = () => {
    navigate('/profile/update');
  };

  return (
    <div className="min-h-screen bg-animated-gradient relative overflow-hidden">
      {/* Ambient orbs */}
      <div className="absolute top-[-15%] left-[-5%] w-[400px] h-[400px] bg-emerald-600/8 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-15%] right-[-5%] w-[400px] h-[400px] bg-amber-600/8 rounded-full blur-[120px]" />

      {/* Top Navigation */}
      <nav className="relative z-10 border-b border-white/5">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/" className="flex items-center gap-2 group">
                <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/20">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <span className="text-white font-bold text-lg hidden sm:inline group-hover:text-gray-300 transition-colors">ResQ</span>
              </Link>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSwitcher />
              <button
                onClick={handleUpdateProfile}
                className="flex items-center gap-2 bg-white/5 border border-white/10 text-gray-300 py-2.5 px-4 rounded-xl hover:bg-white/10 hover:border-emerald-500/30 transition-all duration-300 font-medium text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span className="hidden sm:inline">{language === 'en' ? 'Update Profile' : 'प्रोफाइल अपडेट'}</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 py-2.5 px-4 rounded-xl hover:bg-red-500/20 hover:border-red-500/30 transition-all duration-300 font-medium text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline">{t('logout', language)}</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Page Title */}
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
            {language === 'en' ? 'Your Dashboard' : 'तुमचे डॅशबोर्ड'}
          </h1>
          <p className="text-gray-400">
            {language === 'en' ? 'Manage your QR code and medical profile' : 'तुमचा QR कोड आणि वैद्यकीय प्रोफाइल व्यवस्थापित करा'}
          </p>
        </div>

        {/* QR Code Card */}
        <div className="animate-fade-in-up delay-200 glass-dark rounded-3xl p-6 sm:p-8 mb-6">
          <QRCodeDisplay />
        </div>

        {/* Quick Actions */}
        <div className="animate-fade-in-up delay-400 grid sm:grid-cols-2 gap-4">
          <button
            onClick={handleUpdateProfile}
            className="group glass-dark rounded-2xl p-5 text-left hover:bg-white/[0.06] hover:border-emerald-500/20 transition-all duration-300 card-hover"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">
                  {language === 'en' ? 'Update Medical Profile' : 'वैद्यकीय प्रोफाइल अपडेट करा'}
                </h3>
                <p className="text-sm text-gray-500">
                  {language === 'en' ? 'Edit your medical info & contacts' : 'तुमची वैद्यकीय माहिती आणि संपर्क संपादित करा'}
                </p>
              </div>
            </div>
          </button>

          <Link
            to="/"
            className="group glass-dark rounded-2xl p-5 text-left hover:bg-white/[0.06] hover:border-emerald-500/20 transition-all duration-300 card-hover block"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/20 group-hover:shadow-violet-500/40 transition-shadow">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">
                  {language === 'en' ? 'Back to Home' : 'मुख्यपृष्ठावर परत'}
                </h3>
                <p className="text-sm text-gray-500">
                  {language === 'en' ? 'Return to the main page' : 'मुख्य पृष्ठावर परत जा'}
                </p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
