import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-6">Update Medical Profile</h1>
        <div className="bg-white p-6 rounded-lg shadow-md">
          {/* Skeleton loader */}
          <div className="animate-pulse space-y-6">
            {/* Blood Type Skeleton */}
            <div>
              <div className="h-4 bg-gray-200 rounded w-24 mb-2"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
            
            {/* Allergies Skeleton */}
            <div>
              <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
              <div className="h-10 bg-gray-200 rounded mb-2"></div>
              <div className="h-8 bg-gray-100 rounded w-32"></div>
            </div>
            
            {/* Medications Skeleton */}
            <div>
              <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
              <div className="h-10 bg-gray-200 rounded mb-2"></div>
              <div className="h-8 bg-gray-100 rounded w-32"></div>
            </div>
            
            {/* Conditions Skeleton */}
            <div>
              <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
              <div className="h-10 bg-gray-200 rounded mb-2"></div>
              <div className="h-8 bg-gray-100 rounded w-32"></div>
            </div>
            
            {/* Emergency Contacts Skeleton */}
            <div>
              <div className="h-4 bg-gray-200 rounded w-40 mb-2"></div>
              <div className="p-4 border border-gray-200 rounded-md bg-gray-50 space-y-3">
                <div className="h-10 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            </div>
            
            {/* Submit Button Skeleton */}
            <div className="h-12 bg-gray-200 rounded"></div>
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
