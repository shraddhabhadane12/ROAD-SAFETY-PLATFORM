import { useState, useRef, useEffect } from 'react';
import api from '../utils/api';
import { showSuccess, showError } from '../utils/toast';

const AlertDetailsPopup = ({ alert, onClose, onAlertUpdated }) => {
  const [loading, setLoading] = useState(false);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);
  const audioRef = useRef(null);

  if (!alert) return null;

  // Get consistent alert ID
  const alertId = alert.id || alert._id;

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Helper to extract error message
  const getErrorMessage = (error, fallback) => {
    return error.response?.data?.error?.message || error.message || fallback;
  };

  const handleDispatch = async () => {
    if (loading) return;
    try {
      setLoading(true);
      const response = await api.patch(`/api/dashboard/alerts/${alertId}/dispatch`);
      if (response.data.success) {
        showSuccess('Ambulance dispatched successfully');
        if (onAlertUpdated) onAlertUpdated(response.data.alert);
        onClose();
      }
    } catch (error) {
      showError(getErrorMessage(error, 'Failed to dispatch ambulance'));
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    if (loading) return;
    try {
      setLoading(true);
      const response = await api.patch(`/api/dashboard/alerts/${alertId}/resolve`);
      if (response.data.success) {
        showSuccess('Alert marked as resolved');
        if (onAlertUpdated) onAlertUpdated(response.data.alert);
        onClose();
      }
    } catch (error) {
      showError(getErrorMessage(error, 'Failed to resolve alert'));
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const statusConfig = {
    active: { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-500' },
    dispatched: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-500' },
    resolved: { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30', dot: 'bg-teal-500' },
  };

  const status = statusConfig[alert.status] || statusConfig.active;

  const handlePlayVoice = () => {
    if (!audioRef.current) return;
    const voiceData = alert.incidentReport?.voiceNote?.audioData;
    if (!voiceData) return;

    if (isPlayingVoice) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingVoice(false);
    } else {
      audioRef.current.src = voiceData;
      audioRef.current.play().catch(() => setIsPlayingVoice(false));
      setIsPlayingVoice(true);
    }
  };

  // Helper to trigger file download
  const triggerDownload = (href, filename) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadPhoto = () => {
    if (!alert.incidentReport?.photo?.imageData) {
      showError('No photo available');
      return;
    }
    try {
      triggerDownload(
        alert.incidentReport.photo.imageData,
        `scene-${alert.alertNumber}-${Date.now()}.jpg`
      );
      showSuccess('Photo downloaded');
    } catch (error) {
      showError('Failed to download photo');
    }
  };

  const handleDownloadPDF = async () => {
    const reportId = alert.incidentReportId || alert.incidentReport?.id;
    
    if (!reportId) {
      showError('No incident report available');
      return;
    }
    
    try {
      setLoading(true);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('Fetching PDF for report:', reportId);
      }
      
      const response = await api.get(`/api/emergency/report/${reportId}/pdf`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      
      try {
        triggerDownload(url, `incident-report-${alert.alertNumber}-${Date.now()}.pdf`);
        showSuccess('PDF report downloaded');
      } finally {
        // Always cleanup the object URL
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('PDF download error:', error);
      }
      showError(getErrorMessage(error, 'Failed to download PDF'));
    } finally {
      setLoading(false);
    }
  };

  const hasPhoto = alert.incidentReport?.photo?.imageData &&
    (alert.incidentReport.photo.imageData.startsWith('data:image/') || alert.incidentReport.photo.imageData.length > 100);
  const hasVoiceNote = alert.incidentReport?.voiceNote?.audioData;
  const hasIncidentLocation = alert.incidentReport?.location?.coordinates;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
      <div className="bg-[#111827] border border-white/10 rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col animate-scale-in">

        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl">🚨</div>
            <div>
              <h2 className="text-lg font-bold text-white">Alert {alert.alertNumber}</h2>
              <div className={`inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${status.bg} ${status.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
                {alert.status.toUpperCase()}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white transition p-1" aria-label="Close">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5 bg-[#111827]">

          {/* Victim Card */}
          <div className="bg-teal-500/8 rounded-xl p-4 border border-teal-500/15">
            <h3 className="text-sm font-semibold text-teal-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Victim Information
            </h3>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                {alert.victim?.profilePhoto ? (
                  <img
                    src={alert.victim.profilePhoto}
                    alt={alert.victim.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-teal-500/50 shadow-lg shadow-teal-500/20"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-teal-900/50 border-2 border-teal-500/30 flex items-center justify-center">
                    <span className="text-2xl">👤</span>
                  </div>
                )}
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Name</span>
                    <span className="text-sm font-semibold text-white">{alert.victim?.name || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Blood Type</span>
                    <span className="text-sm font-bold text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">{alert.victim?.bloodType || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {alert.incidentReport?.injuredCount > 0 && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 flex items-center justify-between">
                  <span className="text-sm text-red-400 font-bold">🚑 Injured Passengers</span>
                  <span className="text-lg font-extrabold text-white bg-red-600 px-3 py-0.5 rounded-lg">{alert.incidentReport.injuredCount}</span>
                </div>
              )}
              {alert.victim?.allergies?.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Allergies</span>
                  <span className="text-sm text-amber-400 font-medium">⚠️ {alert.victim.allergies.join(', ')}</span>
                </div>
              )}
              {alert.victim?.medications?.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Medications</span>
                  <span className="text-sm text-gray-300">{alert.victim.medications.join(', ')}</span>
                </div>
              )}
              {alert.victim?.conditions?.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Conditions</span>
                  <span className="text-sm text-gray-300">{alert.victim.conditions.join(', ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Location & Time */}
          <div className="bg-white/[0.03] rounded-xl p-4 border border-white/[0.06]">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Location & Time
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Coordinates</span>
                <a
                  href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-teal-400 hover:text-teal-300 font-medium"
                >
                  {alert.location.lat.toFixed(4)}, {alert.location.lng.toFixed(4)} ↗
                </a>
              </div>
              {hasIncidentLocation && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">GPS Accuracy</span>
                  <span className="text-sm text-gray-300">±{alert.incidentReport.location.accuracy?.toFixed(1)}m</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Reported</span>
                <span className="text-sm text-gray-300">{formatTimestamp(alert.timestamp)}</span>
              </div>
            </div>
          </div>

          {/* Scene Photo */}
          <div className="rounded-xl border border-white/[0.06] overflow-hidden">
            <div className="bg-white/[0.03] px-4 py-2.5 flex items-center justify-between border-b border-white/[0.06]">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Scene Photo
              </h3>
              {hasPhoto && (
                <button onClick={handleDownloadPhoto} className="text-xs text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download
                </button>
              )}
            </div>
            {hasPhoto ? (
              <div className="p-3">
                <img
                  src={alert.incidentReport.photo.imageData}
                  alt="Emergency scene"
                  className="w-full rounded-lg border border-white/10 shadow-lg"
                  style={{ maxHeight: '500px', objectFit: 'contain', backgroundColor: '#0a0f1a' }}
                />
                <div className="flex justify-between mt-2 text-xs text-gray-600">
                  <span>📷 {formatTimestamp(alert.incidentReport.photo.captureTimestamp)}</span>
                  <span>{(alert.incidentReport.photo.size / 1024).toFixed(0)} KB</span>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-gray-600">
                <svg className="w-10 h-10 mx-auto mb-2 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                </svg>
                <p className="text-sm font-medium">No photo captured</p>
              </div>
            )}
          </div>

          {/* Voice Note */}
          <div className="rounded-xl border border-violet-500/20 overflow-hidden bg-violet-500/5">
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-violet-500/15">
              <h3 className="text-sm font-semibold text-violet-400 uppercase tracking-wider flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                Voice Note
              </h3>
              {hasVoiceNote && (
                <span className="text-xs text-violet-400 font-medium">
                  {formatDuration(alert.incidentReport.voiceNote.duration)}
                </span>
              )}
            </div>
            {hasVoiceNote ? (
              <div className="p-4">
                <audio ref={audioRef} onEnded={() => setIsPlayingVoice(false)} className="hidden" />

                {/* Waveform-style visual + play button */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={handlePlayVoice}
                    className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-md ${isPlayingVoice
                      ? 'bg-violet-600 hover:bg-violet-700 ring-4 ring-violet-500/30'
                      : 'bg-violet-500 hover:bg-violet-600'
                      }`}
                  >
                    {isPlayingVoice ? (
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <rect x="6" y="5" width="4" height="14" rx="1" />
                        <rect x="14" y="5" width="4" height="14" rx="1" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    )}
                  </button>

                  {/* Audio waveform visualization */}
                  <div className="flex-1 flex items-center gap-0.5 h-10">
                    {Array.from({ length: 30 }, (_, i) => {
                      const height = Math.random() * 60 + 20;
                      return (
                        <div
                          key={i}
                          className={`flex-1 rounded-full transition-colors ${isPlayingVoice ? 'bg-violet-400 animate-pulse' : 'bg-violet-600/40'
                            }`}
                          style={{ height: `${height}%`, animationDelay: `${i * 50}ms` }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-between mt-3 text-xs text-violet-400/70">
                  <span>Format: {alert.incidentReport.voiceNote.format || 'audio/webm'}</span>
                  {alert.incidentReport.voiceNote.size && (
                    <span>{(alert.incidentReport.voiceNote.size / 1024).toFixed(0)} KB</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-gray-600">
                <svg className="w-10 h-10 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">No voice note recorded</p>
              </div>
            )}
          </div>

          {/* Emergency Contacts */}
          {alert.emergencyContacts?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                Emergency Contacts
              </h3>
              <div className="space-y-2">
                {alert.emergencyContacts.map((contact, index) => (
                  <div key={index} className="flex items-center justify-between bg-teal-500/8 rounded-lg p-3 border border-teal-500/15">
                    <div>
                      <p className="text-sm font-semibold text-white">{contact.name}</p>
                      <p className="text-xs text-gray-500">{contact.relationship}</p>
                    </div>
                    <a
                      href={`tel:${contact.phone}`}
                      className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      📞 {contact.phone}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="border-t border-white/[0.06] px-6 py-4 bg-[#0D1117] flex gap-3">
          <button
            onClick={handleDownloadPDF}
            disabled={loading}
            className="bg-gradient-to-r from-blue-600 to-blue-500 hover:brightness-110 text-white py-3 px-5 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            {loading ? 'Generating...' : 'Download PDF'}
          </button>
          {alert.status === 'active' && (
            <button
              onClick={handleDispatch}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 text-sm"
            >
              {loading ? '⏳ Processing...' : '🚑 Dispatch Ambulance'}
            </button>
          )}
          {(alert.status === 'active' || alert.status === 'dispatched') && (
            <button
              onClick={handleResolve}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-teal-600 to-teal-500 hover:brightness-110 text-white py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-teal-500/20 text-sm"
            >
              {loading ? '⏳ Processing...' : '✓ Mark Resolved'}
            </button>
          )}
          <button
            onClick={onClose}
            disabled={loading}
            className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 py-3 px-5 rounded-xl font-semibold transition-all disabled:opacity-50 text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlertDetailsPopup;
