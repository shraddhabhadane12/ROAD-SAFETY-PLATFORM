import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { showSuccess } from '../utils/toast';
import MedicalProfileForm from '../components/MedicalProfileForm';
import api from '../utils/api';

const ProfileUpdatePage = () => {
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get('/api/profile');
        setProfileData(response.data.profile);
      } catch (error) {
        // Error toast is automatically displayed by API interceptor

        // If profile not found, redirect to create page
        if (error.response?.status === 404) {
          navigate('/profile/create');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-animated-gradient relative overflow-hidden">
        <div className="absolute top-[-15%] left-[-5%] w-[400px] h-[400px] bg-teal-600/8 rounded-full blur-[120px]" />
        <div className="max-w-3xl mx-auto px-4 py-8 relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <Link to="/dashboard" className="text-gray-500 hover:text-teal-400 transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-2xl font-bold text-white">Update Medical Profile</h1>
          </div>
          <div className="glass-dark rounded-3xl p-6">
            {/* Skeleton loader */}
            <div className="animate-pulse space-y-6">
              <div>
                <div className="h-4 bg-white/5 rounded w-24 mb-2"></div>
                <div className="h-10 bg-white/5 rounded-xl"></div>
              </div>
              <div>
                <div className="h-4 bg-white/5 rounded w-20 mb-2"></div>
                <div className="h-10 bg-white/5 rounded-xl mb-2"></div>
                <div className="h-8 bg-white/[0.03] rounded-lg w-32"></div>
              </div>
              <div>
                <div className="h-4 bg-white/5 rounded w-32 mb-2"></div>
                <div className="h-10 bg-white/5 rounded-xl mb-2"></div>
                <div className="h-8 bg-white/[0.03] rounded-lg w-32"></div>
              </div>
              <div>
                <div className="h-4 bg-white/5 rounded w-32 mb-2"></div>
                <div className="h-10 bg-white/5 rounded-xl mb-2"></div>
                <div className="h-8 bg-white/[0.03] rounded-lg w-32"></div>
              </div>
              <div>
                <div className="h-4 bg-white/5 rounded w-40 mb-2"></div>
                <div className="p-4 border border-white/[0.06] rounded-2xl bg-white/[0.02] space-y-3">
                  <div className="h-10 bg-white/5 rounded-xl"></div>
                  <div className="h-10 bg-white/5 rounded-xl"></div>
                  <div className="h-10 bg-white/5 rounded-xl"></div>
                </div>
              </div>
              <div className="h-12 bg-white/5 rounded-xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return null; // Will redirect to create page
  }

  return <MedicalProfileForm isUpdate={true} initialData={profileData} />;
};

export default ProfileUpdatePage;
