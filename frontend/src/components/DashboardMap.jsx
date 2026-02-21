import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../utils/api';
import { showError } from '../utils/toast';

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker icons for different alert statuses
const createCustomIcon = (color) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 5px rgba(0,0,0,0.3);
      ">
        <div style="
          width: 10px;
          height: 10px;
          background-color: white;
          border-radius: 50%;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(45deg);
        "></div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
};

const activeIcon = createCustomIcon('#dc2626'); // red
const dispatchedIcon = createCustomIcon('#eab308'); // yellow
const resolvedIcon = createCustomIcon('#16a34a'); // green

// Component to update map view when alerts change
const MapUpdater = ({ alerts }) => {
  const map = useMap();

  useEffect(() => {
    if (alerts.length > 0) {
      const bounds = L.latLngBounds(
        alerts.map(alert => [alert.location.lat, alert.location.lng])
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [alerts, map]);

  return null;
};

const DashboardMap = ({ onMarkerClick, refreshTrigger }) => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchingAlerts, setFetchingAlerts] = useState(false);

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
      setLoading(false);
    }
  };

  // Fetch alerts on mount and set up auto-refresh
  useEffect(() => {
    fetchAlerts();

    // Auto-refresh every 5 seconds for real-time updates
    const intervalId = setInterval(fetchAlerts, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [refreshTrigger]);

  const getMarkerIcon = (status) => {
    switch (status) {
      case 'active':
        return activeIcon;
      case 'dispatched':
        return dispatchedIcon;
      case 'resolved':
        return resolvedIcon;
      default:
        return activeIcon;
    }
  };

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

  // Default center (India)
  const defaultCenter = [20.5937, 78.9629];
  const defaultZoom = 5;

  return (
    <div className="relative">
      <div className="w-full rounded-lg shadow-md overflow-hidden" style={{ height: '600px' }}>
        <MapContainer
          center={defaultCenter}
          zoom={defaultZoom}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {alerts.map((alert) => (
            <Marker
              key={alert._id}
              position={[alert.location.lat, alert.location.lng]}
              icon={getMarkerIcon(alert.status)}
              eventHandlers={{
                click: () => {
                  if (onMarkerClick) {
                    onMarkerClick(alert);
                  }
                },
              }}
            >
              <Popup>
                <div className="p-2" style={{ minWidth: '200px' }}>
                  <div className="font-bold text-lg mb-2">{alert.alertNumber}</div>
                  <div className="text-sm space-y-1">
                    <p>
                      <span className="font-semibold">Status:</span>{' '}
                      <span className={`px-2 py-1 rounded text-xs ${
                        alert.status === 'active' 
                          ? 'bg-red-100 text-red-700' 
                          : alert.status === 'dispatched'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {alert.status.toUpperCase()}
                      </span>
                    </p>
                    {alert.victim && (
                      <>
                        <p><span className="font-semibold">Name:</span> {alert.victim.name}</p>
                        <p><span className="font-semibold">Blood Type:</span> {alert.victim.bloodType}</p>
                      </>
                    )}
                    <p><span className="font-semibold">Time:</span> {new Date(alert.timestamp).toLocaleString()}</p>
                    <button
                      onClick={() => onMarkerClick && onMarkerClick(alert)}
                      className="mt-2 w-full bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700"
                    >
                      View Full Details
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
          
          <MapUpdater alerts={alerts} />
        </MapContainer>
      </div>
      
      {/* Loading overlay for alert fetching */}
      {fetchingAlerts && (
        <div className="absolute top-4 left-4 bg-white p-3 rounded-lg shadow-md flex items-center gap-2 z-[1000]">
          <svg className="animate-spin h-4 w-4 text-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm text-gray-600">Updating alerts...</span>
        </div>
      )}
      
      {/* Legend */}
      <div className="absolute top-4 right-4 bg-white p-3 rounded-lg shadow-md z-[1000]">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-red-600 rounded-full"></div>
          <span className="text-sm">Active Alerts</span>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
          <span className="text-sm">Dispatched</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-600 rounded-full"></div>
          <span className="text-sm">Resolved</span>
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

      {/* No alerts message */}
      {alerts.length === 0 && !loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-[999] rounded-lg">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-lg font-medium text-gray-700">No active alerts</p>
            <p className="text-sm mt-1 text-gray-500">All emergency situations are resolved</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardMap;
