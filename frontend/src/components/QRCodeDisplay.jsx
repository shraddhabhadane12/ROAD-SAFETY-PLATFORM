import { useState, useEffect, useCallback } from 'react';
import { showSuccess, showError } from '../utils/toast';
import api from '../utils/api';
import { useLanguage } from '../contexts/LanguageContext';

// Constants
const QR_STORAGE_KEY = 'qrData';

const QRCodeDisplay = () => {
  const { language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [qrData, setQrData] = useState(null);
  const [error, setError] = useState(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  /**
   * Load QR data from sessionStorage cache
   * @returns {Object|null} Cached QR data or null if not available
   */
  const loadCachedQRData = useCallback(() => {
    try {
      const cachedData = sessionStorage.getItem(QR_STORAGE_KEY);
      if (!cachedData) return null;

      const parsedData = JSON.parse(cachedData);
      
      // Validate cached data structure
      if (parsedData?.token && parsedData?.imageUrl) {
        return parsedData;
      }
      
      // Invalid data structure, clear cache
      sessionStorage.removeItem(QR_STORAGE_KEY);
      return null;
    } catch (e) {
      console.error('Failed to parse cached QR data:', e);
      sessionStorage.removeItem(QR_STORAGE_KEY);
      return null;
    }
  }, []);

  /**
   * Save QR data to sessionStorage cache
   * @param {Object} data - QR data to cache
   */
  const saveCachedQRData = useCallback((data) => {
    try {
      sessionStorage.setItem(QR_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save QR data to cache:', e);
    }
  }, []);

  const generateQRCode = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/api/qr/generate');

      if (response.data.success) {
        const newQrData = {
          token: response.data.qrToken,
          imageUrl: response.data.qrImageUrl
        };
        setQrData(newQrData);
        saveCachedQRData(newQrData);
        setImageLoaded(false); // Reset image loaded state for new QR
      } else {
        throw new Error('Failed to generate QR code');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to generate QR code';
      setError(errorMessage);
      showError(errorMessage);
      
      // Fallback to cached data if available
      const cachedData = loadCachedQRData();
      if (cachedData) {
        setQrData(cachedData);
        console.info('Using cached QR data due to network error');
      }
    } finally {
      setLoading(false);
    }
  }, [loadCachedQRData, saveCachedQRData]);

  useEffect(() => {
    // Try to load from cache first for instant display
    const cachedData = loadCachedQRData();
    if (cachedData) {
      setQrData(cachedData);
      setLoading(false);
    } else {
      generateQRCode();
    }
  }, [loadCachedQRData, generateQRCode]);

  const handleDownload = () => {
    if (!qrData?.imageUrl) return;

    // Create a temporary link element to trigger download
    const link = document.createElement('a');
    link.href = qrData.imageUrl;
    link.download = `resq-qr-${qrData.token}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showSuccess('QR code downloaded successfully');
  };

  const handlePrint = () => {
    if (!qrData?.imageUrl) return;

    // Open print dialog with the QR code
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>ResQ Emergency QR Code</title>
          <style>
            body {
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              font-family: Arial, sans-serif;
            }
            .print-container {
              text-align: center;
            }
            img {
              width: 400px;
              height: 400px;
            }
            h2 {
              margin-bottom: 20px;
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <h2 style="color: #10B981; font-size: 32px; font-weight: 900; letter-spacing: -1px; margin-bottom: 5px;">ResQ</h2>
            <div style="font-size: 10px; font-weight: bold; color: #666; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 20px;">Emergency Medical Profile</div>
            <img src="${qrData.imageUrl}" alt="ResQ QR Code" />
            <p style="margin-top: 20px; font-weight: 500; color: #444;">Scan in case of emergency</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();

    // Wait for image to load before printing
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const handleRegenerate = useCallback(() => {
    if (!loading) {
      sessionStorage.removeItem(QR_STORAGE_KEY);
      setImageLoaded(false);
      generateQRCode();
    }
  }, [loading, generateQRCode]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-emerald-500 mb-4"></div>
        <p className="text-gray-400">Generating your QR code...</p>
      </div>
    );
  }

  if (error && !qrData) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="text-red-400 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-gray-400 mb-4">{error}</p>
        <button
          onClick={handleRegenerate}
          className="bg-gradient-to-r from-red-600 to-red-500 text-white py-2 px-6 rounded-xl hover:brightness-110 transition shadow-lg"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="relative group animate-fade-in">
        {/* Animated Glow Backdrop */}
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-green-600 rounded-[2.5rem] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>

        {/* Premium QR Card */}
        <div className="relative bg-[#0d1117] border border-white/10 rounded-[2rem] p-6 sm:p-8 shadow-2xl flex flex-col items-center">
          <div className="mb-6 relative">
            {/* Pulse Ring */}
            <div className="absolute inset-0 rounded-2xl bg-emerald-500/20 animate-ping opacity-20"></div>

            <div className="relative bg-white p-4 rounded-2xl shadow-inner group-hover:scale-[1.02] transition-transform duration-500">
              {qrData?.imageUrl ? (
                <img
                  src={qrData.imageUrl}
                  alt="Emergency QR Code"
                  className="w-64 h-64 sm:w-80 sm:h-80 rounded-lg"
                  style={{ imageRendering: 'crisp-edges' }}
                  onLoad={() => setImageLoaded(true)}
                  onError={(e) => {
                    console.error('QR image failed to load:', e);
                    setError('Failed to display QR code');
                    setImageLoaded(false);
                  }}
                />
              ) : (
                <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-lg bg-gray-100 flex items-center justify-center">
                  <p className="text-gray-400">Loading QR...</p>
                </div>
              )}
              {!imageLoaded && qrData?.imageUrl && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-lg">
                  <div className="animate-spin h-8 w-8 border-2 border-emerald-500 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>
          </div>

          {/* ResQ Branding */}
          <div className="text-center mb-2">
            <h2 className="text-3xl font-black tracking-tighter text-white mb-1">
              Res<span className="text-emerald-500">Q</span>
            </h2>
            <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest leading-none">Scan in Emergency</span>
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <p className="text-gray-400 text-center mt-8 mb-8 max-w-sm text-sm leading-relaxed">
        {language === 'en'
          ? 'Place this QR code on your vehicle or helmet. In case of an accident, anyone can scan it to access your medical profile and alert your family.'
          : 'हा QR कोड तुमच्या वाहनावर किंवा हेल्मेटवर लावा. अपघाताच्या वेळी, कोणीही तुमचे वैद्यकीय प्रोफाइल पाहण्यासाठी आणि कुटुंबाला सूचित करण्यासाठी तो स्कॅन करू शकते.'}
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center w-full max-w-md">
        <button
          onClick={handleDownload}
          disabled={loading || !qrData?.imageUrl}
          className="flex-1 min-w-[140px] bg-white/5 border border-white/10 text-white py-3.5 px-6 rounded-2xl hover:bg-white/10 hover:border-emerald-500/30 transition-all duration-300 flex items-center justify-center gap-2 font-semibold group/btn"
        >
          <svg className="w-5 h-5 text-gray-400 group-hover/btn:text-emerald-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download
        </button>

        <button
          onClick={handlePrint}
          disabled={loading || !qrData?.imageUrl}
          className="flex-1 min-w-[140px] bg-emerald-600/90 text-white py-3.5 px-6 rounded-2xl shadow-lg shadow-emerald-900/20 hover:bg-emerald-500 hover:shadow-emerald-500/20 transition-all duration-300 flex items-center justify-center gap-2 font-semibold"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>

        <button
          onClick={handleRegenerate}
          disabled={loading}
          className="w-full sm:w-auto bg-white/[0.03] border border-white/5 text-gray-400 py-3 px-6 rounded-2xl hover:bg-white/5 hover:text-white transition-all duration-300 flex items-center justify-center gap-2 font-medium text-sm"
        >
          {loading ? (
            <div className="animate-spin h-4 w-4 border-2 border-white/20 border-t-white/80 rounded-full" />
          ) : (
            <svg className="w-4 h-4 text-emerald-500/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          )}
          Regenerate QR
        </button>
      </div>
    </div>
  );
};

export default QRCodeDisplay;
