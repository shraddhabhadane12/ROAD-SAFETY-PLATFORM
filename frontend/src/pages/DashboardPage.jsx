import React from 'react';
import { useNavigate } from 'react-router-dom';
import QRCodeDisplay from '../components/QRCodeDisplay';

const DashboardPage = () => {
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };
  
  const handleUpdateProfile = () => {
    navigate('/profile/update');
  };
  
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">User Dashboard</h1>
        <div className="flex gap-2">
          <button
            onClick={handleUpdateProfile}
            className="bg-blue-600 text-white py-2 px-4 rounded-lg shadow-md hover:bg-blue-700 hover:shadow-lg transition-all font-semibold"
            style={{ minHeight: '44px' }}
          >
            Update Profile
          </button>
          <button
            onClick={handleLogout}
            className="bg-gray-200 text-gray-800 py-2 px-4 rounded-lg shadow-md hover:bg-gray-300 hover:shadow-lg transition-all font-semibold"
            style={{ minHeight: '44px' }}
          >
            Logout
          </button>
        </div>
      </div>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <QRCodeDisplay />
      </div>
    </div>
  );
};

export default DashboardPage;
