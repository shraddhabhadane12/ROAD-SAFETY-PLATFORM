import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../utils/api';
import PhotoCapture from '../components/PhotoCapture';

const EmergencyPage = () => {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [emergencyData, setEmergencyData] = useState(null);
  
  // Alert trigger states
  const [alertLoading, setAlertLoading] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState(null);
  const [alertError, setAlertError] = useState(null);
  const [locationError, setLocationError] = useState(null);
  
  // Photo capture states
  const [showPhotoCapture, setShowPhotoCapture] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [photoError, setPhotoError] = useState(null);
  
  // Photo report states
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(null);
  const [reportError, setReportError] = useState(null);
  
  // Retry states - Task 10.3
  const [retryLoading, setRetryLoading] = useState(false);
  const [retryError, setRetryError] = useState(null);

  useEffect(() => {
    const fetchEmergencyInfo = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get(`/api/qr/emergency/${token}`);
        setEmergencyData(response.data);
      } catch (err) {
        setError(err.response?.data?.error?.message || 'Invalid QR token or unable to fetch emergency information');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchEmergencyInfo();
    }
  }, [token]);

  const handleEmergencyAlert = async () => {
    // Show photo capture component
    setShowPhotoCapture(true);
    setAlertError(null);
    setLocationError(null);
    setPhotoError(null);
  };
  
  const handlePhotoCapture = (photo) => {
    console.log('📥 EmergencyPage received photo:', {
      hasPhoto: !!photo,
      hasImageData: !!photo?.imageData,
      imageDataLength: photo?.imageData?.length || 0,
      imageDataPrefix: photo?.imageData?.substring(0, 50) || '',
      size: photo?.size,
      sizeType: typeof photo?.size,
      hasGPS: !!photo?.metadata?.gps,
      gpsLat: photo?.metadata?.gps?.latitude,
      gpsLng: photo?.metadata?.gps?.longitude,
      allKeys: photo ? Object.keys(photo) : []
    });
    setCapturedPhoto(photo);
    setPhotoError(null);
  };
  
  const handlePhotoError = (errorMsg) => {
    setPhotoError(errorMsg);
  };
  
  const handleSubmitReport = async () => {
    if (!capturedPhoto) {
      setReportError('Photo is required to submit the report');
      return;
    }
    
    console.log('Submitting report with photo:', {
      hasPhoto: !!capturedPhoto,
      photoSize: capturedPhoto.size,
      photoSizeType: typeof capturedPhoto.size,
      photoKeys: Object.keys(capturedPhoto),
      hasGps: !!capturedPhoto.metadata?.gps,
      gpsKeys: capturedPhoto.metadata?.gps ? Object.keys(capturedPhoto.metadata.gps) : []
    });
    
    // Task 10.3: Show "Sending report..." during transmission
    // Requirement 3.5, 6.6: Loading state during report transmission
    setReportLoading(true);
    setReportError(null);
    
    try {
      // Task 10.2: Submit photo report with validation
      // Requirements 3.1, 3.2, 3.3, 3.4: Create report with photo and GPS, distribute to authorities and contacts
      // Note: Backend will look up userId from qrCodeId, so we don't need to send it
      const reportResponse = await api.post('/api/emergency/photo-report', {
        qrCodeId: token,
        photo: capturedPhoto,
        gps: capturedPhoto.metadata.gps
      });
      
      if (reportResponse.data.success) {
        // Fetch notification status
        const statusResponse = await api.get(`/api/emergency/report/${reportResponse.data.reportId}/status`);
        
        if (statusResponse.data.success) {
          setReportSuccess({
            reportId: reportResponse.data.reportId,
            alertNumber: reportResponse.data.alertNumber,
            notificationStatus: statusResponse.data.notificationStatus
          });
        } else {
          // Report created but couldn't fetch status
          setReportSuccess({
            reportId: reportResponse.data.reportId,
            alertNumber: reportResponse.data.alertNumber,
            notificationStatus: null
          });
        }
      }
    } catch (err) {
      console.error('Report submission error:', err);
      
      // Task 10.2: Handle validation errors and display to user
      // Extract validation error details if available
      const errorResponse = err.response?.data?.error;
      
      if (errorResponse) {
        // Check if it's a validation error with details
        if (errorResponse.code === 'VALIDATION_FAILED' && errorResponse.details) {
          // Display specific validation errors
          const validationErrors = Array.isArray(errorResponse.details) 
            ? errorResponse.details.join('. ') 
            : errorResponse.details;
          setReportError(`Validation failed: ${validationErrors}`);
        } else {
          // Display general error message
          setReportError(errorResponse.message || 'Failed to submit emergency report. Please try again.');
        }
      } else {
        // Network or unknown error
        setReportError('Failed to submit emergency report. Please check your connection and try again.');
      }
    } finally {
      setReportLoading(false);
    }
  };
  
  // Task 10.3: Handle retry for failed notifications
  // Requirement 3.5: Show "Retrying..." during retry attempts
  const handleRetryNotifications = async () => {
    if (!reportSuccess || !reportSuccess.reportId) {
      return;
    }
    
    setRetryLoading(true);
    setRetryError(null);
    
    try {
      // Get auth token from localStorage
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('Authentication required to retry notifications');
      }
      
      // Call retry endpoint
      const retryResponse = await api.post(
        `/api/emergency/report/${reportSuccess.reportId}/retry`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      if (retryResponse.data.success) {
        // Fetch updated notification status
        const statusResponse = await api.get(`/api/emergency/report/${reportSuccess.reportId}/status`);
        
        if (statusResponse.data.success) {
          // Update the success state with new notification status
          setReportSuccess({
            ...reportSuccess,
            notificationStatus: statusResponse.data.notificationStatus
          });
        }
      }
    } catch (err) {
      console.error('Retry error:', err);
      const errorResponse = err.response?.data?.error;
      setRetryError(errorResponse?.message || 'Failed to retry notifications. Please try again.');
    } finally {
      setRetryLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading emergency information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-700 mb-6">{error}</p>
            <p className="text-sm text-gray-500">Please check the QR code and try again.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!emergencyData) {
    return null;
  }

  const { victim, emergencyContacts } = emergencyData;

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Emergency Header */}
        <div className="bg-red-50 border-4 border-red-600 p-6 rounded-lg mb-6 shadow-lg">
          <h1 className="text-3xl font-bold text-red-600 text-center mb-2">
            🚨 EMERGENCY INFORMATION
          </h1>
          <p className="text-center text-gray-700 font-semibold">
            Medical Profile for {victim.name}
          </p>
        </div>

        {/* Victim Medical Information */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-gray-200 pb-2">
            Medical Information
          </h2>
          
          <div className="space-y-4">
            {/* Blood Type */}
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Blood Type</label>
              <p className="text-lg font-bold text-red-600 bg-red-50 px-4 py-2 rounded">
                {victim.bloodType}
              </p>
            </div>

            {/* Allergies */}
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Allergies</label>
              {victim.allergies && victim.allergies.length > 0 ? (
                <ul className="list-disc list-inside bg-yellow-50 px-4 py-2 rounded">
                  {victim.allergies.map((allergy, index) => (
                    <li key={index} className="text-gray-800">{allergy}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic px-4 py-2">None reported</p>
              )}
            </div>

            {/* Medications */}
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Current Medications</label>
              {victim.medications && victim.medications.length > 0 ? (
                <ul className="list-disc list-inside bg-blue-50 px-4 py-2 rounded">
                  {victim.medications.map((medication, index) => (
                    <li key={index} className="text-gray-800">{medication}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic px-4 py-2">None reported</p>
              )}
            </div>

            {/* Medical Conditions */}
            <div>
              <label className="block text-sm font-semibold text-gray-600 mb-1">Medical Conditions</label>
              {victim.conditions && victim.conditions.length > 0 ? (
                <ul className="list-disc list-inside bg-purple-50 px-4 py-2 rounded">
                  {victim.conditions.map((condition, index) => (
                    <li key={index} className="text-gray-800">{condition}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic px-4 py-2">None reported</p>
              )}
            </div>
          </div>
        </div>

        {/* Emergency Contacts */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-gray-200 pb-2">
            Emergency Contacts
          </h2>
          
          <div className="space-y-3">
            {emergencyContacts && emergencyContacts.length > 0 ? (
              emergencyContacts.map((contact, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-gray-800 text-lg">{contact.name}</p>
                      <p className="text-sm text-gray-600">{contact.relationship}</p>
                    </div>
                  </div>
                  <a 
                    href={`tel:${contact.phone}`}
                    className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 shadow-md hover:shadow-lg transition-all mt-2 w-full text-center"
                    style={{ minHeight: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    📞 Call {contact.phone}
                  </a>
                </div>
              ))
            ) : (
              <p className="text-gray-500 italic">No emergency contacts available</p>
            )}
          </div>
        </div>

        {/* Emergency Alert Button */}
        {reportSuccess ? (
          // Task 7.4: Success confirmation UI
          // Requirement 6.6: Display confirmation message when report is successfully sent
          <div className="bg-green-50 border-4 border-green-600 p-6 rounded-lg shadow-lg mb-4">
            <div className="text-center">
              <div className="text-6xl mb-4">✅</div>
              <h2 className="text-2xl font-bold text-green-600 mb-4">Emergency Report Sent Successfully!</h2>
              <p className="text-lg text-gray-800 mb-2">
                Report ID: <span className="font-bold text-green-600">{reportSuccess.reportId}</span>
              </p>
              {reportSuccess.alertNumber && (
                <p className="text-lg text-gray-800 mb-2">
                  Alert Number: <span className="font-bold text-red-600">{reportSuccess.alertNumber}</span>
                </p>
              )}
              
              {reportSuccess.notificationStatus && (
                <div className="bg-white p-4 rounded-lg mt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">📢 Notification Status:</p>
                  
                  {/* Authorities notification status */}
                  <div className="mb-4 pb-4 border-b border-gray-200">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {reportSuccess.notificationStatus.authoritiesNotified ? (
                        <>
                          <span className="text-2xl">🚨</span>
                          <span className="text-lg font-bold text-green-600">Authorities Notified</span>
                          <span className="text-2xl">✅</span>
                        </>
                      ) : (
                        <>
                          <span className="text-2xl">🚨</span>
                          <span className="text-lg font-bold text-red-600">Authorities Not Notified</span>
                          <span className="text-2xl">❌</span>
                        </>
                      )}
                    </div>
                    {reportSuccess.notificationStatus.authoritiesNotifiedAt && (
                      <p className="text-xs text-gray-600">
                        Notified at: {new Date(reportSuccess.notificationStatus.authoritiesNotifiedAt).toLocaleString()}
                      </p>
                    )}
                    {reportSuccess.notificationStatus.authoritiesError && (
                      <p className="text-xs text-red-600 mt-1">
                        Error: {reportSuccess.notificationStatus.authoritiesError}
                      </p>
                    )}
                  </div>
                  
                  {/* Emergency contacts notification status */}
                  <div className="mb-3">
                    <div className="flex justify-center gap-6 mb-3">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-green-600">
                          {reportSuccess.notificationStatus.contactsNotified}
                        </p>
                        <p className="text-xs text-gray-600">Contacts Notified</p>
                      </div>
                      <div className="text-center">
                        <p className="text-3xl font-bold text-gray-600">
                          {reportSuccess.notificationStatus.totalContacts}
                        </p>
                        <p className="text-xs text-gray-600">Total Contacts</p>
                      </div>
                    </div>
                    
                    {/* Individual contact status */}
                    {reportSuccess.notificationStatus.contacts && reportSuccess.notificationStatus.contacts.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-semibold text-gray-700 mb-2">Contact Details:</p>
                        {reportSuccess.notificationStatus.contacts.map((contact, index) => (
                          <div 
                            key={index} 
                            className={`text-left p-2 rounded text-xs ${
                              contact.sent ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-gray-800">
                                {contact.contactName || `Contact ${index + 1}`}
                              </span>
                              <span className={contact.sent ? 'text-green-600' : 'text-red-600'}>
                                {contact.sent ? '✅ Sent' : '❌ Failed'}
                              </span>
                            </div>
                            {contact.sentAt && (
                              <p className="text-gray-600 mt-1">
                                Sent: {new Date(contact.sentAt).toLocaleString()}
                              </p>
                            )}
                            {contact.error && (
                              <p className="text-red-600 mt-1">
                                Error: {contact.error}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Warning if some notifications failed */}
                  {reportSuccess.notificationStatus.contactsNotified < reportSuccess.notificationStatus.totalContacts && (
                    <div className="bg-yellow-50 border border-yellow-400 p-3 rounded mt-3">
                      <p className="text-sm text-yellow-800 font-semibold">
                        ⚠️ Some notifications failed to send
                      </p>
                      <p className="text-xs text-yellow-700 mt-1">
                        {reportSuccess.notificationStatus.contactsNotified} out of {reportSuccess.notificationStatus.totalContacts} contacts were notified successfully.
                      </p>
                    </div>
                  )}
                  
                  {/* Task 10.3: Retry button with "Retrying..." loading state */}
                  {/* Requirement 3.5: Show "Retrying..." during retry attempts */}
                  {(!reportSuccess.notificationStatus.authoritiesNotified || 
                    reportSuccess.notificationStatus.contactsNotified < reportSuccess.notificationStatus.totalContacts) && (
                    <div className="mt-3">
                      {retryError && (
                        <div className="bg-red-50 border border-red-400 p-2 rounded mb-2">
                          <p className="text-xs text-red-700">{retryError}</p>
                        </div>
                      )}
                      <button
                        onClick={handleRetryNotifications}
                        disabled={retryLoading}
                        className={`w-full px-4 py-3 rounded-lg font-semibold text-sm shadow-md hover:shadow-lg transition-all ${
                          retryLoading
                            ? 'bg-gray-400 cursor-not-allowed text-white'
                            : 'bg-orange-600 text-white hover:bg-orange-700'
                        }`}
                      >
                        {retryLoading ? (
                          <span className="flex items-center justify-center">
                            <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Retrying...
                          </span>
                        ) : (
                          '🔄 Retry Failed Notifications'
                        )}
                      </button>
                    </div>
                  )}
                  
                  {/* Success message if all notifications sent */}
                  {reportSuccess.notificationStatus.authoritiesNotified && 
                   reportSuccess.notificationStatus.contactsNotified === reportSuccess.notificationStatus.totalContacts && (
                    <div className="bg-green-50 border border-green-400 p-3 rounded mt-3">
                      <p className="text-sm text-green-800 font-semibold">
                        ✅ All notifications sent successfully!
                      </p>
                      <p className="text-xs text-green-700 mt-1">
                        Emergency authorities and all contacts have been notified with your location and scene photo.
                      </p>
                    </div>
                  )}
                </div>
              )}
              
              {!reportSuccess.notificationStatus && (
                <p className="text-sm text-gray-600 mt-4">
                  Your emergency report has been submitted. Notification status is being processed.
                </p>
              )}
              
              <p className="text-sm text-gray-600 mt-4">
                Help is on the way. Stay safe and wait for emergency responders.
              </p>
            </div>
          </div>
        ) : showPhotoCapture ? (
          // Photo capture flow
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-gray-200 pb-2">
              📸 Capture Scene Photo
            </h2>
            
            <div className="mb-4">
              <p className="text-sm text-gray-700 mb-2">
                Please capture a live photo of the accident scene. This helps emergency responders assess the situation.
              </p>
            </div>
            
            {photoError && (
              <div className="bg-red-50 border-2 border-red-600 p-4 rounded-lg mb-4">
                <p className="text-red-700 font-semibold">❌ {photoError}</p>
              </div>
            )}
            
            {reportError && (
              <div className="bg-red-50 border-2 border-red-600 p-4 rounded-lg mb-4">
                <p className="text-red-700 font-semibold">❌ {reportError}</p>
              </div>
            )}
            
            <PhotoCapture 
              onPhotoCapture={handlePhotoCapture}
              onError={handlePhotoError}
            />
            
            {capturedPhoto && (
              <div className="mt-4">
                <button
                  onClick={handleSubmitReport}
                  disabled={reportLoading}
                  className={`w-full font-bold text-xl py-4 rounded-lg shadow-lg hover:shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-green-300 ${
                    reportLoading 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                  style={{ minHeight: '60px' }}
                >
                  {reportLoading ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin h-6 w-6 mr-3" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending Report...
                    </span>
                  ) : (
                    '📤 Submit Emergency Report'
                  )}
                </button>
                <p className="text-center text-sm text-gray-500 mt-2">
                  This will send your report with the scene photo to authorities and emergency contacts
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            {alertError && (
              <div className="bg-red-50 border-2 border-red-600 p-4 rounded-lg mb-4">
                <p className="text-red-700 font-semibold">❌ {alertError}</p>
              </div>
            )}
            
            {locationError && (
              <div className="bg-yellow-50 border-2 border-yellow-600 p-4 rounded-lg mb-4">
                <p className="text-yellow-800 font-semibold">⚠️ {locationError}</p>
                <p className="text-sm text-gray-700 mt-2">
                  Location is required to send accurate emergency information to responders.
                </p>
              </div>
            )}
            
            <button
              onClick={handleEmergencyAlert}
              disabled={alertLoading}
              className={`w-full font-bold text-xl py-4 rounded-lg shadow-lg hover:shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-red-300 ${
                alertLoading 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
              style={{ minHeight: '60px' }}
            >
              {alertLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-6 w-6 mr-3" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending Alert...
                </span>
              ) : (
                '🚨 TRIGGER EMERGENCY ALERT'
              )}
            </button>
          </>
        )}

        <p className="text-center text-sm text-gray-500 mt-4">
          {reportSuccess 
            ? 'Emergency services have been notified and are responding'
            : showPhotoCapture
            ? 'Photo verification is required for all emergency reports'
            : 'This will prompt you to capture a photo and send alerts to all emergency contacts'
          }
        </p>
      </div>
    </div>
  );
};

export default EmergencyPage;
