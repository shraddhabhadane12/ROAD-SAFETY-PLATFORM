import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

// Emergency siren sound — generated in-browser using Web Audio API
const playAlertSound = () => {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();

        // Create an urgent two-tone siren
        const playTone = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = freq;
            osc.type = 'square';
            gain.gain.setValueAtTime(0.15, startTime);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
            osc.start(startTime);
            osc.stop(startTime + duration);
        };

        // Two-tone siren pattern: hi-lo-hi-lo
        const now = ctx.currentTime;
        playTone(880, now, 0.15);
        playTone(660, now + 0.15, 0.15);
        playTone(880, now + 0.30, 0.15);
        playTone(660, now + 0.45, 0.15);
    } catch (e) {
        console.warn('Could not play alert sound:', e);
    }
};

/**
 * Custom hook for real-time socket.io notifications on the Authority Dashboard.
 * Connects to the backend WebSocket server, joins the "authority-room",
 * and listens for new-alert and alert-updated events.
 *
 * @param {Function} onNewAlert - Called when a new emergency alert is received
 * @param {Function} onAlertUpdated - Called when an alert status changes
 */
export const useSocketNotifications = (onNewAlert, onAlertUpdated) => {
    const socketRef = useRef(null);

    const handleNewAlert = useCallback((data) => {
        console.log('🚨 New alert received via socket:', data);

        // Play urgent siren sound
        playAlertSound();

        // Show a persistent toast notification
        toast.error(
            <div>
                <div className="font-bold text-base">🚨 NEW EMERGENCY ALERT</div>
                <div className="text-sm mt-1 opacity-90">Alert #{data.alertNumber}</div>
                {data.severity && data.severity !== 'unknown' && (
                    <div className="text-xs mt-1 opacity-75">
                        Severity: <span className="font-bold uppercase">{data.severity}</span>
                    </div>
                )}
                {data.injuredCount > 0 && (
                    <div className="text-xs mt-0.5 opacity-75">
                        🚑 {data.injuredCount} injured
                    </div>
                )}
            </div>,
            {
                position: 'top-right',
                autoClose: 8000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                className: '!bg-red-600 !text-white !font-medium !rounded-xl !shadow-2xl !shadow-red-500/30 !border !border-red-400/30',
                progressClassName: '!bg-red-300',
            }
        );

        // Trigger data refresh in the dashboard
        if (onNewAlert) onNewAlert(data);
    }, [onNewAlert]);

    const handleAlertUpdated = useCallback((data) => {
        console.log('⚡ Alert updated via socket:', data);

        const isDispatched = data.status === 'dispatched';

        toast.info(
            <div>
                <div className="font-bold text-base">
                    {isDispatched ? '🚑 Ambulance Dispatched' : '✅ Alert Resolved'}
                </div>
                <div className="text-sm mt-1 opacity-90">Alert #{data.alertNumber}</div>
            </div>,
            {
                position: 'top-right',
                autoClose: 4000,
                className: isDispatched
                    ? '!bg-amber-600 !text-white !font-medium !rounded-xl !shadow-2xl !shadow-amber-500/30'
                    : '!bg-emerald-600 !text-white !font-medium !rounded-xl !shadow-2xl !shadow-emerald-500/30',
                progressClassName: isDispatched ? '!bg-amber-300' : '!bg-emerald-300',
            }
        );

        if (onAlertUpdated) onAlertUpdated(data);
    }, [onAlertUpdated]);

    useEffect(() => {
        // Connect to socket.io server
        const socket = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
            withCredentials: true,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('⚡ Connected to real-time server:', socket.id);
            // Join the authority room so we receive targeted events
            socket.emit('join-authority');
        });

        socket.on('new-alert', handleNewAlert);
        socket.on('alert-updated', handleAlertUpdated);

        socket.on('disconnect', () => {
            console.log('🔌 Disconnected from real-time server');
        });

        socket.on('connect_error', (err) => {
            console.warn('Socket connection error:', err.message);
        });

        return () => {
            socket.off('new-alert', handleNewAlert);
            socket.off('alert-updated', handleAlertUpdated);
            socket.disconnect();
        };
    }, [handleNewAlert, handleAlertUpdated]);

    return socketRef;
};
