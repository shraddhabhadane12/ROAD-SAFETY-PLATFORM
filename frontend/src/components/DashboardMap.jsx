import { useEffect, useRef, useState } from 'react';
import api from '../utils/api';
import { showError } from '../utils/toast';

const DashboardMap = ({ onMarkerClick, refreshTrigger }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [fetchingAlerts, setFetchingAlerts] = useState(false);

  // Load Google Maps JavaScript API
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey || apiKey === 'test-google-maps-api-key') {
      console.warn('Google Maps API key not configured - using fallback view');
      setLoading(false);
      setMapLoaded(false);
      return;
    }

    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      setMapLoaded(true);
      return;
    }

    // Load Google Maps script
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setMapLoaded(true);
    };
    script.onerror = () => {
      console.error('Failed to load Google Maps API');
      showError('Failed to load Google Maps - using fallback view');
      setLoading(false);
    };
    
    document.head.appendChild(script);

    return () => {
      // Cleanup script if component unmounts before loading
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  // Initialize map centered on India
  useEffect(() => {
    if (!mapLoaded || !mapRef.current || mapInstanceRef.current) {
      return;
    }

    try {
      // Center on India (approximate center coordinates)
      const indiaCenter = { lat: 20.5937, lng: 78.9629 };
      
      const map = new window.google.maps.Map(mapRef.current, {
        center: indiaCenter,
        zoom: 5,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
      });

      mapInstanceRef.current = map;
      setLoading(false);
    } catch (error) {
      console.error('Error initializing map:', error);
      showError('Failed to initialize map');
      setLoading(false);
    }
  }, [mapLoaded]);

  // Fetch alerts from API
  const fetchAlerts = async () => {
    try {
      setFetchingAlerts(true);
      const response = await api.get('/api/dashboard/alerts');
      
      if (response.data.success) {
        setAlerts(response.data.alerts);
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
      if (error.response?.status !== 401) {
        showError('Failed to fetch alerts');
      }
    } finally {
      setFetchingAlerts(false);
    }
  };

  // Fetch alerts on mount and set up auto-refresh
  useEffect(() => {
    // Fetch alerts even without map
    fetchAlerts();

    // Auto-refresh every 5 seconds for real-time updates
    const intervalId = setInterval(fetchAlerts, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [refreshTrigger]);

  // Update markers when alerts change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.google) {
      return;
    }

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    // Create new markers for each alert
    alerts.forEach(alert => {
      const position = {
        lat: alert.location.lat,
        lng: alert.location.lng,
      };

      // Determine marker color based on status
      const markerColor = alert.status === 'active' ? 'red' : 'yellow';
      
      // Create marker icon URL (using Google Charts API for colored markers)
      const iconUrl = `http://maps.google.com/mapfiles/ms/icons/${markerColor}-dot.png`;

      const marker = new window.google.maps.Marker({
        position,
        map: mapInstanceRef.current,
        title: `Alert ${alert.alertNumber}`,
        icon: iconUrl,
      });

      // Add click listener to open alert details popup
      marker.addListener('click', () => {
        if (onMarkerClick) {
          onMarkerClick(alert);
        }
      });

      markersRef.current.push(marker);
    });
  }, [alerts, onMarkerClick]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  if (!mapLoaded) {
    // Fallback: List view when Google Maps is not available
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-yellow-800 font-semibold mb-1">⚠️ Map View Unavailable</p>
          <p className="text-yellow-700 text-sm">
            Google Maps API key not configured. Showing list view instead.
          </p>
          <p className="text-yellow-600 text-xs mt-2">
            To enable map view, add a valid Google Maps API key to your .env file
          </p>
        </div>

        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">Active Emergency Alerts</h3>
          <div className="flex items-center gap-2">
            {fetchingAlerts && (
              <svg className="animate-spin h-4 w-4 text-blue-600" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
            <span className="text-sm text-gray-600">
              {alerts.length} alert{alerts.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex gap-4 mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-600 rounded-full"></div>
            <span className="text-sm text-gray-700">Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-sm text-gray-700">Dispatched</span>
          </div>
        </div>

        {/* Alerts List */}
        {alerts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-lg font-medium">No active alerts</p>
            <p className="text-sm mt-1">All emergency situations are resolved</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {alerts.map((alert) => (
              <div
                key={alert._id}
                onClick={() => onMarkerClick && onMarkerClick(alert)}
                className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${
                      alert.status === 'active' ? 'bg-red-600' : 'bg-yellow-500'
                    }`}></div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">{alert.alertNumber}</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          alert.status === 'active' 
                            ? 'bg-red-100 text-red-700' 
                            : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {alert.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        📍 Location: {alert.location.lat.toFixed(4)}, {alert.location.lng.toFixed(4)}
                      </p>
                      <p className="text-xs text-gray-500">
                        🕐 {new Date(alert.timestamp).toLocaleString()}
                      </p>
                      {alert.victim && (
                        <p className="text-sm text-gray-700 mt-2">
                          👤 {alert.victim.name} • 🩸 {alert.victim.bloodType}
                        </p>
                      )}
                    </div>
                    {alert.incidentReport && alert.incidentReport.photo && alert.incidentReport.photo.imageData && (alert.incidentReport.photo.imageData.startsWith('data:image/') || alert.incidentReport.photo.imageData.length > 100) && (
                      <div className="flex-shrink-0">
                        <img 
                          src={alert.incidentReport.photo.imageData}
                          alt="Scene photo"
                          className="w-16 h-16 object-cover rounded border border-gray-300"
                        />
                      </div>
                    )}
                  </div>
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium ml-2">
                    View Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200 text-center">
          <p className="text-xs text-gray-500">
            Auto-refreshing every 5 seconds
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mapRef} 
        className="w-full h-96 rounded-lg shadow-md"
        style={{ minHeight: '600px' }}
      />
      
      {/* Loading overlay for alert fetching */}
      {fetchingAlerts && (
        <div className="absolute top-4 left-4 bg-white p-3 rounded-lg shadow-md flex items-center gap-2">
          <svg className="animate-spin h-4 w-4 text-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm text-gray-600">Updating alerts...</span>
        </div>
      )}
      
      <div className="absolute top-4 right-4 bg-white p-3 rounded-lg shadow-md">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-red-600 rounded-full"></div>
          <span className="text-sm">Active Alerts</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
          <span className="text-sm">Dispatched Alerts</span>
        </div>
        <div className="mt-2 pt-2 border-t border-gray-200">
          <p className="text-xs text-gray-600">
            Total Alerts: {alerts.length}
          </p>
          <p className="text-xs text-gray-500">
            Auto-refresh: 5s
          </p>
        </div>
      </div>
    </div>
  );
};

export default DashboardMap;
