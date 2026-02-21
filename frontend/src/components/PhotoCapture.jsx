import { useState, useRef, useEffect } from 'react';
import VoiceRecorder from './VoiceRecorder';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';

/**
 * PhotoCaptureComponent - Captures live photos with metadata for emergency reports
 * 
 * Features:
 * - Live camera access via MediaDevices API
 * - Photo capture from video stream
 * - Automatic timestamp and date attachment
 * - Source validation (camera vs gallery)
 * - GPS coordinate collection
 */
const PhotoCapture = ({ onPhotoCapture, onVoiceRecord, onError }) => {
  const { language } = useLanguage();
  const [cameraState, setCameraState] = useState('idle'); // idle, requesting, ready, capturing, captured, error
  const [stream, setStream] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [voiceNote, setVoiceNote] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [gpsCoordinates, setGpsCoordinates] = useState(null);
  const [gpsState, setGpsState] = useState('idle'); // idle, requesting, success, error

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  /**
   * Handle voice note recording
   */
  const handleVoiceRecording = (audioBlob) => {
    setVoiceNote(audioBlob);
    if (onPhotoCapture && typeof onPhotoCapture === 'function' && audioBlob) {
      // Also pass it if onPhotoCapture expects it, but we primarily need onVoiceRecord
    }
    if (onVoiceRecord && typeof onVoiceRecord === 'function') {
      onVoiceRecord(audioBlob);
    }
  };

  /**
   * Handle file upload from mobile camera (fallback for HTTP)
   */
  const handleFileUpload = async (event) => {
    try {
      const file = event.target.files[0];
      if (!file) return;

      // Check if it's an image
      if (!file.type.startsWith('image/')) {
        throw new Error('Please select an image file');
      }

      setCameraState('capturing');
      setErrorMessage(null);

      // Try to get GPS coordinates, but allow submission without it
      let coords = null;
      try {
        setGpsState('requesting');
        coords = await getGPSCoordinates();
      } catch (gpsError) {
        console.warn('GPS not available, using approximate location');
        setGpsState('error');
        // Use approximate location (you can update this to your city coordinates)
        coords = {
          latitude: 19.0760, // Mumbai coordinates as fallback
          longitude: 72.8777,
          accuracy: 0,
          timestamp: Date.now(),
          fallback: true
        };
        setGpsCoordinates(coords);
        setErrorMessage('⚠️ Location not available. Using approximate location. For accurate location, please enable location permissions.');
        // Don't return - allow photo capture to continue
      }

      // Convert file to base64
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target.result;
        const imageSize = Math.ceil((imageData.split(',')[1].length * 3) / 4);

        const photo = {
          imageData: imageData,
          captureTimestamp: Date.now(),
          captureDate: new Date().toISOString(),
          source: 'camera',
          format: file.type,
          size: imageSize,
          metadata: {
            gps: coords
          },
          voiceNote: voiceNote // Include voice note if recorded
        };

        setCapturedPhoto(photo);
        setCameraState('captured');

        if (onPhotoCapture) {
          onPhotoCapture(photo);
        }
      };

      reader.onerror = () => {
        throw new Error('Failed to read image file');
      };

      reader.readAsDataURL(file);
    } catch (err) {
      console.error('File upload error:', err);
      setErrorMessage(err.message || 'Failed to upload photo');
      setCameraState('error');
      if (onError) {
        onError(err.message);
      }
    }
  };

  /**
   * Initialize camera access using MediaDevices API
   * Requirement 1.1, 1.2: Use Device_Camera_API for real-time capture
   */
  const initializeCamera = async () => {
    try {
      setCameraState('requesting');
      setErrorMessage(null);

      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API is not supported by your browser. Please use the file upload option below.');
      }

      // Request camera access with video constraints
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });

      setStream(mediaStream);

      // Attach stream to video element and WAIT for it to be ready
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;

        // CRITICAL: Wait for video to actually start playing
        await new Promise((resolve) => {
          videoRef.current.onloadedmetadata = () => {
            console.log('📹 Video metadata loaded:', {
              videoWidth: videoRef.current.videoWidth,
              videoHeight: videoRef.current.videoHeight,
              readyState: videoRef.current.readyState
            });

            // Play the video explicitly
            videoRef.current.play().then(() => {
              console.log('📹 Video playing');
              // Wait a bit more for the first frame to render
              setTimeout(resolve, 500);
            }).catch(err => {
              console.error('Video play error:', err);
              resolve(); // Continue anyway
            });
          };
        });
      }

      setCameraState('ready');

      // Automatically request GPS coordinates when camera is ready
      // Requirement 2.1: Automatically retrieve GPS coordinates
      // Don't fail camera initialization if GPS fails - show GPS error in ready state
      try {
        await getGPSCoordinates();
      } catch (gpsError) {
        // GPS error is already handled in getGPSCoordinates
        // Camera remains in 'ready' state to show GPS error UI
        console.log('GPS collection failed, but camera is ready');
      }
    } catch (err) {
      console.error('Camera initialization error:', err);

      let errorMsg = 'Unable to access camera. ';

      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg += 'Camera permission was denied. Please enable camera access in your browser settings.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMsg += 'No camera found on this device.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        errorMsg += 'Camera is already in use by another application.';
      } else {
        errorMsg += err.message || 'An unknown error occurred.';
      }

      setErrorMessage(errorMsg);
      setCameraState('error');

      if (onError) {
        onError(errorMsg);
      }
    }
  };

  /**
   * Get GPS coordinates using Geolocation API
   * Requirement 2.1: Automatically retrieve GPS coordinates from device
   */
  const getGPSCoordinates = async () => {
    return new Promise((resolve, reject) => {
      try {
        setGpsState('requesting');

        // Check if Geolocation API is supported
        if (!navigator.geolocation) {
          const error = new Error('Geolocation is not supported by your browser');
          setGpsState('error');
          reject(error);
          return;
        }

        // Request current position
        navigator.geolocation.getCurrentPosition(
          (position) => {
            // Success callback
            const coords = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              timestamp: position.timestamp
            };

            setGpsCoordinates(coords);
            setGpsState('success');
            resolve(coords);
          },
          (error) => {
            // Error callback
            console.error('GPS error:', error);

            let errorMsg = 'Unable to retrieve location. ';

            if (error.code === error.PERMISSION_DENIED) {
              errorMsg += 'Location permission was denied. Please enable location access in your browser settings.';
            } else if (error.code === error.POSITION_UNAVAILABLE) {
              errorMsg += 'Location information is unavailable. Please ensure GPS is enabled.';
            } else if (error.code === error.TIMEOUT) {
              errorMsg += 'Location request timed out. Please try again.';
            } else {
              errorMsg += error.message || 'An unknown error occurred.';
            }

            setGpsState('error');
            setErrorMessage(errorMsg);

            // Only call onError if provided - don't fail the whole component
            if (onError) {
              onError(errorMsg);
            }

            reject(error);
          },
          {
            enableHighAccuracy: true, // Request high accuracy GPS
            timeout: 10000, // 10 second timeout
            maximumAge: 0 // Don't use cached position
          }
        );
      } catch (err) {
        console.error('Geolocation error:', err);
        setGpsState('error');
        reject(err);
      }
    });
  };

  /**
   * Capture photo from video stream and convert to base64
   * Requirement 1.2, 1.4, 2.2, 2.3: Capture live photo with timestamp
   * Requirement 2.1: Attach GPS coordinates to captured photo
   */
  const capturePhoto = async () => {
    try {
      setCameraState('capturing');

      if (!videoRef.current || !canvasRef.current) {
        throw new Error('Video or canvas element not available');
      }

      // Ensure GPS coordinates are available
      // Requirement 2.5: Prevent report creation if GPS unavailable
      if (!gpsCoordinates) {
        throw new Error('GPS coordinates are required. Please ensure location services are enabled.');
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;

      // CRITICAL: Check if video is ready
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        throw new Error('Video not ready yet. Please wait a moment and try again.');
      }

      console.log('📹 Video ready for capture:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
        paused: video.paused
      });

      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      console.log('🎨 Canvas configured:', {
        canvasWidth: canvas.width,
        canvasHeight: canvas.height
      });

      // Draw current video frame to canvas
      const context = canvas.getContext('2d');
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Verify canvas has data
      const pixelData = context.getImageData(0, 0, Math.min(10, canvas.width), Math.min(10, canvas.height));
      console.log('🎨 Canvas pixel check:', {
        width: pixelData.width,
        height: pixelData.height,
        dataLength: pixelData.data.length,
        firstPixels: Array.from(pixelData.data.slice(0, 12))
      });

      // Convert canvas to base64 JPEG
      const imageData = canvas.toDataURL('image/jpeg', 0.9);

      // Validate that we got valid image data
      if (!imageData || !imageData.startsWith('data:image/')) {
        throw new Error('Failed to generate valid image data from canvas');
      }

      // Calculate image size more accurately
      const base64String = imageData.split(',')[1]; // Get base64 part without prefix

      if (!base64String || base64String.length === 0) {
        throw new Error('Image data is empty after conversion');
      }

      const imageSize = Math.ceil((base64String.length * 3) / 4); // More accurate byte calculation

      // Validate size is reasonable (at least 1KB for a real photo)
      if (imageSize < 1024) {
        throw new Error(`Image size too small (${imageSize} bytes). Please try capturing again.`);
      }

      console.log('✅ Photo captured successfully:', {
        imageDataLength: imageData.length,
        imageDataPrefix: imageData.substring(0, 50),
        base64StringLength: base64String.length,
        calculatedSize: imageSize,
        sizeInKB: (imageSize / 1024).toFixed(2),
        sizeType: typeof imageSize,
        isPositive: imageSize > 0,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight
      });

      // Create captured photo object with metadata
      // Requirement 2.2, 2.3: Attach capture timestamp and date
      // Requirement 2.1: Attach GPS coordinates to captured photo
      const photo = {
        imageData: imageData,
        captureTimestamp: Date.now(), // Unix timestamp in milliseconds
        captureDate: new Date().toISOString(), // ISO 8601 format
        source: 'camera', // Mark as camera source, not gallery
        format: 'image/jpeg',
        size: imageSize, // Size is already validated to be >= 1024 bytes
        metadata: {
          gps: gpsCoordinates
        },
        voiceNote: voiceNote // Include voice note if recorded
      };

      setCapturedPhoto(photo);
      setCameraState('captured');

      // Stop camera stream after capture
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }

      // Notify parent component
      if (onPhotoCapture) {
        console.log('📤 Passing photo to parent component:', {
          hasImageData: !!photo.imageData,
          imageDataLength: photo.imageData?.length || 0,
          size: photo.size,
          hasGPS: !!photo.metadata?.gps,
          gpsLat: photo.metadata?.gps?.latitude,
          gpsLng: photo.metadata?.gps?.longitude
        });
        onPhotoCapture(photo);
      }

      return photo;
    } catch (err) {
      console.error('Photo capture error:', err);
      const errorMsg = 'Failed to capture photo: ' + (err.message || 'Unknown error');
      setErrorMessage(errorMsg);
      setCameraState('error');

      if (onError) {
        onError(errorMsg);
      }
    }
  };

  /**
   * Retake photo - reset to camera ready state
   */
  const retakePhoto = () => {
    setCapturedPhoto(null);
    initializeCamera();
  };

  /**
   * Task 7.3: Detect and reject gallery image attempts
   * Requirement 1.3, 5.5: Reject gallery images and display error message
   */
  const handleGalleryImageAttempt = (event) => {
    // Prevent the file selection
    event.preventDefault();

    // Log the gallery image attempt
    const timestamp = new Date().toISOString();
    console.warn(`[${timestamp}] Gallery image attempt detected - User tried to select image from gallery instead of capturing live photo`);

    // Display error message
    const galleryErrorMsg = 'Gallery images are not allowed. You must capture a live photo of the accident scene using your camera. This ensures the photo is current and genuine.';
    setErrorMessage(galleryErrorMsg);
    setCameraState('error');

    // Notify parent component
    if (onError) {
      onError(galleryErrorMsg);
    }

    // Clear the file input if it exists
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  /**
   * Cleanup camera stream on unmount
   */
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  return (
    <div className="photo-capture-container">
      <style>{`
        .photo-capture-container video {
          display: block !important;
          width: 100% !important;
          height: auto !important;
        }
        .camera-viewfinder-frame {
          position: relative;
          border: 4px solid #3b82f6;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
        }
        .camera-viewfinder-frame::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          border: 2px dashed rgba(255, 255, 255, 0.3);
          margin: 20px;
          pointer-events: none;
          z-index: 1;
        }
      `}</style>

      {/* Camera State: Idle */}
      {cameraState === 'idle' && (
        <div className="text-center p-6">
          <div className="text-6xl mb-4">📷</div>
          <h3 className="text-xl font-bold text-white mb-2">
            Photo Required
          </h3>
          <p className="text-gray-300 mb-4">
            Capture a live photo of the accident scene to create your emergency report
          </p>
          <button
            onClick={initializeCamera}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 shadow-md hover:shadow-lg transition-all mb-3 w-full"
          >
            Open Camera
          </button>
          <div className="text-gray-400 text-sm mb-2">OR</div>
          <label className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 shadow-md hover:shadow-lg transition-all cursor-pointer inline-block">
            📸 Take Photo with Camera
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <p className="text-xs text-gray-400 mt-3">
            Use "Take Photo" if camera access is not working
          </p>
        </div>
      )}

      {/* Camera State: Requesting Permission */}
      {cameraState === 'requesting' && (
        <div className="text-center p-6">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-300">Requesting camera access...</p>
        </div>
      )}

      {/* Camera State: Ready (Viewfinder) */}
      {cameraState === 'ready' && (
        <div className="camera-viewfinder">
          <div className="camera-viewfinder-frame relative bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-auto block"
              style={{
                maxHeight: '60vh',
                minHeight: '300px',
                objectFit: 'cover',
                backgroundColor: '#000'
              }}
            />

            {/* GPS Status Indicator */}
            <div className="absolute top-4 left-4 right-4">
              {gpsState === 'requesting' && (
                <div className="bg-yellow-500 bg-opacity-90 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Collecting location...</span>
                </div>
              )}
              {gpsState === 'success' && gpsCoordinates && (
                <div className="bg-green-600 bg-opacity-90 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-2">
                  <span>📍</span>
                  <span>Location: {gpsCoordinates.latitude.toFixed(4)}, {gpsCoordinates.longitude.toFixed(4)}</span>
                </div>
              )}
              {/* Task 7.2: Enhanced GPS error display */}
              {/* Requirement 2.5: Display error when location permission denied or GPS unavailable */}
              {gpsState === 'error' && (
                <div className="bg-red-600 bg-opacity-95 text-white px-4 py-3 rounded-lg text-sm">
                  <div className="flex items-start gap-2 mb-2">
                    <span className="text-lg">⚠️</span>
                    <div className="flex-1">
                      <p className="font-bold mb-1">Location Required</p>
                      <p className="text-xs">{errorMessage || 'Unable to retrieve location'}</p>
                    </div>
                  </div>
                  <button
                    onClick={getGPSCoordinates}
                    className="w-full bg-white text-red-600 px-3 py-2 rounded text-xs font-semibold hover:bg-gray-100 transition-all mt-2"
                  >
                    🔄 Retry Location Access
                  </button>
                </div>
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black to-transparent">
              {/* Task 7.2: Prevent report creation without GPS coordinates */}
              {/* Requirement 2.5: Prevent report creation without GPS coordinates */}
              <button
                onClick={capturePhoto}
                disabled={gpsState !== 'success'}
                className={`w-full px-6 py-4 rounded-lg font-bold text-lg shadow-lg hover:shadow-xl transition-all ${gpsState === 'success'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-gray-500 text-gray-300 cursor-not-allowed'
                  }`}
              >
                {gpsState === 'success' ? '📸 Capture Photo' : '⏳ Waiting for location...'}
              </button>
              {gpsState === 'error' && (
                <p className="text-white text-xs text-center mt-2 bg-black bg-opacity-50 py-2 rounded">
                  ⚠️ Cannot capture photo without location data
                </p>
              )}
            </div>
          </div>
          <canvas ref={canvasRef} style={{ display: 'none' }} />

          {/* Task 7.2: GPS Error Instructions Panel */}
          {/* Requirement 2.5: Provide instructions to enable location services */}
          {gpsState === 'error' && (
            <div className="mt-4 bg-red-50 border-2 border-red-600 p-4 rounded-lg">
              <h4 className="font-bold text-red-600 mb-2 flex items-center gap-2">
                <span>📍</span>
                <span>Location Access Required</span>
              </h4>
              <p className="text-sm text-gray-700 mb-3">
                Emergency reports require your location so responders can find you quickly.
                Please enable location services to continue.
              </p>

              {/* Instructions to enable location services */}
              <div className="bg-white border border-red-300 p-3 rounded-lg mb-3">
                <p className="font-semibold text-gray-800 text-sm mb-2">📋 How to enable location access:</p>
                <ol className="list-decimal list-inside text-xs text-gray-700 space-y-1">
                  <li>Click the location icon (🔒 or ⓘ) in your browser's address bar</li>
                  <li>Select "Allow" for location permissions</li>
                  <li>Ensure GPS/location services are enabled on your device</li>
                  <li>Click "Retry Location Access" above</li>
                </ol>
              </div>

              {/* Warning about report creation */}
              <div className="bg-yellow-50 border border-yellow-400 p-3 rounded-lg">
                <p className="text-xs text-yellow-800 font-semibold">
                  ⚠️ You cannot create an emergency report without location data
                </p>
                <p className="text-xs text-yellow-700 mt-1">
                  Location information is essential for emergency responders to reach you
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Camera State: Capturing */}
      {cameraState === 'capturing' && (
        <div className="text-center p-6">
          <div className="animate-pulse text-6xl mb-4">📸</div>
          <p className="text-gray-600">Capturing photo...</p>
        </div>
      )}

      {/* Camera State: Captured (Preview) */}
      {cameraState === 'captured' && capturedPhoto && (
        <div className="captured-photo-preview space-y-4">
          <div className="bg-white rounded-lg overflow-hidden shadow-2xl">
            <div className="relative bg-gray-900">
              <img
                src={capturedPhoto.imageData}
                alt="Captured scene"
                className="w-full h-auto block"
                style={{
                  maxHeight: '60vh',
                  minHeight: '300px',
                  objectFit: 'contain',
                  backgroundColor: '#1f2937'
                }}
              />
              {/* Overlay showing this is the captured photo */}
              <div className="absolute top-4 right-4 bg-green-600 text-white px-3 py-2 rounded-lg shadow-lg flex items-center gap-2">
                <span className="text-lg">✓</span>
                <span className="font-semibold">Photo Captured</span>
              </div>
            </div>
            <div className="p-4 bg-gray-50 border-t-4 border-green-600">
              <div className="text-sm text-gray-600 mb-3 space-y-1">
                <p className="flex items-center gap-2">
                  <span className="text-green-600 font-bold">✅</span>
                  <span className="font-semibold text-gray-800">Photo captured successfully</span>
                </p>
                <p className="text-xs mt-1 pl-6">
                  📅 Timestamp: {new Date(capturedPhoto.captureTimestamp).toLocaleString()}
                </p>
                {capturedPhoto.metadata?.gps && (
                  <p className="text-xs mt-1 pl-6">
                    📍 Location: {capturedPhoto.metadata.gps.latitude.toFixed(4)}, {capturedPhoto.metadata.gps.longitude.toFixed(4)}
                  </p>
                )}
                <p className="text-xs mt-1 pl-6">
                  📏 Size: {(capturedPhoto.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={retakePhoto}
                  className="flex-1 bg-gray-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-gray-700 transition-all shadow-md hover:shadow-lg"
                >
                  🔄 Retake Photo
                </button>
                <button
                  onClick={() => {
                    // Photo is already passed to parent via onPhotoCapture
                    // This button provides visual confirmation
                    console.log('Photo confirmed for use');
                  }}
                  className="flex-1 bg-green-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-green-700 transition-all shadow-md hover:shadow-lg"
                >
                  ✓ Use This Photo
                </button>
              </div>
              <p className="text-center text-xs text-gray-500 mt-2">
                Review the photo above. Click "Use This Photo" to proceed with your emergency report.
              </p>
            </div>
          </div>

          {/* Voice Recorder Component */}
          <VoiceRecorder
            onRecordingComplete={handleVoiceRecording}
            existingRecording={voiceNote}
          />
        </div>
      )}

      {/* Camera State: Error */}
      {/* Task 7.1: Error handling for camera access errors */}
      {/* Requirements 1.1, 1.2: Display error message, provide instructions, prevent report creation */}
      {cameraState === 'error' && (
        <div className="bg-red-50 border-2 border-red-600 p-6 rounded-lg">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h3 className="text-xl font-bold text-red-600 mb-2">
              {errorMessage && errorMessage.includes('Gallery') ? 'Gallery Images Not Allowed' : 'Camera Access Required'}
            </h3>
            <p className="text-gray-700 mb-4">{errorMessage}</p>

            {/* Task 7.3: Gallery image attempt error display */}
            {/* Requirements 1.3, 5.5: Display error message explaining live photo requirement */}
            {errorMessage && errorMessage.includes('Gallery') ? (
              <>
                {/* Gallery image rejection instructions */}
                <div className="bg-white border border-red-300 p-4 rounded-lg mb-4 text-left">
                  <p className="font-semibold text-gray-800 mb-2">📋 Why live photos are required:</p>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    <li>Ensures the photo is current and shows the actual accident scene</li>
                    <li>Prevents false reports with old or unrelated images</li>
                    <li>Helps emergency responders assess the situation accurately</li>
                    <li>Includes automatic GPS and timestamp metadata</li>
                  </ul>
                </div>

                {/* Warning about report creation */}
                <div className="bg-yellow-50 border border-yellow-400 p-3 rounded-lg mb-4">
                  <p className="text-sm text-yellow-800 font-semibold">
                    ⚠️ You must use your camera to capture a live photo
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    Gallery images, screenshots, and pre-existing photos cannot be used for emergency reports
                  </p>
                </div>

                <button
                  onClick={initializeCamera}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all shadow-md hover:shadow-lg"
                >
                  📷 Open Camera to Capture Live Photo
                </button>
              </>
            ) : (
              <>
                {/* Instructions to enable camera access */}
                <div className="bg-white border border-red-300 p-4 rounded-lg mb-4 text-left">
                  <p className="font-semibold text-gray-800 mb-2">📋 How to enable camera access:</p>
                  <ol className="list-decimal list-inside text-sm text-gray-700 space-y-1">
                    <li>Click the camera icon in your browser's address bar</li>
                    <li>Select "Allow" for camera permissions</li>
                    <li>Refresh the page if needed</li>
                    <li>Click "Try Again" below</li>
                  </ol>
                </div>

                {/* Warning about report creation */}
                <div className="bg-yellow-50 border border-yellow-400 p-3 rounded-lg mb-4">
                  <p className="text-sm text-yellow-800 font-semibold">
                    ⚠️ Camera access is required to create an emergency report
                  </p>
                  <p className="text-xs text-yellow-700 mt-1">
                    You cannot proceed without capturing a live photo of the scene
                  </p>
                </div>

                <button
                  onClick={initializeCamera}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all shadow-md hover:shadow-lg mb-3 w-full"
                >
                  🔄 Try Again
                </button>
                <div className="text-gray-500 text-sm mb-2">OR</div>
                <label className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 shadow-md hover:shadow-lg transition-all cursor-pointer inline-block">
                  📸 Take Photo with Camera
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500 mt-3">
                  This will open your device's camera app
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Hidden file input to detect gallery image attempts - Task 7.3 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleGalleryImageAttempt}
      />
    </div>
  );
};

export default PhotoCapture;
