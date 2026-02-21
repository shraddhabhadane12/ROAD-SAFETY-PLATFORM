import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import LeafletMap from '../components/LeafletMap';
import AlertDetailsPopup from '../components/AlertDetailsPopup';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import { t } from '../utils/translations';
import { useSocketNotifications } from '../hooks/useSocketNotifications';

const AuthorityDashboardPage = () => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [allAlerts, setAllAlerts] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [statistics, setStatistics] = useState({
    active: 0,
    dispatched: 0,
    resolved: 0,
    avgResponseTime: 0,
    today: 0,
    thisWeek: 0,
    thisMonth: 0
  });
  const [loading, setLoading] = useState(true);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');

  const fetchAlerts = async () => {
    try {
      setAlertsLoading(true);
      const activeResponse = await api.get('/api/dashboard/alerts');
      if (activeResponse.data.success) {
        setAlerts(activeResponse.data.alerts);
      }
      const allResponse = await api.get('/api/dashboard/all-alerts');
      if (allResponse.data.success) {
        setAllAlerts(allResponse.data.alerts);
      } else {
        setAllAlerts(activeResponse.data.alerts || []);
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
      setAllAlerts(alerts);
    } finally {
      setAlertsLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await api.get('/api/alert/statistics');
      if (response.data.success) {
        setStatistics(response.data.statistics);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatistics();
    fetchAlerts();
    const interval = setInterval(() => {
      fetchStatistics();
      fetchAlerts();
    }, 10000);
    return () => clearInterval(interval);
  }, [refreshTrigger]);

  const handleLogout = () => {
    localStorage.removeItem('authorityToken');
    navigate('/authority/login');
  };

  const handleMarkerClick = (alert) => {
    setSelectedAlert(alert);
  };

  const handleClosePopup = () => {
    setSelectedAlert(null);
  };

  const handleAlertUpdated = () => {
    setRefreshTrigger(prev => prev + 1);
    setSelectedAlert(null);
    fetchStatistics();
  };

  // ⚡ Real-time socket notifications
  const handleSocketNewAlert = useCallback(() => {
    // Refresh data immediately when a new alert comes in
    fetchAlerts();
    fetchStatistics();
    setRefreshTrigger(prev => prev + 1);
  }, []);

  const handleSocketAlertUpdate = useCallback(() => {
    fetchAlerts();
    fetchStatistics();
    setRefreshTrigger(prev => prev + 1);
  }, []);

  useSocketNotifications(handleSocketNewAlert, handleSocketAlertUpdate);

  const statCards = [
    {
      label: t('activeAlerts', language),
      value: statistics.active,
      sub: t('needsAttention', language),
      gradient: 'from-red-500 to-rose-600',
      shadow: 'shadow-red-500/20',
      icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
    },
    {
      label: t('dispatchedAlerts', language),
      value: statistics.dispatched,
      sub: t('helpOnWay', language),
      gradient: 'from-amber-500 to-orange-600',
      shadow: 'shadow-amber-500/20',
      icon: 'M13 10V3L4 14h7v7l9-11h-7z'
    },
    {
      label: t('resolvedToday', language),
      value: statistics.today,
      sub: t('successfullyHandled', language),
      gradient: 'from-emerald-500 to-green-600',
      shadow: 'shadow-emerald-500/20',
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'
    },
    {
      label: t('avgResponseTime', language),
      value: statistics.avgResponseTime > 0 ? `${statistics.avgResponseTime}m` : 'N/A',
      sub: t('minutesToResolve', language),
      gradient: 'from-blue-500 to-indigo-600',
      shadow: 'shadow-blue-500/20',
      icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z'
    }
  ];

  const secondaryStats = [
    { label: 'This Week', value: `${statistics.thisWeek} alerts`, gradient: 'from-blue-500 to-cyan-500', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { label: 'This Month', value: `${statistics.thisMonth} alerts`, gradient: 'from-purple-500 to-pink-500', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { label: 'Total Resolved', value: `${statistics.resolved} alerts`, gradient: 'from-emerald-500 to-teal-500', icon: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z' }
  ];

  const tabs = [
    { key: 'active', label: 'Active Reports', color: 'red', dot: 'bg-red-400' },
    { key: 'dispatched', label: 'Dispatched', color: 'amber', dot: 'bg-amber-400' },
    { key: 'resolved', label: 'Resolved', color: 'emerald', dot: 'bg-emerald-400' }
  ];

  return (
    <div className="min-h-screen bg-animated-gradient relative overflow-hidden">
      {/* Ambient orbs */}
      <div className="absolute top-[-10%] left-[-5%] w-[400px] h-[400px] bg-emerald-600/5 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-amber-600/5 rounded-full blur-[120px]" />

      {/* Header */}
      <header className="relative z-10 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3 animate-fade-in">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/30">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-white">{t('emergencyResponseCenter', language)}</h1>
                <p className="text-xs text-gray-500">{t('realTimeMonitoring', language)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <LanguageSwitcher />
              <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-emerald-400 text-xs font-semibold hidden sm:inline">LIVE</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 py-2.5 px-4 rounded-xl hover:bg-red-500/20 hover:border-red-500/30 transition-all duration-300 font-medium text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="hidden sm:inline">{t('logout', language)}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Primary Stat Cards */}
        <div className="animate-fade-in-up mb-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((card, i) => (
            <div key={i} className={`glass-dark rounded-2xl p-4 sm:p-5 card-hover ${card.shadow}`}>
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 bg-gradient-to-br ${card.gradient} rounded-xl flex items-center justify-center shadow-lg`}>
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} />
                  </svg>
                </div>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-white mb-1">
                {loading ? '--' : card.value}
              </p>
              <p className="text-xs sm:text-sm font-medium text-gray-400">{card.label}</p>
              <p className="text-xs text-gray-600 mt-1">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Secondary Stats */}
        <div className="animate-fade-in-up delay-200 mb-6 grid grid-cols-3 gap-3 sm:gap-4">
          {secondaryStats.map((stat, i) => (
            <div key={i} className="glass-dark rounded-2xl p-4 flex items-center gap-3">
              <div className={`w-9 h-9 bg-gradient-to-br ${stat.gradient} rounded-xl flex items-center justify-center shadow-lg flex-shrink-0`}>
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={stat.icon} />
                </svg>
              </div>
              <div>
                <p className="text-sm sm:text-base font-bold text-white">{loading ? '--' : stat.value}</p>
                <p className="text-xs text-gray-500">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Map Section */}
        <div className="animate-fade-in-up delay-300 glass-dark rounded-3xl overflow-hidden mb-6">
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">Live Emergency Alerts</h2>
                <p className="text-xs text-gray-500">Monitoring active incidents</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-emerald-400 text-xs font-semibold">LIVE</span>
            </div>
          </div>
          <div className="p-4 sm:p-6 bg-slate-900/50">
            <LeafletMap
              onMarkerClick={handleMarkerClick}
              refreshTrigger={refreshTrigger}
            />
          </div>
        </div>

        {/* Alerts Table */}
        <div className="animate-fade-in-up delay-400 glass-dark rounded-3xl overflow-hidden">
          {/* Table Header */}
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">Alert Records</h2>
                <p className="text-xs text-gray-500">{allAlerts.length} total alerts</p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex px-4 sm:px-6 border-b border-white/5 bg-white/[0.02]">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 sm:px-6 py-3 text-sm font-medium transition-all border-b-2 ${activeTab === tab.key
                  ? `text-${tab.color}-400 border-${tab.color}-400`
                  : 'text-gray-500 border-transparent hover:text-gray-300 hover:border-gray-600'
                  }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 ${tab.dot} rounded-full`} />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.key[0].toUpperCase() + tab.key.slice(1)}</span>
                  <span className="ml-1 px-1.5 py-0.5 bg-white/5 text-gray-400 rounded text-xs">
                    {allAlerts.filter(a => a.status === tab.key).length}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            {alertsLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-teal-500" />
              </div>
            ) : allAlerts.filter(a => a.status === activeTab).length === 0 ? (
              <div className="text-center py-16">
                <svg className="w-14 h-14 mx-auto mb-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-base font-medium text-gray-400">No {activeTab} alerts</p>
                <p className="text-sm text-gray-600 mt-1">
                  {activeTab === 'active' && 'No active emergencies at the moment'}
                  {activeTab === 'dispatched' && 'No dispatched alerts currently'}
                  {activeTab === 'resolved' && 'No resolved alerts yet'}
                </p>
              </div>
            ) : (
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Alert #</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Severity</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Injured</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Victim Info</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Location</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Time</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Photo</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allAlerts.filter(a => a.status === activeTab).map((alert) => (
                    <tr key={alert._id} className="border-b border-white/5 hover:bg-white/[0.03] transition-colors">
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-white">{alert.alertNumber}</span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${alert.status === 'active'
                          ? 'bg-red-500/15 text-red-400 border border-red-500/20'
                          : alert.status === 'dispatched'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                          }`}>
                          {alert.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {alert.incidentReport?.severity ? (
                          <div className="flex flex-col gap-1">
                            <span className={`px-2.5 py-1 inline-flex text-xs font-bold rounded-lg ${alert.incidentReport.severity.level === 'critical'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                              : alert.incidentReport.severity.level === 'high'
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                : alert.incidentReport.severity.level === 'medium'
                                  ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                                  : 'bg-green-500/20 text-green-400 border border-green-500/30'
                              }`}>
                              {alert.incidentReport.severity.level === 'critical' && '🚨 '}
                              {alert.incidentReport.severity.level === 'high' && '⚠️ '}
                              {alert.incidentReport.severity.level.toUpperCase()}
                            </span>
                            <span className="text-xs text-gray-600">
                              {Math.round(alert.incidentReport.severity.confidence * 100)}% conf
                            </span>
                          </div>
                        ) : (
                          <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/5 text-gray-500">
                            ANALYZING
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {alert.incidentReport?.injuredCount > 0 ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-extrabold rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 shadow-sm shadow-red-500/10">
                            🚑 {alert.incidentReport.injuredCount}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-600">0</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {alert.victim ? (
                          <div className="text-sm">
                            <div className="font-semibold text-white">{alert.victim.name}</div>
                            <div className="text-gray-500 text-xs">Blood: {alert.victim.bloodType}</div>
                            {alert.victim.allergies && alert.victim.allergies.length > 0 && (
                              <div className="text-xs text-red-400 mt-0.5">⚠ {alert.victim.allergies.join(', ')}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-600">No data</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="text-sm">
                          <div className="text-gray-300">{alert.location.lat.toFixed(4)}, {alert.location.lng.toFixed(4)}</div>
                          <a
                            href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-400 hover:text-emerald-300 text-xs font-medium"
                          >
                            View on Map →
                          </a>
                        </div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-300">{new Date(alert.timestamp).toLocaleDateString()}</div>
                        <div className="text-xs text-gray-600">{new Date(alert.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {alert.incidentReport && alert.incidentReport.photo && alert.incidentReport.photo.imageData ? (
                          <img
                            src={alert.incidentReport.photo.imageData}
                            alt="Incident"
                            className="w-24 h-20 object-cover rounded-xl border-2 border-white/10 cursor-pointer hover:scale-105 hover:border-emerald-500/40 shadow-lg shadow-black/20 transition-all duration-300"
                            onClick={() => setSelectedAlert(alert)}
                          />
                        ) : (
                          <span className="text-xs text-gray-600 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">No photo</span>
                        )}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <button
                          onClick={() => setSelectedAlert(alert)}
                          className="text-emerald-400 hover:text-emerald-300 font-semibold text-sm transition-colors"
                        >
                          View →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>

      {/* Alert Details Popup */}
      {selectedAlert && (
        <AlertDetailsPopup
          alert={selectedAlert}
          onClose={handleClosePopup}
          onAlertUpdated={handleAlertUpdated}
        />
      )}
    </div>
  );
};

export default AuthorityDashboardPage;
