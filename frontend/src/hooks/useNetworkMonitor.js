// src/hooks/useNetworkMonitor.js
import { useState, useEffect } from 'react';

/**
 * Monitors network quality using the Network Information API.
 * Returns: { label, color, level, effectiveType }
 * level: 0 (Offline), 1 (Bad), 2 (Poor), 3 (Fair), 4 (Excellent)
 */
export function useNetworkMonitor() {
  const [status, setStatus] = useState({
    label: 'Online',
    color: '#059669',
    level: 4,
    effectiveType: '4g'
  });

  useEffect(() => {
    const updateStatus = () => {
      if (!navigator.onLine) {
        setStatus({
          label: 'Offline',
          color: '#dc2626',
          level: 0,
          effectiveType: 'none'
        });
        return;
      }

      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!conn) {
        // Fallback if API not supported
        setStatus({
          label: 'Online',
          color: '#059669',
          level: 4,
          effectiveType: 'unknown'
        });
        return;
      }

      const { effectiveType, rtt, downlink } = conn;
      let label = 'Excellent';
      let color = '#059669';
      let level = 4;

      if (effectiveType === 'slow-2g' || effectiveType === '2g') {
        label = 'Bad';
        color = '#dc2626';
        level = 1;
      } else if (effectiveType === '3g') {
        label = 'Poor';
        color = '#ea580c';
        level = 2;
      } else if (downlink < 1 || rtt > 500) {
        label = 'Fair';
        color = '#d97706';
        level = 3;
      }

      setStatus({ label, color, level, effectiveType });
    };

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      conn.addEventListener('change', updateStatus);
    }

    updateStatus();

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
      if (conn) {
        conn.removeEventListener('change', updateStatus);
      }
    };
  }, []);

  return status;
}
