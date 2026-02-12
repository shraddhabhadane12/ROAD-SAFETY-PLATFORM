import { useState } from 'react';
import api from '../utils/api';
import { showSuccess, showError } from '../utils/toast';

const AlertDetailsPopup = ({ alert, onClose, onAlertUpdated }) => {
  const [loading, setLoading] = useState(false);

  if (!alert) return null;

  // Debug logging for photo data
  console.log('Alert Details Popup - Photo Debug:', {
    hasIncidentReport: !!alert.incidentReport,
    hasPhoto: !!alert.incidentReport?.photo,
    hasImageData: !!alert.incidentReport?.photo?.imageData,
    imageDataLength: alert.incidentReport?.photo?.imageData?.length || 0,
    photoSize: alert.incidentReport?.photo?.size || 0,
    alertNumber: alert.alertNumber
  });

  const handleDispatch = async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      const response = await api.patch(`/api/dashboard/alerts/${alert.id}/dispatch`);
      
      if (response.data.success) {
        showSuccess('Ambulance dispatched successfully');
        if (onAlertUpdated) {
          onAlertUpdated(response.data.alert);
        }
        onClose();
      }
    } catch (error) {
      console.error('Error dispatching ambulance:', error);
      showError(error.response?.data?.error?.message || 'Failed to dispatch ambulance');
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      const response = await api.patch(`/api/dashboard/alerts/${alert.id}/resolve`);
      
      if (response.data.success) {
        showSuccess('Alert marked as resolved');
        if (onAlertUpdated) {
          onAlertUpdated(response.data.alert);
        }
        onClose();
      }
    } catch (error) {
      console.error('Error resolving alert:', error);
      showError(error.response?.data?.error?.message || 'Failed to resolve alert');
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'dispatched':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'resolved':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getGoogleMapsLink = () => {
    return `https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`;
  };

  const handleDownloadPhoto = () => {
    if (!alert.incidentReport || !alert.incidentReport.photo) {
      showError('No photo available to download');
      return;
    }

    try {
      // Create metadata text file content
      const metadata = `Emergency Scene Photo Report
================================

Alert Information:
- Alert Number: ${alert.alertNumber}
- Alert Status: ${alert.status.toUpperCase()}
- Alert Timestamp: ${formatTimestamp(alert.timestamp)}

Photo Information:
- Capture Timestamp: ${formatTimestamp(alert.incidentReport.photo.captureTimestamp)}
- Photo Format: ${alert.incidentReport.photo.format}
- Photo Size: ${(alert.incidentReport.photo.size / 1024).toFixed(1)} KB

Location Information:
- GPS Coordinates: ${alert.incidentReport.location.coordinates[1].toFixed(6)}, ${alert.incidentReport.location.coordinates[0].toFixed(6)}
- GPS Accuracy: ±${alert.incidentReport.location.accuracy.toFixed(1)}m
- Google Maps Link: https://www.google.com/maps?q=${alert.incidentReport.location.coordinates[1]},${alert.incidentReport.location.coordinates[0]}

Victim Information:
- Name: ${alert.victim.name}
- Blood Type: ${alert.victim.bloodType}
${alert.victim.allergies && alert.victim.allergies.length > 0 ? `- Allergies: ${alert.victim.allergies.join(', ')}` : ''}
${alert.victim.medications && alert.victim.medications.length > 0 ? `- Medications: ${alert.victim.medications.join(', ')}` : ''}
${alert.victim.conditions && alert.victim.conditions.length > 0 ? `- Medical Conditions: ${alert.victim.conditions.join(', ')}` : ''}

Emergency Contacts:
${alert.emergencyContacts.map((contact, idx) => `${idx + 1}. ${contact.name} (${contact.relationship}) - ${contact.phone}`).join('\n')}

Report Generated: ${new Date().toISOString()}
`;

      // Download the photo
      const link = document.createElement('a');
      link.href = alert.incidentReport.photo.imageData;
      link.download = `emergency-scene-${alert.alertNumber}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Download the metadata file
      const metadataBlob = new Blob([metadata], { type: 'text/plain' });
      const metadataUrl = URL.createObjectURL(metadataBlob);
      const metadataLink = document.createElement('a');
      metadataLink.href = metadataUrl;
      metadataLink.download = `emergency-report-${alert.alertNumber}-${Date.now()}.txt`;
      document.body.appendChild(metadataLink);
      metadataLink.click();
      document.body.removeChild(metadataLink);
      URL.revokeObjectURL(metadataUrl);

      showSuccess('Photo and report downloaded successfully');
    } catch (error) {
      console.error('Error downloading photo:', error);
      showError('Failed to download photo and report');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            Alert {alert.alertNumber}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          {/* Status Badge */}
          <div className="mb-4">
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(alert.status)}`}>
              {alert.status.toUpperCase()}
            </span>
          </div>

          {/* Scene Photo Section */}
          {alert.incidentReport && alert.incidentReport.photo && alert.incidentReport.photo.imageData && (alert.incidentReport.photo.imageData.startsWith('data:image/') || alert.incidentReport.photo.imageData.length > 100) ? (
            <div className="mb-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-900">Scene Photo</h3>
                <button
                  onClick={handleDownloadPhoto}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-md hover:bg-blue-700 hover:shadow-lg transition-all text-sm font-semibold"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Photo & Report
                </button>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <img 
                  src={alert.incidentReport.photo.imageData}
                  alt="Emergency scene"
                  className="w-full rounded-lg border border-gray-300 mb-3"
                  style={{ maxHeight: '400px', objectFit: 'contain' }}
                />
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Captured:</span>
                    <span className="font-semibold text-gray-900">
                      {formatTimestamp(alert.incidentReport.photo.captureTimestamp)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">GPS Coordinates:</span>
                    <a
                      href={`https://www.google.com/maps?q=${alert.incidentReport.location.coordinates[1]},${alert.incidentReport.location.coordinates[0]}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-blue-600 hover:text-blue-800 underline"
                    >
                      {alert.incidentReport.location.coordinates[1].toFixed(6)}, {alert.incidentReport.location.coordinates[0].toFixed(6)}
                    </a>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">GPS Accuracy:</span>
                    <span className="font-semibold text-gray-900">
                      ±{alert.incidentReport.location.accuracy.toFixed(1)}m
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Photo Size:</span>
                    <span className="font-semibold text-gray-900">
                      {(alert.incidentReport.photo.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Scene Photo</h3>
              <div className="bg-yellow-50 border-2 border-yellow-400 p-6 rounded-lg text-center">
                <div className="text-5xl mb-3">📷</div>
                <p className="text-gray-700 font-semibold mb-2">No Photo Available</p>
                <p className="text-sm text-gray-600 mb-2">
                  {alert.incidentReport && alert.incidentReport.photo ? 
                    `Photo data issue detected. Size: ${alert.incidentReport.photo.size || 0} bytes, Length: ${alert.incidentReport.photo.imageData?.length || 0} chars` :
                    'No photo was captured for this emergency report.'}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  To capture photos: Grant camera and location permissions, wait for camera to load completely, ensure the video preview is visible, then capture and verify the preview appears before submitting.
                </p>
                {alert.incidentReport && alert.incidentReport.photo && alert.incidentReport.photo.imageData && (
                  <div className="mt-3 p-3 bg-white rounded border border-yellow-300">
                    <p className="text-xs text-left text-gray-600">
                      <strong>Debug Info:</strong><br/>
                      Format: {alert.incidentReport.photo.format || 'unknown'}<br/>
                      Size: {alert.incidentReport.photo.size || 0} bytes<br/>
                      Data Length: {alert.incidentReport.photo.imageData.length} chars<br/>
                      Starts with data:image/: {alert.incidentReport.photo.imageData.startsWith('data:image/') ? 'Yes' : 'No'}<br/>
                      Captured: {alert.incidentReport.photo.captureTimestamp ? new Date(alert.incidentReport.photo.captureTimestamp).toLocaleString() : 'unknown'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Alert Metadata */}
          <div className="mb-6 bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Alert Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Alert Number:</span>
                <span className="font-semibold text-gray-900">{alert.alertNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Timestamp:</span>
                <span className="font-semibold text-gray-900">{formatTimestamp(alert.timestamp)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Location:</span>
                <a
                  href={getGoogleMapsLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-600 hover:text-blue-800 underline"
                >
                  {alert.location.lat.toFixed(6)}, {alert.location.lng.toFixed(6)}
                </a>
              </div>
            </div>
          </div>

          {/* Victim Information */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Victim Information</h3>
            <div className="bg-blue-50 p-4 rounded-lg space-y-2">
              <div>
                <span className="text-gray-600 text-sm">Name:</span>
                <p className="font-semibold text-gray-900">{alert.victim.name}</p>
              </div>
              <div>
                <span className="text-gray-600 text-sm">Blood Type:</span>
                <p className="font-semibold text-red-600 text-lg">{alert.victim.bloodType}</p>
              </div>
              {alert.victim.allergies && alert.victim.allergies.length > 0 && (
                <div>
                  <span className="text-gray-600 text-sm">Allergies:</span>
                  <p className="text-gray-900">{alert.victim.allergies.join(', ')}</p>
                </div>
              )}
              {alert.victim.medications && alert.victim.medications.length > 0 && (
                <div>
                  <span className="text-gray-600 text-sm">Medications:</span>
                  <p className="text-gray-900">{alert.victim.medications.join(', ')}</p>
                </div>
              )}
              {alert.victim.conditions && alert.victim.conditions.length > 0 && (
                <div>
                  <span className="text-gray-600 text-sm">Medical Conditions:</span>
                  <p className="text-gray-900">{alert.victim.conditions.join(', ')}</p>
                </div>
              )}
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Emergency Contacts</h3>
            <div className="space-y-3">
              {alert.emergencyContacts && alert.emergencyContacts.map((contact, index) => (
                <div key={index} className="bg-green-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-900">{contact.name}</p>
                      <p className="text-sm text-gray-600">{contact.relationship}</p>
                    </div>
                    <a
                      href={`tel:${contact.phone}`}
                      className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 shadow-md hover:shadow-lg transition-all text-sm font-semibold"
                      style={{ minHeight: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      📞 {contact.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex gap-3">
          {alert.status === 'active' && (
            <button
              onClick={handleDispatch}
              disabled={loading}
              className="flex-1 bg-yellow-600 text-white py-3 px-4 rounded-lg shadow-md hover:bg-yellow-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              style={{ minHeight: '60px' }}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : '🚑 Dispatch Ambulance'}
            </button>
          )}
          {(alert.status === 'active' || alert.status === 'dispatched') && (
            <button
              onClick={handleResolve}
              disabled={loading}
              className="flex-1 bg-green-600 text-white py-3 px-4 rounded-lg shadow-md hover:bg-green-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              style={{ minHeight: '60px' }}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </span>
              ) : '✓ Mark Resolved'}
            </button>
          )}
          <button
            onClick={onClose}
            disabled={loading}
            className="bg-gray-200 text-gray-800 py-3 px-4 rounded-lg shadow-md hover:bg-gray-300 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
            style={{ minHeight: '60px' }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertDetailsPopup;
