import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { showSuccess } from '../utils/toast';
import api from '../utils/api';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    if (!formData.name || !formData.email || !formData.phone || !formData.password || !formData.confirmPassword) {
      setError(language === 'en' ? 'Please fill in all fields' : 'कृपया सर्व फील्ड भरा');
      return false;
    }
    if (formData.password.length < 6) {
      setError(language === 'en' ? 'Password must be at least 6 characters' : 'पासवर्ड किमान 6 अक्षरांचा असावा');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError(language === 'en' ? 'Passwords do not match' : 'पासवर्ड जुळत नाहीत');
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
      const res = await api.post('/api/auth/register', formData);
      localStorage.setItem('token', res.data.token);
      showSuccess(language === 'en' ? 'Registration successful!' : 'नोंदणी यशस्वी!');
      navigate('/profile/create');
    } catch (err) {
      setError(err.response?.data?.error?.message || (language === 'en' ? 'Registration failed' : 'नोंदणी अयशस्वी'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-animated-gradient flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Orbs */}
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-amber-600/8 rounded-full blur-[120px]" />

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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold text-white mb-1">{t('register', language)}</h1>
            <p className="text-gray-500 text-sm">{language === 'en' ? 'Create your emergency profile' : 'तुमचे इमर्जन्सी प्रोफाइल तयार करा'}</p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-4 py-3 mb-6 text-sm font-medium animate-fade-in">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t('fullName', language)}</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder={language === 'en' ? 'Enter your full name' : 'तुमचे पूर्ण नाव प्रविष्ट करा'}
              />
            </div>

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
              <label className="block text-sm font-medium text-gray-400 mb-2">{t('phone', language)}</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder={language === 'en' ? 'Enter your phone number' : 'तुमचा फोन नंबर प्रविष्ट करा'}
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
                placeholder={language === 'en' ? 'Create a password' : 'पासवर्ड तयार करा'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t('confirmPassword', language)}</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="input-dark w-full"
                placeholder={language === 'en' ? 'Confirm your password' : 'तुमचा पासवर्ड पुष्टी करा'}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full font-bold text-lg py-4 rounded-2xl shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 mt-2 ${loading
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
                  {language === 'en' ? 'Creating...' : 'तयार करत आहे...'}
                </span>
              ) : (
                t('register', language)
              )}
            </button>
          </form>

          {/* Links */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-gray-500 text-sm">
              {language === 'en' ? 'Already have an account? ' : 'आधीच खाते आहे? '}
              <Link to="/login" className="text-emerald-400 font-semibold hover:text-emerald-300 transition-colors">
                {t('login', language)}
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

export default RegisterPage;
