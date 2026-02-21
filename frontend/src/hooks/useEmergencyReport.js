import { useState } from 'react';
import api from '../utils/api';

/**
 * Custom hook for handling emergency report submission
 */
export const useEmergencyReport = () => {
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(null);

  const getGPSData = async (capturedPhoto) => {
    let gpsData = capturedPhoto?.metadata?.gps;
    
    if (!gpsData) {
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (p) => resolve({
              latitude: p.coords.latitude,
              longitude: p.coords.longitude,
              accuracy: p.coords.accuracy,
              timestamp: p.timestamp
            }),
            (e) => reject(e),
            { enableHighAccuracy: true, timeout: 10000 }
          );
        });
        gpsData = pos;
      } catch {
        // Fallback to Mumbai coordinates
        gpsData = {
          latitude: 19.0760,
          longitude: 72.8777,
          accuracy: 0,
          timestamp: Date.now(),
          fallback: true
        };
      }
    }
    
    return gpsData;
  };

  const convertVoiceToBase64 = async (voiceBlob) => {
    if (!voiceBlob) return null;

    try {
      const reader = new FileReader();
      const base64Audio = await new Promise((resolve) => {
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(voiceBlob);
      });

      return {
        audioData: base64Audio,
        format: voiceBlob.type || 'audio/webm',
        size: voiceBlob.size,
        duration: 0,
        recordTimestamp: new Date()
      };
    } catch (e) {
      console.error('Failed to convert voice note:', e);
      return null;
    }
  };

  const buildReportPayload = async (token, capturedPhoto, voiceNote, injuredCount) => {
    const gpsData = await getGPSData(capturedPhoto);
    const voiceBlob = voiceNote || capturedPhoto?.voiceNote;
    const voiceNoteData = await convertVoiceToBase64(voiceBlob);

    return {
      qrCodeId: token,
      photo: capturedPhoto ? {
        imageData: capturedPhoto.imageData,
        captureTimestamp: capturedPhoto.captureTimestamp,
        captureDate: capturedPhoto.captureDate,
        source: capturedPhoto.source,
        format: capturedPhoto.format,
        size: capturedPhoto.size
      } : null,
      gps: gpsData,
      voiceNote: voiceNoteData,
      injuredCount
    };
  };

  const submitReport = async (token, capturedPhoto, voiceNote, injuredCount) => {
    setReportLoading(true);
    
    try {
      const payload = await buildReportPayload(token, capturedPhoto, voiceNote, injuredCount);
      const reportResponse = await api.post('/api/emergency/photo-report', payload);
      
      if (reportResponse.data.success) {
        setReportSuccess({
          reportId: reportResponse.data.reportId,
          alertNumber: reportResponse.data.alertNumber
        });
        return { success: true, data: reportResponse.data };
      }
      
      return { success: false, error: 'Report submission failed' };
    } catch (err) {
      console.error('Report submission error:', err);
      return { 
        success: false, 
        error: err.response?.data?.error?.message || 'Failed to submit report. Please try again.' 
      };
    } finally {
      setReportLoading(false);
    }
  };

  return {
    reportLoading,
    reportSuccess,
    submitReport
  };
};
