import { useState, useEffect } from 'react';
import { showSuccess, showError } from '../utils/toast';
import api from '../utils/api';

const QRCodeDisplay = () => {
  const [loading, setLoading] = useState(true);
  const [qrData, setQrData] = useState(null);
  const [error, setError] = useState(null);

  const generateQRCode = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/api/qr/generate');
      
      if (response.data.success) {
        setQrData({
          token: response.data.qrToken,
          imageUrl: response.data.qrImageUrl
        });
      } else {
        throw new Error('Failed to generate QR code');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to generate QR code';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateQRCode();
  }, []);

  const handleDownload = () => {
    if (!qrData?.imageUrl) return;
    
    // Create a temporary link element to trigger download
    const link = document.createElement('a');
    link.href = qrData.imageUrl;
    link.download = `emergency-qr-${qrData.token}.png`;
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
          <title>Emergency QR Code</title>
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
            <h2>Emergency QR Code</h2>
            <img src="${qrData.imageUrl}" alt="Emergency QR Code" />
            <p>Scan this code in case of emergency</p>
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

  const handleRegenerate = () => {
    if (!loading) {
      generateQRCode();
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-red-600 mb-4"></div>
        <p className="text-gray-600">Generating your QR code...</p>
      </div>
    );
  }

  if (error && !qrData) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="text-red-600 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-gray-600 mb-4">{error}</p>
        <button
          onClick={handleRegenerate}
          className="bg-red-600 text-white py-2 px-6 rounded-lg hover:bg-red-700 transition"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center p-8">
      <h2 className="text-2xl font-bold mb-6 text-center">Your Emergency QR Code</h2>
      
      {/* QR Code Image */}
      <div className="mb-6 bg-white p-4 rounded-lg shadow-lg">
        <img
          src={qrData.imageUrl}
          alt="Emergency QR Code"
          className="w-[400px] h-[400px]"
          loading="eager"
          decoding="async"
        />
      </div>

      {/* Instructions */}
      <p className="text-gray-600 text-center mb-6 max-w-md">
        Display this QR code on your vehicle or helmet. In case of emergency, anyone can scan it to access your medical information and alert your emergency contacts.
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center">
        <button
          onClick={handleDownload}
          disabled={loading || !qrData?.imageUrl}
          className="bg-blue-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-blue-700 hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          style={{ minHeight: '60px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download
        </button>

        <button
          onClick={handlePrint}
          disabled={loading || !qrData?.imageUrl}
          className="bg-green-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-green-700 hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          style={{ minHeight: '60px' }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>

        <button
          onClick={handleRegenerate}
          disabled={loading}
          className="bg-gray-600 text-white py-3 px-6 rounded-lg shadow-md hover:bg-gray-700 hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
          style={{ minHeight: '60px' }}
        >
          {loading ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Generating...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Regenerate
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default QRCodeDisplay;
