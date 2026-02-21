import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { showSuccess } from '../utils/toast';
import api from '../utils/api';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const LoginPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    if (!formData.email || !formData.password) {
      setError(language === 'en' ? 'Please fill in all fields' : 'कृपया सर्व फील्ड भरा');
      return false;
    }
    return true;
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', formData);
      localStorage.setItem('token', res.data.token);
      showSuccess(language === 'en' ? 'Login successful!' : 'लॉगिन यशस्वी!');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error?.message || (language === 'en' ? 'Login failed' : 'लॉगिन अयशस्वी'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-animated-gradient flex items-center justify-center px-4 relative overflow-hidden">
      {/* Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-amber-600/8 rounded-full blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        {/* Language Switcher */}
        <div className="flex justify-end mb-4 animate-fade-in">
          <LanguageSwitcher />
        </div>

        {/* Card */}
        <div className="glass-dark rounded-3xl p-8 animate-fade-in-up">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-emerald-600/25">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold text-white mb-1">{t('login', language)}</h1>
            <p className="text-gray-500 text-sm">{language === 'en' ? 'Sign in to your account' : 'तुमच्या खात्यात साइन इन करा'}</p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-4 py-3 mb-6 text-sm font-medium animate-fade-in">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t('email', language)}</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder={language === 'en' ? 'Enter your email' : 'तुमचा ईमेल प्रविष्ट करा'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t('password', language)}</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder={language === 'en' ? 'Enter your password' : 'तुमचा पासवर्ड प्रविष्ट करा'}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold text-lg py-4 rounded-2xl shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${loading
                ? 'bg-gray-700 cursor-not-allowed text-gray-400'
                : 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white hover:brightness-110 shadow-emerald-600/25 focus:ring-emerald-500'
                }`}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {language === 'en' ? 'Signing in...' : 'साइन इन करत आहे...'}
                </span>
              ) : (
                t('login', language)
              )}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-gray-500 text-sm">
              {language === 'en' ? "Don't have an account? " : 'खाते नाही? '}
              <Link to="/register" className="text-emerald-400 font-semibold hover:text-emerald-300 transition-colors">
                {t('register', language)}
              </Link>
            </p>
            <Link to="/" className="text-sm text-gray-600 hover:text-gray-400 transition-colors inline-block">
              ← {language === 'en' ? 'Back to Home' : 'मुख्यपृष्ठावर परत'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
