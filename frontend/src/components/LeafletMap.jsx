import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import './LeafletMap.css';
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

const activeIcon = createCustomIcon('#DC2626'); // Red
const dispatchedIcon = createCustomIcon('#EAB308'); // Yellow

// Component to update map view when alerts change
function MapUpdater({ alerts }) {
  const map = useMap();

  useEffect(() => {
    if (alerts.length > 0) {
      const bounds = alerts.map(alert => [alert.location.lat, alert.location.lng]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [alerts, map]);

  return null;
}

// Heatmap layer component — uses ALL historical alerts to show accident-prone zones
function HeatmapLayer({ allAlerts }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !allAlerts || allAlerts.length === 0) return;

    // Count incidents at each location (cluster nearby points)
    const heatData = allAlerts.map(alert => {
      // Weight: critical/high severity = stronger, active = extra weight
      let weight = 0.5;
      const severity = alert.incidentReport?.severity?.level;
      if (severity === 'critical') weight = 1.0;
      else if (severity === 'high') weight = 0.8;
      else if (severity === 'medium') weight = 0.6;

      if (alert.status === 'active') weight += 0.3;

      return [alert.location.lat, alert.location.lng, weight];
    });

    const heat = L.heatLayer(heatData, {
      radius: 40,
      blur: 30,
      maxZoom: 15,
      max: 1.0,
      minOpacity: 0.4,
      gradient: {
        0.2: '#10b981',   // Low: emerald/green
        0.4: '#f59e0b',   // Medium: amber
        0.6: '#f97316',   // High: orange
        0.8: '#ef4444',   // Very high: red
        1.0: '#dc2626',   // Critical: dark red
      }
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [map, allAlerts]);

  return null;
}

const LeafletMap = ({ onMarkerClick, refreshTrigger }) => {
  const [alerts, setAlerts] = useState([]);
  const [allAlerts, setAllAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchingAlerts, setFetchingAlerts] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(true);

  // Center on India (approximate center coordinates)
  const indiaCenter = [20.5937, 78.9629];
  const defaultZoom = 5;

  // Fetch active alerts from API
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

  // Fetch ALL alerts (including resolved) for heatmap data
  const fetchAllAlerts = async () => {
    try {
      const response = await api.get('/api/dashboard/all-alerts');
      if (response.data.success) {
        setAllAlerts(response.data.alerts);
      }
    } catch (error) {
      console.error('Error fetching all alerts for heatmap:', error);
    }
  };

  // Fetch alerts on mount and set up auto-refresh
  useEffect(() => {
    fetchAlerts();
    fetchAllAlerts();

    // Auto-refresh every 10 seconds
    const intervalId = setInterval(() => {
      fetchAlerts();
      fetchAllAlerts();
    }, 10000);

    return () => {
      clearInterval(intervalId);
    };
  }, [refreshTrigger]);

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

  return (
    <div className="relative">
      <MapContainer
        center={indiaCenter}
        zoom={defaultZoom}
        style={{ height: '600px', width: '100%', borderRadius: '0.5rem' }}
        className="shadow-md"
      >
        {/* Dark-themed map tiles for better contrast with heatmap */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Update map view when alerts change */}
        <MapUpdater alerts={alerts} />

        {/* Heatmap layer — shows accident-prone areas */}
        {showHeatmap && <HeatmapLayer allAlerts={allAlerts} />}

        {/* Render markers for each active or dispatched alert */}
        {alerts.map((alert) => (
          <Marker
            key={alert._id}
            position={[alert.location.lat, alert.location.lng]}
            icon={alert.status === 'active' ? activeIcon : dispatchedIcon}
            eventHandlers={{
              click: () => {
                if (onMarkerClick) {
                  onMarkerClick(alert);
                }
              },
            }}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-bold text-lg mb-2">{alert.alertNumber}</h3>
                <div className="space-y-1 text-sm">
                  <p>
                    <span className="font-semibold">Status:</span>{' '}
                    <span className={`px-2 py-1 rounded text-xs ${alert.status === 'active'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                      }`}>
                      {alert.status.toUpperCase()}
                    </span>
                  </p>
                  {alert.victim && (
                    <>
                      <p><span className="font-semibold">Victim:</span> {alert.victim.name}</p>
                      <p><span className="font-semibold">Blood Type:</span> {alert.victim.bloodType}</p>
                    </>
                  )}
                  <p><span className="font-semibold">Time:</span> {new Date(alert.timestamp).toLocaleString()}</p>
                  <button
                    onClick={() => onMarkerClick && onMarkerClick(alert)}
                    className="mt-2 w-full bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 text-xs"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Render persistent subtle markers (dots) for resolved accidents */}
        {allAlerts.filter(a => a.status === 'resolved').map((alert) => (
          <CircleMarker
            key={alert._id}
            center={[alert.location.lat, alert.location.lng]}
            radius={6}
            pathOptions={{
              fillColor: '#10b981',
              color: 'white',
              weight: 2,
              opacity: 0.8,
              fillOpacity: 0.6
            }}
            eventHandlers={{
              click: () => {
                if (onMarkerClick) {
                  onMarkerClick(alert);
                }
              },
            }}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-bold text-lg mb-1">{alert.alertNumber}</h3>
                <div className="text-xs text-gray-600 mb-2 font-medium italic underline underline-offset-2">Resolved Accident Location</div>
                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold">Victim:</span> {alert.victim?.name || 'Unknown'}</p>
                  <p><span className="font-semibold">Resolved At:</span> {alert.resolvedAt ? new Date(alert.resolvedAt).toLocaleString() : 'N/A'}</p>
                  <button
                    onClick={() => onMarkerClick && onMarkerClick(alert)}
                    className="mt-2 w-full bg-emerald-600 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-700 text-xs font-semibold shadow-sm"
                  >
                    Review Incident History
                  </button>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {/* Loading overlay for alert fetching */}
      {fetchingAlerts && (
        <div className="absolute top-4 left-4 bg-white p-3 rounded-lg shadow-lg flex items-center gap-2 border border-gray-200 animate-fade-in" style={{ zIndex: 1000 }}>
          <svg className="animate-spin h-5 w-5 text-blue-600" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-sm text-gray-700 font-medium">Updating alerts...</span>
        </div>
      )}

      {/* Enhanced Legend with Heatmap Toggle */}
      <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg border border-gray-200" style={{ zIndex: 1000 }}>
        <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Alert Status
        </h3>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-600 rounded-full shadow-sm"></div>
            <span className="text-sm text-gray-700">Active Alerts</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded-full shadow-sm"></div>
            <span className="text-sm text-gray-700">Dispatched</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-emerald-500 rounded-full border-2 border-white shadow-sm"></div>
            <span className="text-sm text-gray-700">Resolved Point</span>
          </div>
        </div>

        {/* Heatmap Toggle */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={() => setShowHeatmap(!showHeatmap)}
            className={`w-full flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg transition-all ${showHeatmap
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-gray-50 text-gray-500 border border-gray-200'
              }`}
          >
            <span className={`w-3 h-3 rounded-full ${showHeatmap ? 'bg-gradient-to-r from-green-400 via-orange-400 to-red-500' : 'bg-gray-300'}`} />
            {showHeatmap ? '🔥 Heatmap ON' : 'Heatmap OFF'}
          </button>

          {/* Heatmap legend */}
          {showHeatmap && (
            <div className="mt-2">
              <p className="text-[10px] text-gray-500 font-medium mb-1">Severity zones</p>
              <div className="h-2 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 via-orange-500 to-red-600" />
              <div className="flex justify-between text-[9px] text-gray-400 mt-0.5">
                <span>Low</span>
                <span>High</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
            <span>Total Alerts:</span>
            <span className="font-bold text-gray-900">{alerts.length}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Auto-refresh: 10s</span>
          </div>
        </div>
      </div>

      {/* Enhanced OpenStreetMap badge */}
      <div className="absolute bottom-4 left-4 bg-white px-3 py-2 rounded-lg shadow-md border border-gray-200" style={{ zIndex: 1000 }}>
        <p className="text-xs text-gray-600 flex items-center gap-1">
          <span>🗺️</span>
          <span>Powered by</span>
          <a href="https://www.openstreetmap.org" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 font-medium hover:underline">
            OpenStreetMap
          </a>
        </p>
      </div>
    </div>
  );
};

export default LeafletMap;
