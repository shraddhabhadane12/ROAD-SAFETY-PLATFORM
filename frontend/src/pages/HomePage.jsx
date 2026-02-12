import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';

// Lazy load the chatbot to avoid impacting initial page load
const ChatBot = lazy(() => import('../components/ChatBot'));

const HomePage = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold text-red-600 mb-4">EmergencyQR</h1>
        <p className="text-xl text-gray-700 mb-8">
          Save Lives with QR Codes - Instant Medical Information During Emergencies
        </p>
      </div>
      
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold mb-4">For Vehicle Owners</h2>
          <p className="text-gray-600 mb-4">
            Create your medical profile and generate a QR code for your vehicle or helmet.
          </p>
          <div className="space-y-2">
            <Link
              to="/register"
              className="block w-full bg-red-600 text-white py-3 px-6 rounded-lg text-center font-semibold hover:bg-red-700 shadow-md hover:shadow-lg transition-all"
              style={{ minHeight: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Register Now
            </Link>
            <Link
              to="/login"
              className="block w-full bg-gray-200 text-gray-800 py-3 px-6 rounded-lg text-center font-semibold hover:bg-gray-300 shadow-md hover:shadow-lg transition-all"
              style={{ minHeight: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              Login
            </Link>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold mb-4">For Authorities</h2>
          <p className="text-gray-600 mb-4">
            Monitor active emergency alerts and coordinate response efforts.
          </p>
          <Link
            to="/authority/login"
            className="block w-full bg-blue-600 text-white py-3 px-6 rounded-lg text-center font-semibold hover:bg-blue-700 shadow-md hover:shadow-lg transition-all"
            style={{ minHeight: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            Authority Login
          </Link>
        </div>
      </div>
      
      <div className="bg-gray-50 p-6 rounded-lg">
        <h3 className="text-xl font-semibold mb-3">How It Works</h3>
        <ol className="list-decimal list-inside space-y-2 text-gray-700">
          <li>Register and create your medical profile with emergency contacts</li>
          <li>Generate a unique QR code and display it on your vehicle</li>
          <li>In case of emergency, anyone can scan the QR code with their phone</li>
          <li>Medical information is displayed instantly and emergency contacts are notified</li>
        </ol>
      </div>

      {/* First Aid Chatbot */}
      <Suspense fallback={null}>
        <ChatBot />
      </Suspense>
    </div>
  );
};

export default HomePage;
